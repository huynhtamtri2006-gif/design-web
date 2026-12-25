"""Kiểm thử toàn bộ ràng buộc PostgreSQL của 8 bảng trên `tiem_ngay_xua_test`.

Nguyên tắc an toàn:
- Chỉ kết nối qua `get_test_database_url()` và xác minh `current_database() == 'tiem_ngay_xua_test'`.
- Mỗi test chạy trong một transaction ngoài và ROLLBACK toàn bộ khi kết thúc
  nên không để lại bất kỳ dữ liệu thử nghiệm nào trong database kiểm thử.
"""

from __future__ import annotations

from collections.abc import Generator
import sys
from pathlib import Path

import pytest
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.db.session import create_db_engine
from app.models import (
    Category,
    GrindOption,
    Order,
    OrderItem,
    Product,
    ProductGrindOption,
    ProductOrigin,
    ProductVariant,
)

SHA256_GUEST_A = "a" * 64
SHA256_GUEST_B = "b" * 64
SHA256_FP_1 = "1" * 64
SHA256_FP_2 = "2" * 64


@pytest.fixture(scope="module")
def test_engine():
    """Tạo Engine trỏ đích danh tới `tiem_ngay_xua_test` và xác minh danh tính DB."""
    url = get_settings().get_test_database_url()
    engine = create_db_engine(url)
    with engine.connect() as conn:
        actual_db = str(conn.execute(text("SELECT current_database();")).scalar_one())
        assert actual_db == "tiem_ngay_xua_test", (
            f"Từ chối chạy test trên database '{actual_db}' (bắt buộc 'tiem_ngay_xua_test')."
        )
    try:
        yield engine
    finally:
        engine.dispose()


@pytest.fixture()
def db_session(test_engine) -> Generator[Session, None, None]:
    """Cấp Session bọc trong transaction rollback hoàn toàn sau mỗi bài kiểm thử."""
    connection = test_engine.connect()
    outer_tx = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    try:
        yield session
    finally:
        session.close()
        outer_tx.rollback()
        connection.close()


def _create_base_catalog(session: Session) -> dict[str, object]:
    """Tạo bộ dữ liệu mẫu tối thiểu trong transaction đang mở (tương thích cả DB trống lẫn DB đã seed)."""
    category = Category(
        slug="test-constraint-phin",
        name="Danh mục kiểm thử ràng buộc",
        format_label="Xay pha phin",
        short_description="Mô tả danh mục kiểm thử.",
        recommended_for="Phin nhôm, phin đồng",
        sort_order=99,
    )
    session.add(category)
    session.flush()

    def _get_or_create_grind(
        code: str,
        label: str,
        hint: str,
        brew_method: str | None,
        is_whole_bean: bool,
        sort_order: int,
    ) -> GrindOption:
        existing = session.execute(
            text("SELECT id FROM grind_options WHERE code = :code"),
            {"code": code},
        ).scalar_one_or_none()
        if existing is not None:
            found = session.get(GrindOption, existing)
            assert found is not None
            return found
        option = GrindOption(
            code=code,
            label=label,
            hint=hint,
            brew_method=brew_method,
            is_whole_bean=is_whole_bean,
            sort_order=sort_order,
        )
        session.add(option)
        session.flush()
        return option

    grind_whole = _get_or_create_grind(
        "whole_bean", "Nguyên hạt (mặc định)", "Giữ nguyên hạt rang.", None, True, 1
    )
    grind_phin = _get_or_create_grind(
        "phin", "Xay vừa — Pha phin", "Cỡ xay cho phin.", "phin", False, 2
    )
    grind_espresso = _get_or_create_grind(
        "espresso", "Xay mịn — Pha máy / Moka", "Cỡ xay cho máy pha.", "espresso", False, 3
    )

    product = Product(
        category_id=category.id,
        slug="phoi-tron-ngay-xua-test",
        name="Phối Trộn Ngày Xưa (70/30)",
        format="ground",
        origin_label="Đắk Lắk & Sơn La",
        bean_category="blend",
        bean_type_label="Công thức dự kiến: 70% Robusta · 30% Arabica",
        process_method="Sơ chế khô và sơ chế ướt",
        roast_level="medium",
        roast_label="Rang vừa",
        acidity_score=2,
        bitterness_score=3,
        body_score=4,
        flavor_notes=["Đậm vừa", "Hương dịu nhẹ", "Hậu cân bằng"],
        short_description="Mô tả sản phẩm kiểm thử.",
        image_url="/images/beans-blend-ngayxua.webp",
        image_alt="Ảnh minh họa hạt cà phê rang",
        image_caption="Ảnh minh họa hạt cà phê rang",
        image_width=800,
        image_height=1000,
        is_featured=True,
        is_active=True,
    )
    session.add(product)
    session.flush()

    variant_250 = ProductVariant(
        product_id=product.id,
        sku="TNX-TEST-250",
        weight_grams=250,
        price_vnd=165000,
        stock_quantity=10,
        is_active=True,
    )
    variant_500 = ProductVariant(
        product_id=product.id,
        sku="TNX-TEST-500",
        weight_grams=500,
        price_vnd=315000,
        stock_quantity=0,  # Kiểm chứng stock_quantity = 0 hợp lệ (Out of Stock)
        is_active=True,
    )
    session.add_all([variant_250, variant_500])
    session.flush()

    return {
        "category": category,
        "grind_whole": grind_whole,
        "grind_phin": grind_phin,
        "grind_espresso": grind_espresso,
        "product": product,
        "variant_250": variant_250,
        "variant_500": variant_500,
    }


