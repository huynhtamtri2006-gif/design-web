"""Nghiệp vụ xử lý đơn hàng mô phỏng, Transaction nguyên tử và Idempotency (Giai đoạn 4D.2).

Kiến trúc & Bảo đảm dữ liệu:
- Tính toàn bộ giá bán và tổng tiền bằng số nguyên VND lấy trực tiếp từ PostgreSQL
  (`product_variants.price_vnd`), tuyệt đối không tin giá/tổng tiền từ client.
- Luồng `create_order` thực thi 3 lớp bảo vệ Idempotency:
  1. Fast-path tra cứu theo `(guest_session_hash, idempotency_key)` trước khi khóa kho.
  2. Kiểm tra lại Idempotency NGAY SAU KHI khóa dòng `SELECT ... FOR UPDATE` (sắp xếp theo
     `variant_id ASC` để giảm nguy cơ deadlock) và TRƯỚC KHI kiểm tra hết hàng.
  3. Bắt `IntegrityError` theo đúng tên ràng buộc PostgreSQL (`uq_orders_guest_idempotency`
     tách biệt hoàn toàn với `uq_orders_order_code` và `ck_product_variants_stock_quantity_non_negative`).
- Kiểm tra và trừ tồn kho theo tổng số lượng cộng dồn chéo mọi độ xay trên cùng `variant_id`,
  dùng `UPDATE product_variants SET stock_quantity = stock_quantity - :qty WHERE id = :id AND stock_quantity >= :qty`
  kèm xác minh `rowcount == 1`.
- Rà soát cơ chế SQLAlchemy 2.0 `Session` autobegin: luôn đóng transaction đọc fast-path bằng
  `db.rollback()` trước khi bước vào transaction ghi, không lồng `db.begin()` ngoài ý muốn,
  và luôn `db.rollback()` trên mọi nhánh lỗi để giải phóng khóa dòng kịp thời.
- Lưu ý trung thực: khóa theo thứ tự `variant_id ASC` giúp giảm mạnh nguy cơ deadlock giữa các
  giao dịch tạo đơn, nhưng không tuyên bố loại bỏ mọi khả năng deadlock trong mọi tình huống.
- Giới hạn MVP của `delete_guest_orders`: xóa thật đơn hàng của phiên khách (CASCADE `order_items`),
  đồng thời xóa luôn các `idempotency_key` gắn kèm; không hoàn tồn kho và không phải nghiệp vụ hủy đơn.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Callable
from typing import Literal

from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.security import (
    NormalizedOrderLine,
    constant_time_hash_equals,
    generate_demo_order_code,
)
from app.models.order import Order, OrderItem
from app.models.product import GrindOption, Product, ProductGrindOption, ProductVariant
from app.schemas.order import (
    DEFAULT_SIMULATED_SHIPPING_NOTE,
    OrderCreateIn,
    OrderCreatedOut,
    OrderDeleteOut,
    OrderListOut,
    OrderOut,
    OrderStatus,
    order_to_out,
)

OrderHistorySort = Literal["newest", "oldest"]

CONSTRAINT_GUEST_IDEMPOTENCY = "uq_orders_guest_idempotency"
CONSTRAINT_ORDER_CODE = "uq_orders_order_code"
CONSTRAINT_STOCK_NON_NEGATIVE = "ck_product_variants_stock_quantity_non_negative"

MAX_ORDER_CODE_RETRIES = 5


class OrderServiceError(Exception):
    """Ngoại lệ gốc của lớp nghiệp vụ đơn hàng."""

    def __init__(self, detail: str) -> None:
        self.detail = detail
        super().__init__(detail)


class IdempotencyConflictError(OrderServiceError):
    """Dùng lại `Idempotency-Key` với nội dung đơn hàng khác (Router -> HTTP 409)."""


class InsufficientStockError(OrderServiceError):
    """Không đủ tồn kho mẫu cho một hoặc nhiều biến thể (Router -> HTTP 409)."""


class ProductUnavailableError(OrderServiceError):
    """Biến thể hoặc sản phẩm không tồn tại hoặc đã ngừng bán (Router -> HTTP 409)."""


class InvalidGrindOptionError(OrderServiceError):
    """Độ xay không tồn tại hoặc không hỗ trợ cho sản phẩm tương ứng (Router -> HTTP 422)."""


class OrderPersistenceError(OrderServiceError):
    """Lỗi toàn vẹn dữ liệu ngoài các nhánh nghiệp vụ đã biết (Router -> HTTP 500/503)."""


def _escape_like_pattern(raw: str) -> str:
    """Thoát ký tự đại diện `\\`, `%`, `_` cho truy vấn `ILIKE` an toàn."""
    return raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _extract_constraint_name(exc: IntegrityError) -> str | None:
    """Lấy chính xác tên ràng buộc PostgreSQL gây `IntegrityError` (psycopg 3)."""
    orig = getattr(exc, "orig", None)
    if orig is None:
        return None

    diag = getattr(orig, "diag", None)
    constraint_name = getattr(diag, "constraint_name", None)
    if isinstance(constraint_name, str) and constraint_name:
        return constraint_name

    # Dự phòng an toàn khi lỗi được mô phỏng trong unit test mà không có `orig.diag`
    raw_text = str(orig)
    for known in (
        CONSTRAINT_GUEST_IDEMPOTENCY,
        CONSTRAINT_ORDER_CODE,
        CONSTRAINT_STOCK_NON_NEGATIVE,
    ):
        if known in raw_text:
            return known
    return None


def _load_order_by_idempotency(
    db: Session,
    *,
    guest_session_hash: str,
    idempotency_key: str,
) -> Order | None:
    """Truy vấn đơn hàng theo `(guest_session_hash, idempotency_key)` kèm eager-load items & variant."""
    stmt = (
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.variant))
        .where(
            Order.guest_session_hash == guest_session_hash,
            Order.idempotency_key == idempotency_key,
        )
    )
    return db.scalars(stmt).first()


def _load_order_by_id(db: Session, order_id: int) -> Order:
    """Nạp lại đơn hàng vừa commit kèm `items` (đã sắp theo `id ASC`) và `variant`."""
    stmt = (
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.variant))
        .where(Order.id == order_id)
    )
    order = db.scalars(stmt).one()
    order.items.sort(key=lambda line: line.id)
    return order


def _resolve_existing_idempotent_order(
    existing: Order,
    *,
    expected_fingerprint: str,
) -> OrderCreatedOut:
    """So khớp `request_fingerprint` bằng thời gian hằng số: replay nếu khớp, báo 409 nếu khác."""
    if constant_time_hash_equals(existing.request_fingerprint, expected_fingerprint):
        existing.items.sort(key=lambda line: line.id)
        return OrderCreatedOut(order=order_to_out(existing), replayed=True)

    raise IdempotencyConflictError(
        "Khóa chống trùng lặp (Idempotency-Key) đã được sử dụng cho một nội dung đơn hàng khác."
    )


def create_order(
    db: Session,
    *,
    payload: OrderCreateIn,
    guest_session_hash: str,
    idempotency_key: str,
    code_generator: Callable[[], str] | None = None,
) -> OrderCreatedOut:
    """Tạo đơn hàng COD mô phỏng trong một transaction nguyên tử với khóa dòng và Idempotency 3 lớp.

    Tham số `code_generator` cho phép tiêm hàm sinh mã xác định khi kiểm thử xung đột `order_code`.
    """
    active_code_generator = code_generator or generate_demo_order_code
    normalized_lines: tuple[NormalizedOrderLine, ...] = payload.normalized_items()
    fingerprint = payload.request_fingerprint()

    # ------------------------------------------------------------------
    # Lớp 1 (Fast-path): Kiểm tra Idempotency trước khi lấy khóa tồn kho
    # ------------------------------------------------------------------
    existing_fast = _load_order_by_idempotency(
        db,
        guest_session_hash=guest_session_hash,
        idempotency_key=idempotency_key,
    )
    if existing_fast is not None:
        try:
            return _resolve_existing_idempotent_order(
                existing_fast,
                expected_fingerprint=fingerprint,
            )
        finally:
            db.rollback()

    # Đóng transaction đọc autobegin để transaction ghi bên dưới bắt đầu sạch,
    # nhận snapshot READ COMMITTED mới nhất và không lồng transaction.
    db.rollback()

    # Tổng hợp nhu cầu cộng dồn chéo độ xay theo từng variant_id, sắp xếp tăng dần
    requested_qty_by_variant: dict[int, int] = defaultdict(int)
    for line in normalized_lines:
        requested_qty_by_variant[line.variant_id] += line.quantity
    sorted_variant_ids = sorted(requested_qty_by_variant.keys())

    # ------------------------------------------------------------------
    # Transaction ghi nguyên tử (có retry giới hạn RIÊNG cho trùng order_code)
    # ------------------------------------------------------------------
    for attempt in range(MAX_ORDER_CODE_RETRIES):
        try:
            # 1. Khóa dòng trên product_variants theo thứ tự variant_id tăng dần
            locked_variants = list(
                db.scalars(
                    select(ProductVariant)
                    .where(ProductVariant.id.in_(sorted_variant_ids))
                    .order_by(ProductVariant.id.asc())
                    .with_for_update()
                ).all()
            )
            variants_by_id: dict[int, ProductVariant] = {
                int(variant.id): variant for variant in locked_variants
            }

            # 2. Lớp 2: Kiểm tra lại Idempotency NGAY SAU KHI LẤY KHÓA, TRƯỚC KHI BÁO HẾT HÀNG
            existing_after_lock = _load_order_by_idempotency(
                db,
                guest_session_hash=guest_session_hash,
                idempotency_key=idempotency_key,
            )
            if existing_after_lock is not None:
                try:
                    return _resolve_existing_idempotent_order(
                        existing_after_lock,
                        expected_fingerprint=fingerprint,
                    )
                finally:
                    db.rollback()

            # 3. Xác minh toàn bộ biến thể đều tồn tại & đang hoạt động
            missing_variant_ids = [
                vid for vid in sorted_variant_ids if vid not in variants_by_id
            ]
            if missing_variant_ids:
                db.rollback()
                raise ProductUnavailableError(
                    "Một hoặc nhiều quy cách sản phẩm trong đơn không còn tồn tại trong danh mục."
                )

            product_ids = sorted({int(v.product_id) for v in locked_variants})
            products_list = list(
                db.scalars(select(Product).where(Product.id.in_(product_ids))).all()
            )
            products_by_id: dict[int, Product] = {int(p.id): p for p in products_list}

            for vid in sorted_variant_ids:
                variant = variants_by_id[vid]
                product = products_by_id.get(int(variant.product_id))
                if product is None or not product.is_active or not variant.is_active:
                    db.rollback()
                    raise ProductUnavailableError(
                        "Sản phẩm hoặc quy cách bạn chọn hiện không còn mở bán trong danh mục."
                    )

            # 4. Nạp các tùy chọn độ xay & liên kết (product_id, grind_option_id) hợp lệ
            grind_codes = sorted({line.grind_code for line in normalized_lines})
            grind_options_list = list(
                db.scalars(
                    select(GrindOption).where(GrindOption.code.in_(grind_codes))
                ).all()
            )
            grinds_by_code: dict[str, GrindOption] = {
                g.code: g for g in grind_options_list
            }

            allowed_links = set(
                db.execute(
                    select(
                        ProductGrindOption.product_id,
                        ProductGrindOption.grind_option_id,
                    ).where(ProductGrindOption.product_id.in_(product_ids))
                ).all()
            )

            for line in normalized_lines:
                grind = grinds_by_code.get(line.grind_code)
                if grind is None:
                    db.rollback()
                    raise InvalidGrindOptionError(
                        f"Độ xay '{line.grind_code}' không tồn tại trong hệ thống."
                    )
                variant = variants_by_id[line.variant_id]
                product = products_by_id[int(variant.product_id)]
                if (int(product.id), int(grind.id)) not in allowed_links:
                    db.rollback()
                    raise InvalidGrindOptionError(
                        f"Độ xay '{grind.label}' không phù hợp với sản phẩm {product.name}."
                    )

            # 5. Kiểm tra đủ tồn kho theo tổng số lượng cộng dồn chéo độ xay
            for vid in sorted_variant_ids:
                variant = variants_by_id[vid]
                product = products_by_id[int(variant.product_id)]
                needed_qty = requested_qty_by_variant[vid]
                available_qty = int(variant.stock_quantity)
                if available_qty < needed_qty:
                    db.rollback()
                    if available_qty <= 0:
                        raise InsufficientStockError(
                            f"{product.name} ({variant.weight_grams}g) hiện đã tạm hết hàng."
                        )
                    raise InsufficientStockError(
                        f"Tổng số lượng đặt của {product.name} ({variant.weight_grams}g) "
                        f"({needed_qty} gói) vượt quá tồn kho mẫu hiện có ({available_qty} gói)."
                    )

            # 6. Trừ tồn kho có điều kiện theo thứ tự variant_id ASC và xác minh rowcount
            for vid in sorted_variant_ids:
                needed_qty = requested_qty_by_variant[vid]
                update_res = db.execute(
                    update(ProductVariant)
                    .where(
                        ProductVariant.id == vid,
                        ProductVariant.stock_quantity >= needed_qty,
                    )
                    .values(
                        stock_quantity=ProductVariant.stock_quantity - needed_qty,
                        updated_at=func.now(),
                    )
                )
                if update_res.rowcount != 1:
                    db.rollback()
                    raise InsufficientStockError(
                        "Tồn kho mẫu đã thay đổi trong lúc đặt hàng. Vui lòng kiểm tra lại giỏ hàng."
                    )

            # 7. Tính giá 100% từ PostgreSQL bằng số nguyên VND & dựng ORM Order + OrderItem
            order_items: list[OrderItem] = []
            total_items = 0
            subtotal_vnd = 0

            for line in normalized_lines:
                variant = variants_by_id[line.variant_id]
                product = products_by_id[int(variant.product_id)]
                grind = grinds_by_code[line.grind_code]

                unit_price_vnd = int(variant.price_vnd)
                line_total_vnd = unit_price_vnd * line.quantity

                total_items += line.quantity
                subtotal_vnd += line_total_vnd

                order_items.append(
                    OrderItem(
                        variant_id=int(variant.id),
                        grind_option_id=int(grind.id),
                        product_slug_snapshot=product.slug,
                        product_name_snapshot=product.name,
                        sku_snapshot=variant.sku,
                        weight_grams_snapshot=int(variant.weight_grams),
                        grind_code_snapshot=grind.code,
                        grind_label_snapshot=grind.label,
                        unit_price_snapshot_vnd=unit_price_vnd,
                        quantity=line.quantity,
                        line_total_vnd=line_total_vnd,
                    )
                )

            shipping_fee_vnd = 0
            total_vnd = subtotal_vnd + shipping_fee_vnd

            new_order = Order(
                order_code=active_code_generator(),
                guest_session_hash=guest_session_hash,
                idempotency_key=idempotency_key,
                request_fingerprint=fingerprint,
                is_simulated=True,
                status="cho_xac_nhan_demo",
                payment_method=payload.paymentMethod,
                total_items=total_items,
                subtotal_vnd=subtotal_vnd,
                shipping_fee_vnd=shipping_fee_vnd,
                total_vnd=total_vnd,
                shipping_note=DEFAULT_SIMULATED_SHIPPING_NOTE,
                items=order_items,
            )

            db.add(new_order)
            db.flush()
            created_order_id = int(new_order.id)
            db.commit()

            try:
                saved_order = _load_order_by_id(db, created_order_id)
                return OrderCreatedOut(order=order_to_out(saved_order), replayed=False)
            finally:
                # Đóng read-only autobegin sau khi dựng xong OrderOut để Session sạch tuyệt đối
                db.rollback()

        except IntegrityError as exc:
            # Lớp 3: Phân loại chính xác ràng buộc PostgreSQL & luôn rollback trước khi tái dùng Session
            constraint_name = _extract_constraint_name(exc)
            db.rollback()

            if constraint_name == CONSTRAINT_GUEST_IDEMPOTENCY:
                try:
                    winner = _load_order_by_idempotency(
                        db,
                        guest_session_hash=guest_session_hash,
                        idempotency_key=idempotency_key,
                    )
                    if winner is not None:
                        return _resolve_existing_idempotent_order(
                            winner,
                            expected_fingerprint=fingerprint,
                        )
                finally:
                    db.rollback()
                raise IdempotencyConflictError(
                    "Xung đột khóa chống trùng lặp (Idempotency-Key). Vui lòng thử lại."
                ) from exc

            if constraint_name == CONSTRAINT_ORDER_CODE:
                if attempt + 1 < MAX_ORDER_CODE_RETRIES:
                    continue
                raise OrderPersistenceError(
                    "Không thể sinh mã đơn hàng duy nhất sau nhiều lần thử. Vui lòng thử lại."
                ) from exc

            if constraint_name == CONSTRAINT_STOCK_NON_NEGATIVE:
                raise InsufficientStockError(
                    "Tồn kho mẫu không đủ để hoàn tất đơn hàng."
                ) from exc

            raise OrderPersistenceError(
                "Không thể lưu đơn hàng do xung đột toàn vẹn dữ liệu."
            ) from exc

        except OrderServiceError:
            if db.in_transaction():
                db.rollback()
            raise

        except Exception:
            if db.in_transaction():
                db.rollback()
            raise

    raise OrderPersistenceError(
        "Không thể hoàn tất tạo đơn hàng mô phỏng. Vui lòng thử lại."
    )


def list_orders(
    db: Session,
    *,
    guest_session_hash: str,
    q: str | None = None,
    status: OrderStatus | None = None,
    sort: OrderHistorySort = "newest",
) -> OrderListOut:
    """Lấy danh sách đơn hàng mô phỏng thuộc đúng phiên khách hiện tại (chống N+1)."""
    stmt = (
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.variant))
        .where(Order.guest_session_hash == guest_session_hash)
    )

    if q is not None and q.strip():
        escaped = _escape_like_pattern(q.strip())
        stmt = stmt.where(Order.order_code.ilike(f"%{escaped}%", escape="\\"))

    if status is not None:
        stmt = stmt.where(Order.status == status)

    if sort == "oldest":
        stmt = stmt.order_by(Order.created_at.asc(), Order.id.asc())
    else:
        stmt = stmt.order_by(Order.created_at.desc(), Order.id.desc())

    orders = list(db.scalars(stmt).all())
    for order in orders:
        order.items.sort(key=lambda line: line.id)

    items = [order_to_out(order) for order in orders]
    return OrderListOut(items=items, total=len(items))


def get_order_by_code(
    db: Session,
    *,
    guest_session_hash: str,
    order_code: str,
) -> OrderOut | None:
    """Lấy chi tiết đơn hàng theo `order_code` thuộc đúng phiên khách hiện tại."""
    stmt = (
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.variant))
        .where(
            Order.order_code == order_code,
            Order.guest_session_hash == guest_session_hash,
        )
    )
    order = db.scalars(stmt).first()
    if order is None:
        return None

    order.items.sort(key=lambda line: line.id)
    return order_to_out(order)


def delete_guest_orders(
    db: Session,
    *,
    guest_session_hash: str,
) -> OrderDeleteOut:
    """Xóa lịch sử đơn hàng của đúng phiên khách (CASCADE `order_items`, KHÔNG hoàn tồn kho).

    Lưu ý giới hạn MVP: thao tác này đồng thời xóa các `idempotency_key` gắn trên bảng `orders`
    của phiên khách này và không phải chức năng hủy đơn thương mại thực tế.
    """
    try:
        result = db.execute(
            delete(Order).where(Order.guest_session_hash == guest_session_hash)
        )
        deleted_count = int(result.rowcount or 0)
        db.commit()
        return OrderDeleteOut(deletedCount=deleted_count)
    except Exception:
        if db.in_transaction():
            db.rollback()
        raise
