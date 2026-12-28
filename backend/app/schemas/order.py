"""Pydantic v2 Request & Response Schemas cho Order REST API (`/api/v1/orders*`).

Quy tắc hợp đồng (Giai đoạn 4D.1 — đã phê duyệt tại 4D.0):
- JSON `camelCase` tương thích 1:1 với `DemoOrderRecord` và `OrderItemSnapshot` trên Frontend
  (`frontend/src/types/order.ts`).
- `extra="forbid"` tuyệt đối: từ chối giá bán, phí vận chuyển, tổng tiền, thông tin cá nhân
  (PII: tên, SĐT, email, địa chỉ) và mọi trường bí mật gửi trong Request Body.
- Dùng `StrictInt` cho `variantId` và `quantity` để từ chối `bool` (`True`/`False`),
  số thập phân (`1.0`, `2.5`) và chuỗi ép kiểu ngầm.
- Không thêm cột Database chỉ để phục vụ Response Schema: `productId` trong `OrderItemOut`
  được suy ra từ quan hệ `OrderItem.variant.product_id`.
- KHÔNG BAO GIỜ trả `guest_session_hash`, `idempotency_key`, `request_fingerprint` hay các trường nội bộ.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, model_validator

from app.core.security import (
    DEFAULT_ORDER_MAX_ITEM_QUANTITY,
    DEFAULT_ORDER_MAX_LINES,
    DEFAULT_ORDER_MAX_TOTAL_ITEMS,
    NormalizedOrderLine,
    OrderLimitExceededError,
    compute_request_fingerprint,
    normalize_order_items,
)
from app.schemas.product import GrindOptionId

if TYPE_CHECKING:
    from app.models.order import Order, OrderItem

OrderStatus = Literal["cho_xac_nhan_demo"]
PaymentMethod = Literal["cod_simulated"]
WeightGrams = Literal[250, 500, 1000]

ORDER_STATUS_LABELS: dict[OrderStatus, str] = {
    "cho_xac_nhan_demo": "Chờ xác nhận (mô phỏng)",
}

PAYMENT_METHOD_LABELS: dict[PaymentMethod, str] = {
    "cod_simulated": "COD — Thanh toán khi nhận hàng (mô phỏng)",
}

DEFAULT_SIMULATED_SHIPPING_NOTE = "Chưa tính phí giao hàng trong bản mô phỏng."


class OrderCreateItemIn(BaseModel):
    """Một dòng sản phẩm trong yêu cầu tạo đơn hàng mô phỏng (`POST /api/v1/orders`)."""

    model_config = ConfigDict(extra="forbid")

    variantId: StrictInt = Field(
        gt=0,
        description="ID biến thể khối lượng sản phẩm (số nguyên dương).",
    )
    grindCode: GrindOptionId = Field(
        description="Mã dạng hạt hoặc độ xay thuộc danh mục hợp lệ.",
    )
    quantity: StrictInt = Field(
        ge=1,
        le=DEFAULT_ORDER_MAX_ITEM_QUANTITY,
        description="Số lượng gói của dòng hàng (số nguyên từ 1 đến 20).",
    )


class OrderCreateIn(BaseModel):
    """Payload tạo đơn hàng COD mô phỏng — Zero PII, không nhận giá từ client."""

    model_config = ConfigDict(extra="forbid")

    items: list[OrderCreateItemIn] = Field(
        min_length=1,
        max_length=DEFAULT_ORDER_MAX_LINES,
        description="Danh sách dòng cà phê cần đặt (từ 1 đến 20 dòng).",
    )
    paymentMethod: PaymentMethod = Field(
        default="cod_simulated",
        description="Phương thức thanh toán duy nhất trong MVP: cod_simulated.",
    )

    @model_validator(mode="after")
    def _validate_merged_quantities_and_totals(self) -> "OrderCreateIn":
        """Kiểm tra giới hạn sau khi gộp các dòng trùng `(variantId, grindCode)` mà không sửa input."""
        try:
            normalize_order_items(
                self.items,
                max_lines=DEFAULT_ORDER_MAX_LINES,
                max_item_quantity=DEFAULT_ORDER_MAX_ITEM_QUANTITY,
                max_total_items=DEFAULT_ORDER_MAX_TOTAL_ITEMS,
            )
        except OrderLimitExceededError as exc:
            raise ValueError(str(exc)) from exc
        return self

    def normalized_items(self) -> tuple[NormalizedOrderLine, ...]:
        """Trả về bộ dòng hàng bất biến đã gộp trùng & sắp xếp cho Order Service (4D.2)."""
        return normalize_order_items(
            self.items,
            max_lines=DEFAULT_ORDER_MAX_LINES,
            max_item_quantity=DEFAULT_ORDER_MAX_ITEM_QUANTITY,
            max_total_items=DEFAULT_ORDER_MAX_TOTAL_ITEMS,
        )

    def request_fingerprint(self) -> str:
        """Tính SHA-256 fingerprint tất định của yêu cầu đặt hàng."""
        return compute_request_fingerprint(
            self.items,
            self.paymentMethod,
            max_lines=DEFAULT_ORDER_MAX_LINES,
            max_item_quantity=DEFAULT_ORDER_MAX_ITEM_QUANTITY,
            max_total_items=DEFAULT_ORDER_MAX_TOTAL_ITEMS,
        )


class OrderItemOut(BaseModel):
    """Snapshot một dòng sản phẩm trong đơn hàng — khớp 1:1 `OrderItemSnapshot` trên Frontend."""

    model_config = ConfigDict(extra="forbid")

    productId: int = Field(gt=0)
    productSlug: str
    productName: str
    variantId: int = Field(gt=0)
    sku: str
    weightGrams: WeightGrams
    grindId: GrindOptionId
    grindLabel: str
    quantity: int = Field(ge=1, le=DEFAULT_ORDER_MAX_ITEM_QUANTITY)
    unitPrice: int = Field(gt=0, description="Đơn giá snapshot (VND) lấy từ PostgreSQL.")
    lineTotal: int = Field(gt=0, description="Thành tiền dòng (VND) = unitPrice * quantity.")


class OrderOut(BaseModel):
    """Chi tiết đơn hàng COD mô phỏng — tương thích `DemoOrderRecord` và KHÔNG lộ trường nội bộ."""

    model_config = ConfigDict(extra="forbid")

    orderCode: str
    isSimulated: Literal[True] = True
    status: OrderStatus
    statusLabel: str
    paymentMethod: PaymentMethod
    paymentMethodLabel: str
    createdAt: datetime
    items: list[OrderItemOut]
    totalItems: int = Field(ge=1, le=DEFAULT_ORDER_MAX_TOTAL_ITEMS)
    subtotalAmount: int = Field(gt=0)
    shippingFee: Literal[0] = 0
    totalAmount: int = Field(gt=0)
    shippingNote: str


class OrderCreatedOut(BaseModel):
    """Phản hồi khi tạo mới (`201 Created`) hoặc replay idempotent (`200 OK`) đơn hàng."""

    model_config = ConfigDict(extra="forbid")

    order: OrderOut
    replayed: bool = False


class OrderListOut(BaseModel):
    """Phản hồi danh sách lịch sử đơn hàng của phiên khách (`GET /api/v1/orders`)."""

    model_config = ConfigDict(extra="forbid")

    items: list[OrderOut]
    total: int = Field(ge=0)


class OrderDeleteOut(BaseModel):
    """Phản hồi sau khi xóa lịch sử đơn hàng của phiên khách (`DELETE /api/v1/orders`)."""

    model_config = ConfigDict(extra="forbid")

    deletedCount: int = Field(ge=0)


def order_item_to_out(item: "OrderItem", *, product_id: int | None = None) -> OrderItemOut:
    """Ánh xạ tường minh ORM `OrderItem` -> `OrderItemOut`.

    `productId` được suy ra từ quan hệ `item.variant.product_id` (hoặc truyền vào tường minh),
    không yêu cầu thêm cột dư thừa vào bảng `order_items`.
    """
    resolved_product_id = product_id
    if resolved_product_id is None:
        variant = getattr(item, "variant", None)
        if variant is None or getattr(variant, "product_id", None) is None:
            raise ValueError(
                "Không thể suy ra productId: cần nạp quan hệ OrderItem.variant hoặc truyền product_id."
            )
        resolved_product_id = int(variant.product_id)

    return OrderItemOut(
        productId=resolved_product_id,
        productSlug=item.product_slug_snapshot,
        productName=item.product_name_snapshot,
        variantId=int(item.variant_id),
        sku=item.sku_snapshot,
        weightGrams=item.weight_grams_snapshot,  # type: ignore[arg-type]
        grindId=item.grind_code_snapshot,  # type: ignore[arg-type]
        grindLabel=item.grind_label_snapshot,
        quantity=int(item.quantity),
        unitPrice=int(item.unit_price_snapshot_vnd),
        lineTotal=int(item.line_total_vnd),
    )


def order_to_out(order: "Order") -> OrderOut:
    """Ánh xạ tường minh ORM `Order` -> `OrderOut` theo danh sách trường cho phép (allowlist).

    Tuyệt đối không đưa `guest_session_hash`, `idempotency_key`, `request_fingerprint`,
    khóa chính nội bộ `id` hay `updated_at` vào dữ liệu trả về.
    """
    status_value: OrderStatus = order.status  # type: ignore[assignment]
    payment_method_value: PaymentMethod = order.payment_method  # type: ignore[assignment]

    return OrderOut(
        orderCode=order.order_code,
        isSimulated=True if order.is_simulated else False,  # type: ignore[arg-type]
        status=status_value,
        statusLabel=ORDER_STATUS_LABELS[status_value],
        paymentMethod=payment_method_value,
        paymentMethodLabel=PAYMENT_METHOD_LABELS[payment_method_value],
        createdAt=order.created_at,
        items=[order_item_to_out(line) for line in order.items],
        totalItems=int(order.total_items),
        subtotalAmount=int(order.subtotal_vnd),
        shippingFee=int(order.shipping_fee_vnd),  # type: ignore[arg-type]
        totalAmount=int(order.total_vnd),
        shippingNote=order.shipping_note,
    )