def test_schema_has_exact_8_business_tables_and_no_product_id_in_order_items(test_engine) -> None:
    inspector = inspect(test_engine)
    tables = set(inspector.get_table_names(schema="public"))
    expected = {
        "alembic_version",
        "categories",
        "products",
        "product_variants",
        "grind_options",
        "product_grind_options",
        "product_origins",
        "orders",
        "order_items",
    }
    assert tables == expected

    order_item_cols = {col["name"] for col in inspector.get_columns("order_items")}
    assert "product_id" not in order_item_cols
    assert "variant_id" in order_item_cols

    order_cols = {col["name"] for col in inspector.get_columns("orders")}
    for forbidden_col in (
        "full_name",
        "phone",
        "email",
        "address",
        "shipping_province_demo",
        "demo_note",
        "access_token_hash",
    ):
        assert forbidden_col not in order_cols


def test_foreign_key_restrict_and_cascade_rules(db_session: Session) -> None:
    data = _create_base_catalog(db_session)
    category: Category = data["category"]  # type: ignore[assignment]
    product: Product = data["product"]  # type: ignore[assignment]
    variant_250: ProductVariant = data["variant_250"]  # type: ignore[assignment]
    grind_phin: GrindOption = data["grind_phin"]  # type: ignore[assignment]

    # 1. FK category_id -> categories.id (ON DELETE RESTRICT): không xóa được danh mục còn sản phẩm
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.execute(text("DELETE FROM categories WHERE id = :cid"), {"cid": category.id})

    # 2. Tạo đơn hàng + dòng hàng -> ON DELETE RESTRICT trên product_variants & ON DELETE CASCADE trên orders
    order = Order(
        order_code="TNX-DEMO-20261225-ABCD1234",
        guest_session_hash=SHA256_GUEST_A,
        idempotency_key="idem-key-1234567890",
        request_fingerprint=SHA256_FP_1,
        total_items=2,
        subtotal_vnd=330000,
        shipping_fee_vnd=0,
        total_vnd=330000,
    )
    db_session.add(order)
    db_session.flush()

    item = OrderItem(
        order_id=order.id,
        variant_id=variant_250.id,
        grind_option_id=grind_phin.id,
        product_slug_snapshot=product.slug,
        product_name_snapshot=product.name,
        sku_snapshot=variant_250.sku,
        weight_grams_snapshot=variant_250.weight_grams,
        grind_code_snapshot=grind_phin.code,
        grind_label_snapshot=grind_phin.label,
        unit_price_snapshot_vnd=variant_250.price_vnd,
        quantity=2,
        line_total_vnd=330000,
    )
    db_session.add(item)
    db_session.flush()

    # Truy xuất sản phẩm qua variant -> product mà không cần product_id trên order_items
    assert item.variant.product.id == product.id
    assert item.variant.product.slug == product.slug

    # Không cho xóa cứng variant đã có trong order_items (ON DELETE RESTRICT)
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.execute(
                text("DELETE FROM product_variants WHERE id = :vid"),
                {"vid": variant_250.id},
            )

    # Xóa order sẽ tự động xóa order_items (ON DELETE CASCADE — Phương án B)
    db_session.execute(text("DELETE FROM orders WHERE id = :oid"), {"oid": order.id})
    remaining = db_session.execute(
        text("SELECT COUNT(*) FROM order_items WHERE order_id = :oid"),
        {"oid": order.id},
    ).scalar_one()
    assert remaining == 0


