"""Kiểm thử tự động cho `backend/app/schemas/order.py` (Giai đoạn 4D.1).

Phạm vi:
- Request hợp lệ (`OrderCreateIn` / `OrderCreateItemIn`) và chuẩn hóa dòng trùng + fingerprint.
- Từ chối items rỗng, >20 dòng, quantity 0 / âm / >20, boolean/float thay cho int,
  tổng số gói >50, gộp dòng trùng vượt 20 gói, sai `variantId` / `grindCode` / `paymentMethod`.
- Từ chối mọi trường dư thừa (`extra="forbid"`): giá bán, phí vận chuyển, tổng tiền,
  PII khách hàng (`fullName`, `phone`, `email`, `province`, `address`, `note`) và thông tin bí mật.
- Response serialization đúng `camelCase` khớp `DemoOrderRecord` & `OrderItemSnapshot` trên Frontend,
  ánh xạ từ ORM `Order`/`OrderItem` mà KHÔNG lộ `guest_session_hash`, `idempotency_key`, `request_fingerprint`.
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
import sys
from types import SimpleNamespace

from pydantic import ValidationError
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.security import NormalizedOrderLine, sanitize_validation_errors
from app.schemas.order import (
    DEFAULT_SIMULATED_SHIPPING_NOTE,
    ORDER_STATUS_LABELS,
    PAYMENT_METHOD_LABELS,
    OrderCreateIn,
    OrderCreatedOut,
    OrderDeleteOut,
    OrderItemOut,
    OrderListOut,
    OrderOut,
    order_to_out,
)


# ---------------------------------------------------------------------------
# 1. Valid Request & Normalization Helpers
# ---------------------------------------------------------------------------


def test_order_create_in_accepts_valid_payload_and_computes_normalized_fingerprint() -> None:
    payload = {
        "items": [
            {"variantId": 1031, "grindCode": "espresso", "quantity": 2},
            {"variantId": 1011, "grindCode": "phin", "quantity": 3},
            {"variantId": 1011, "grindCode": "phin", "quantity": 2},
        ],
        "paymentMethod": "cod_simulated",
    }

    order_in = OrderCreateIn.model_validate(payload)

    assert len(order_in.items) == 3  # Không sửa danh sách đầu vào tại chỗ
    assert order_in.paymentMethod == "cod_simulated"
    assert order_in.normalized_items() == (
        NormalizedOrderLine(variant_id=1011, grind_code="phin", quantity=5),
        NormalizedOrderLine(variant_id=1031, grind_code="espresso", quantity=2),
    )

    # Đổi thứ tự và gộp sẵn phải cho đúng cùng fingerprint
    equivalent = OrderCreateIn.model_validate(
        {
            "items": [
                {"variantId": 1011, "grindCode": "phin", "quantity": 5},
                {"variantId": 1031, "grindCode": "espresso", "quantity": 2},
            ],
            "paymentMethod": "cod_simulated",
        }
    )
    assert order_in.request_fingerprint() == equivalent.request_fingerprint()


def test_order_create_in_allows_boundary_20_lines_and_50_total_packages() -> None:
    # 20 dòng khác nhau, 10 dòng x 3 gói + 10 dòng x 2 gói = 50 gói (đúng biên)
    items = [
        {
            "variantId": 1000 + idx,
            "grindCode": "phin" if idx % 2 == 0 else "whole_bean",
            "quantity": 3 if idx < 10 else 2,
        }
        for idx in range(20)
    ]
    order_in = OrderCreateIn.model_validate({"items": items, "paymentMethod": "cod_simulated"})
    assert sum(line.quantity for line in order_in.normalized_items()) == 50


# ---------------------------------------------------------------------------
# 2. Invalid Requests: Empty, Limits, Types, Grinds, Payment Method
# ---------------------------------------------------------------------------


def test_order_create_in_rejects_empty_items_and_over_20_lines() -> None:
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate({"items": [], "paymentMethod": "cod_simulated"})

    too_many_lines = [
        {"variantId": 1000 + idx, "grindCode": "phin", "quantity": 1}
        for idx in range(21)
    ]
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate({"items": too_many_lines, "paymentMethod": "cod_simulated"})


@pytest.mark.parametrize("bad_qty", [0, -1, 21, 100, True, False, 1.0, 2.5, "2", None])
def test_order_create_in_rejects_invalid_quantity_values_and_types(bad_qty: object) -> None:
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate(
            {
                "items": [{"variantId": 1011, "grindCode": "phin", "quantity": bad_qty}],
                "paymentMethod": "cod_simulated",
            }
        )


@pytest.mark.parametrize("bad_variant", [0, -5, True, False, 1011.0, 1011.5, "1011", None])
def test_order_create_in_rejects_invalid_variant_id_values_and_types(bad_variant: object) -> None:
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate(
            {
                "items": [{"variantId": bad_variant, "grindCode": "phin", "quantity": 1}],
                "paymentMethod": "cod_simulated",
            }
        )


def test_order_create_in_rejects_total_over_50_and_merged_duplicate_over_20() -> None:
    # Tổng 51 gói trên 3 biến thể khác nhau
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate(
            {
                "items": [
                    {"variantId": 1011, "grindCode": "phin", "quantity": 20},
                    {"variantId": 1012, "grindCode": "phin", "quantity": 20},
                    {"variantId": 1021, "grindCode": "whole_bean", "quantity": 11},
                ],
                "paymentMethod": "cod_simulated",
            }
        )

    # Hai dòng trùng (1011, phin) gộp lại thành 21 > 20
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate(
            {
                "items": [
                    {"variantId": 1011, "grindCode": "phin", "quantity": 15},
                    {"variantId": 1011, "grindCode": "phin", "quantity": 6},
                ],
                "paymentMethod": "cod_simulated",
            }
        )


@pytest.mark.parametrize("bad_grind", ["french_press", "turkish", "", "PHIN", 123, None])
def test_order_create_in_rejects_invalid_grind_code(bad_grind: object) -> None:
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate(
            {
                "items": [{"variantId": 1011, "grindCode": bad_grind, "quantity": 1}],
                "paymentMethod": "cod_simulated",
            }
        )


@pytest.mark.parametrize("bad_payment", ["vnpay", "momo", "bank_transfer", "cod", "", None, 1])
def test_order_create_in_rejects_invalid_payment_method(bad_payment: object) -> None:
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate(
            {
                "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
                "paymentMethod": bad_payment,
            }
        )


# ---------------------------------------------------------------------------
# 3. Extra Fields, Client-Supplied Prices, PII & Secrets Forbidden
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "forbidden_root_field",
    [
        {"price": 1000},
        {"subtotalAmount": 1000},
        {"shippingFee": 0},
        {"totalAmount": 1000},
        {"total": 1000},
        {"fullName": "Nguyễn Văn A"},
        {"phone": "0912345678"},
        {"email": "khach@example.com"},
        {"province": "TP. Hồ Chí Minh"},
        {"address": "123 Đường Lê Lợi, Quận 1"},
        {"note": "Giao giờ hành chính"},
        {"guestToken": "a" * 64},
        {"password": "super-secret-password"},
        {"authorization": "Bearer fake"},
        {"unknownField": "abc"},
    ],
)
def test_order_create_in_forbids_extra_fields_pii_prices_and_secrets(
    forbidden_root_field: dict[str, object],
) -> None:
    payload = {
        "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
        "paymentMethod": "cod_simulated",
        **forbidden_root_field,
    }
    with pytest.raises(ValidationError) as exc_info:
        OrderCreateIn.model_validate(payload)

    # Khi đi qua bộ lọc lỗi an toàn, giá trị PII/bí mật tuyệt đối không được phản chiếu
    sanitized = sanitize_validation_errors(exc_info.value.errors())
    assert len(sanitized) >= 1
    assert sanitized[0]["type"] == "extra_forbidden"
    for raw_val in forbidden_root_field.values():
        if isinstance(raw_val, str) and len(raw_val) >= 4:
            assert raw_val not in str(sanitized)


@pytest.mark.parametrize(
    "forbidden_item_field",
    [
        {"unitPrice": 1000},
        {"price": 1000},
        {"lineTotal": 2000},
        {"productId": 101},
        {"sku": "TNX-ROB-250"},
    ],
)
def test_order_create_item_in_forbids_extra_client_price_or_snapshot_fields(
    forbidden_item_field: dict[str, object],
) -> None:
    payload = {
        "items": [
            {
                "variantId": 1011,
                "grindCode": "phin",
                "quantity": 1,
                **forbidden_item_field,
            }
        ],
        "paymentMethod": "cod_simulated",
    }
    with pytest.raises(ValidationError):
        OrderCreateIn.model_validate(payload)


# ---------------------------------------------------------------------------
# 4. Response Serialization (camelCase) & Zero Internal Field Leakage
# ---------------------------------------------------------------------------


def test_order_to_out_maps_orm_to_exact_camelcase_without_leaking_internal_fields() -> None:
    created_at = datetime(2026, 12, 28, 9, 30, 0, tzinfo=timezone.utc)
    fake_orm_item = SimpleNamespace(
        id=9001,
        order_id=5001,
        variant_id=1011,
        grind_option_id=2,
        variant=SimpleNamespace(id=1011, product_id=101),
        product_slug_snapshot="robusta-buon-ma-thuot",
        product_name_snapshot="Robusta Buôn Ma Thuột",
        sku_snapshot="TNX-ROB-BMT-250",
        weight_grams_snapshot=250,
        grind_code_snapshot="phin",
        grind_label_snapshot="Xay pha Phin truyền thống",
        unit_price_snapshot_vnd=135000,
        quantity=2,
        line_total_vnd=270000,
        created_at=created_at,
    )
    fake_orm_order = SimpleNamespace(
        id=5001,
        order_code="TNX-DEMO-20261228-AB12CD34",
        guest_session_hash="9" * 64,
        idempotency_key="550e8400-e29b-41d4-a716-446655440000",
        request_fingerprint="f" * 64,
        is_simulated=True,
        status="cho_xac_nhan_demo",
        payment_method="cod_simulated",
        total_items=2,
        subtotal_vnd=270000,
        shipping_fee_vnd=0,
        total_vnd=270000,
        shipping_note=DEFAULT_SIMULATED_SHIPPING_NOTE,
        created_at=created_at,
        updated_at=created_at,
        items=[fake_orm_item],
    )

    order_out = order_to_out(fake_orm_order)  # type: ignore[arg-type]
    serialized = order_out.model_dump(mode="json")

    expected_order_keys = {
        "orderCode",
        "isSimulated",
        "status",
        "statusLabel",
        "paymentMethod",
        "paymentMethodLabel",
        "createdAt",
        "items",
        "totalItems",
        "subtotalAmount",
        "shippingFee",
        "totalAmount",
        "shippingNote",
    }
    expected_item_keys = {
        "productId",
        "productSlug",
        "productName",
        "variantId",
        "sku",
        "weightGrams",
        "grindId",
        "grindLabel",
        "quantity",
        "unitPrice",
        "lineTotal",
    }

    assert set(serialized.keys()) == expected_order_keys
    assert len(serialized["items"]) == 1
    assert set(serialized["items"][0].keys()) == expected_item_keys

    # Kiểm tra giá trị cụ thể tương thích DemoOrderRecord trên Frontend
    assert serialized["orderCode"] == "TNX-DEMO-20261228-AB12CD34"
    assert serialized["isSimulated"] is True
    assert serialized["status"] == "cho_xac_nhan_demo"
    assert serialized["statusLabel"] == ORDER_STATUS_LABELS["cho_xac_nhan_demo"]
    assert serialized["paymentMethod"] == "cod_simulated"
    assert serialized["paymentMethodLabel"] == PAYMENT_METHOD_LABELS["cod_simulated"]
    assert serialized["totalItems"] == 2
    assert serialized["subtotalAmount"] == 270000
    assert serialized["shippingFee"] == 0
    assert serialized["totalAmount"] == 270000
    assert serialized["items"][0]["productId"] == 101
    assert serialized["items"][0]["grindId"] == "phin"
    assert isinstance(serialized["createdAt"], str)

    # Tuyệt đối không lộ các trường nội bộ / nhạy cảm
    raw_dump_str = str(serialized)
    for forbidden_key in (
        "guest_session_hash",
        "guestSessionHash",
        "idempotency_key",
        "idempotencyKey",
        "request_fingerprint",
        "requestFingerprint",
        "updated_at",
        "updatedAt",
    ):
        assert forbidden_key not in serialized
        assert forbidden_key not in raw_dump_str
    assert ("9" * 64) not in raw_dump_str
    assert ("f" * 64) not in raw_dump_str
    assert "550e8400-e29b-41d4-a716-446655440000" not in raw_dump_str

    # Kiểm tra các wrapper response schemas: OrderCreatedOut, OrderListOut, OrderDeleteOut
    created_out = OrderCreatedOut(order=order_out, replayed=True).model_dump(mode="json")
    assert set(created_out.keys()) == {"order", "replayed"}
    assert created_out["replayed"] is True

    list_out = OrderListOut(items=[order_out], total=1).model_dump(mode="json")
    assert set(list_out.keys()) == {"items", "total"}
    assert list_out["total"] == 1

    delete_out = OrderDeleteOut(deletedCount=3).model_dump(mode="json")
    assert delete_out == {"deletedCount": 3}


def test_order_out_forbids_injecting_internal_fields_directly() -> None:
    item = OrderItemOut(
        productId=101,
        productSlug="robusta-buon-ma-thuot",
        productName="Robusta Buôn Ma Thuột",
        variantId=1011,
        sku="TNX-ROB-BMT-250",
        weightGrams=250,
        grindId="phin",
        grindLabel="Xay pha Phin truyền thống",
        quantity=1,
        unitPrice=135000,
        lineTotal=135000,
    )
    with pytest.raises(ValidationError):
        OrderOut(
            orderCode="TNX-DEMO-20261228-AB12CD34",
            isSimulated=True,
            status="cho_xac_nhan_demo",
            statusLabel=ORDER_STATUS_LABELS["cho_xac_nhan_demo"],
            paymentMethod="cod_simulated",
            paymentMethodLabel=PAYMENT_METHOD_LABELS["cod_simulated"],
            createdAt=datetime.now(timezone.utc),
            items=[item],
            totalItems=1,
            subtotalAmount=135000,
            shippingFee=0,
            totalAmount=135000,
            shippingNote=DEFAULT_SIMULATED_SHIPPING_NOTE,
            guest_session_hash="a" * 64,  # type: ignore[call-arg]
        )