def test_unique_constraints_across_catalog(db_session: Session) -> None:
    data = _create_base_catalog(db_session)
    product: Product = data["product"]  # type: ignore[assignment]

    # Trùng slug danh mục
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                Category(
                    slug="test-constraint-phin",
                    name="Trùng slug",
                    format_label="Xay",
                    short_description="Test",
                    recommended_for="Phin",
                )
            )
            db_session.flush()

    # Trùng SKU biến thể
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                ProductVariant(
                    product_id=product.id,
                    sku="TNX-TEST-250",
                    weight_grams=1000,
                    price_vnd=590000,
                    stock_quantity=3,
                )
            )
            db_session.flush()

    # Trùng Composite UK (product_id, weight_grams)
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                ProductVariant(
                    product_id=product.id,
                    sku="TNX-TEST-250-DUP",
                    weight_grams=250,
                    price_vnd=165000,
                    stock_quantity=3,
                )
            )
            db_session.flush()


def test_price_stock_and_data_dictionary_check_constraints(db_session: Session) -> None:
    data = _create_base_catalog(db_session)
    category: Category = data["category"]  # type: ignore[assignment]
    product: Product = data["product"]  # type: ignore[assignment]

    # Giá <= 0 bị chặn
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                ProductVariant(
                    product_id=product.id,
                    sku="TNX-BAD-PRICE",
                    weight_grams=1000,
                    price_vnd=0,
                    stock_quantity=5,
                )
            )
            db_session.flush()

    # Tồn kho âm bị chặn
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                ProductVariant(
                    product_id=product.id,
                    sku="TNX-NEG-STOCK",
                    weight_grams=1000,
                    price_vnd=500000,
                    stock_quantity=-1,
                )
            )
            db_session.flush()

    # Trọng lượng ngoài (250, 500, 1000) bị chặn
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                ProductVariant(
                    product_id=product.id,
                    sku="TNX-BAD-WEIGHT",
                    weight_grams=300,
                    price_vnd=200000,
                    stock_quantity=5,
                )
            )
            db_session.flush()

    # Điểm cảm quan ngoài 1..5 hoặc flavor_notes không phải JSON array bị chặn
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                Product(
                    category_id=category.id,
                    slug="bad-score-coffee",
                    name="Bad Score",
                    format="ground",
                    origin_label="Sơn La",
                    bean_category="arabica",
                    bean_type_label="100% Arabica",
                    process_method="Sơ chế ướt",
                    roast_level="medium",
                    roast_label="Rang vừa",
                    acidity_score=6,
                    bitterness_score=2,
                    body_score=3,
                    flavor_notes=["Test"],
                    short_description="Test",
                    image_url="/images/beans-arabica-caudat.webp",
                    image_alt="Alt",
                    image_caption="Caption",
                )
            )
            db_session.flush()

    # GrindOption mâu thuẫn (is_whole_bean=True nhưng brew_method != NULL) bị chặn
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.execute(
                text(
                    "INSERT INTO grind_options (code, label, hint, brew_method, is_whole_bean, sort_order) "
                    "VALUES ('cold_brew', 'Bad grind', 'Bad hint', 'cold_brew', TRUE, 9)"
                )
            )


def test_partial_unique_index_for_default_grind(db_session: Session) -> None:
    data = _create_base_catalog(db_session)
    product: Product = data["product"]  # type: ignore[assignment]
    grind_phin: GrindOption = data["grind_phin"]  # type: ignore[assignment]
    grind_espresso: GrindOption = data["grind_espresso"]  # type: ignore[assignment]
    grind_whole: GrindOption = data["grind_whole"]  # type: ignore[assignment]

    # Cho phép 1 mặc định (is_default=True) và nhiều tùy chọn phụ (is_default=False)
    db_session.add_all(
        [
            ProductGrindOption(
                product_id=product.id,
                grind_option_id=grind_espresso.id,
                is_default=True,
                sort_order=1,
            ),
            ProductGrindOption(
                product_id=product.id,
                grind_option_id=grind_phin.id,
                is_default=False,
                sort_order=2,
            ),
        ]
    )
    db_session.flush()

    # Chặn gán thêm độ xay mặc định thứ 2 cho cùng sản phẩm
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                ProductGrindOption(
                    product_id=product.id,
                    grind_option_id=grind_whole.id,
                    is_default=True,
                    sort_order=3,
                )
            )
            db_session.flush()


def test_multi_origin_blend_product_origins_constraints(db_session: Session) -> None:
    data = _create_base_catalog(db_session)
    product: Product = data["product"]  # type: ignore[assignment]

    # Sản phẩm phối trộn gắn được 2 vùng trồng khác nhau (son-la & dak-lak)
    db_session.add_all(
        [
            ProductOrigin(product_id=product.id, origin_code="son-la"),
            ProductOrigin(product_id=product.id, origin_code="dak-lak"),
        ]
    )
    db_session.flush()

    db_session.refresh(product)
    assert {o.origin_code for o in product.origins} == {"son-la", "dak-lak"}

    # Chặn mã vùng ngoài danh sách CHECK hợp lệ
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(ProductOrigin(product_id=product.id, origin_code="invalid-region"))
            db_session.flush()

    # Chặn trùng Composite PK (product_id, origin_code) trực tiếp ở tầng PostgreSQL
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.execute(
                text(
                    "INSERT INTO product_origins (product_id, origin_code) "
                    "VALUES (:pid, 'son-la')"
                ),
                {"pid": product.id},
            )


def test_order_idempotency_cross_grind_items_and_check_constraints(db_session: Session) -> None:
    data = _create_base_catalog(db_session)
    product: Product = data["product"]  # type: ignore[assignment]
    variant_250: ProductVariant = data["variant_250"]  # type: ignore[assignment]
    grind_phin: GrindOption = data["grind_phin"]  # type: ignore[assignment]
    grind_espresso: GrindOption = data["grind_espresso"]  # type: ignore[assignment]

    order_a = Order(
        order_code="TNX-DEMO-20261225-AAAA1111",
        guest_session_hash=SHA256_GUEST_A,
        idempotency_key="same-idempotency-key-0001",
        request_fingerprint=SHA256_FP_1,
        total_items=3,
        subtotal_vnd=495000,
        shipping_fee_vnd=0,
        total_vnd=495000,
    )
    db_session.add(order_a)
    db_session.flush()

    # 1. Chặn trùng (guest_session_hash, idempotency_key) trong cùng phiên khách
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                Order(
                    order_code="TNX-DEMO-20261225-AAAA2222",
                    guest_session_hash=SHA256_GUEST_A,
                    idempotency_key="same-idempotency-key-0001",
                    request_fingerprint=SHA256_FP_2,
                    total_items=1,
                    subtotal_vnd=165000,
                    shipping_fee_vnd=0,
                    total_vnd=165000,
                )
            )
            db_session.flush()

    # 2. Cho phép dùng cùng idempotency_key ở một phiên khách khác (guest_session_hash khác)
    order_b = Order(
        order_code="TNX-DEMO-20261225-BBBB1111",
        guest_session_hash=SHA256_GUEST_B,
        idempotency_key="same-idempotency-key-0001",
        request_fingerprint=SHA256_FP_1,
        total_items=1,
        subtotal_vnd=165000,
        shipping_fee_vnd=0,
        total_vnd=165000,
    )
    db_session.add(order_b)
    db_session.flush()

    # 3. Cho phép cùng variant_id nhưng khác độ xay tách thành 2 dòng trong cùng 1 đơn
    db_session.add_all(
        [
            OrderItem(
                order_id=order_a.id,
                variant_id=variant_250.id,
                grind_option_id=grind_phin.id,
                product_slug_snapshot=product.slug,
                product_name_snapshot=product.name,
                sku_snapshot=variant_250.sku,
                weight_grams_snapshot=250,
                grind_code_snapshot=grind_phin.code,
                grind_label_snapshot=grind_phin.label,
                unit_price_snapshot_vnd=165000,
                quantity=2,
                line_total_vnd=330000,
            ),
            OrderItem(
                order_id=order_a.id,
                variant_id=variant_250.id,
                grind_option_id=grind_espresso.id,
                product_slug_snapshot=product.slug,
                product_name_snapshot=product.name,
                sku_snapshot=variant_250.sku,
                weight_grams_snapshot=250,
                grind_code_snapshot=grind_espresso.code,
                grind_label_snapshot=grind_espresso.label,
                unit_price_snapshot_vnd=165000,
                quantity=1,
                line_total_vnd=165000,
            ),
        ]
    )
    db_session.flush()

    # 4. Chặn trùng Composite UK (order_id, variant_id, grind_option_id)
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                OrderItem(
                    order_id=order_a.id,
                    variant_id=variant_250.id,
                    grind_option_id=grind_phin.id,
                    product_slug_snapshot=product.slug,
                    product_name_snapshot=product.name,
                    sku_snapshot=variant_250.sku,
                    weight_grams_snapshot=250,
                    grind_code_snapshot=grind_phin.code,
                    grind_label_snapshot=grind_phin.label,
                    unit_price_snapshot_vnd=165000,
                    quantity=1,
                    line_total_vnd=165000,
                )
            )
            db_session.flush()

    # 5. Chặn line_total_vnd sai công thức đại số
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                OrderItem(
                    order_id=order_b.id,
                    variant_id=variant_250.id,
                    grind_option_id=grind_phin.id,
                    product_slug_snapshot=product.slug,
                    product_name_snapshot=product.name,
                    sku_snapshot=variant_250.sku,
                    weight_grams_snapshot=250,
                    grind_code_snapshot=grind_phin.code,
                    grind_label_snapshot=grind_phin.label,
                    unit_price_snapshot_vnd=165000,
                    quantity=2,
                    line_total_vnd=999999,
                )
            )
            db_session.flush()

    # 6. Chặn tổng tiền đơn sai công thức hoặc is_simulated = FALSE
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.add(
                Order(
                    order_code="TNX-DEMO-20261225-CCCC1111",
                    guest_session_hash=SHA256_GUEST_A,
                    idempotency_key="bad-order-formula-0001",
                    request_fingerprint=SHA256_FP_1,
                    is_simulated=True,
                    total_items=1,
                    subtotal_vnd=165000,
                    shipping_fee_vnd=0,
                    total_vnd=200000,
                )
            )
            db_session.flush()
