"""Tiện ích bảo mật và chuẩn hóa dữ liệu đơn hàng cho Backend TIỆM NGÀY XƯA.

Nguyên tắc thiết kế (Mini Full-stack MVP — Giai đoạn 4D.1):
- Các hàm thuần, có type hints đầy đủ, chỉ dùng Python Standard Library.
- KHÔNG lưu `X-Guest-Token` thô vào Database và KHÔNG ghi raw token hay hash ra log.
- Dùng `hmac.compare_digest` khi so sánh chuỗi băm trong bộ nhớ.
- Lưu ý quan trọng về mật mã: kiểm tra định dạng (64 ký tự hex hoặc base64url 32 byte)
  chỉ bảo đảm đúng cấu trúc & độ dài 256-bit, KHÔNG tự bảo đảm token có đủ entropy.
  Token phải được sinh bằng bộ tạo số ngẫu nhiên mật mã (CSPRNG, VD `crypto.getRandomValues`)
  ở phía Frontend trong Giai đoạn 5A.
"""

from __future__ import annotations

import base64
import binascii
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import hmac
import json
import re
import secrets
from typing import Any, Protocol

from app.schemas.product import GrindOptionId

GUEST_TOKEN_BYTE_LENGTH = 32
GUEST_TOKEN_HEX_RE = re.compile(r"^[0-9a-fA-F]{64}$")
# 32 byte mã hóa base64url luôn có 43 ký tự (không padding) hoặc 44 ký tự (1 dấu '=')
GUEST_TOKEN_B64URL_RE = re.compile(r"^[A-Za-z0-9_-]{43}=?$")

IDEMPOTENCY_KEY_MIN_LENGTH = 16
IDEMPOTENCY_KEY_MAX_LENGTH = 128
IDEMPOTENCY_KEY_RE = re.compile(r"^[A-Za-z0-9._:-]{16,128}$")

ORDER_CODE_PREFIX = "TNX-DEMO"
ORDER_CODE_RANDOM_LENGTH = 8
# Bảng chữ cái in hoa & chữ số không gây nhầm lẫn (tập con của [A-Z0-9])
ORDER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
ORDER_CODE_RE = re.compile(r"^TNX-DEMO-[0-9]{8}-[A-Z0-9]{8}$")

VALID_GRIND_CODES: frozenset[str] = frozenset(
    {"whole_bean", "phin", "espresso", "pour_over", "cold_brew"}
)

DEFAULT_ORDER_MAX_LINES = 20
DEFAULT_ORDER_MAX_ITEM_QUANTITY = 20
DEFAULT_ORDER_MAX_TOTAL_ITEMS = 50


class InvalidGuestTokenError(ValueError):
    """Lỗi khi header `X-Guest-Token` bị thiếu hoặc sai định dạng (Router 4D.2 -> HTTP 401)."""


class InvalidIdempotencyKeyError(ValueError):
    """Lỗi khi header `Idempotency-Key` bị thiếu hoặc sai định dạng (Router 4D.2 -> HTTP 422)."""


class OrderLimitExceededError(ValueError):
    """Lỗi khi dữ liệu dòng đơn hàng vượt giới hạn nghiệp vụ của bản Demo."""


class OrderItemLike(Protocol):
    """Giao diện tối thiểu của một dòng sản phẩm trước khi chuẩn hóa."""

    variantId: int
    grindCode: GrindOptionId
    quantity: int


@dataclass(frozen=True, slots=True)
class NormalizedOrderLine:
    """Một dòng đơn hàng bất biến sau khi gộp trùng `(variant_id, grind_code)` và sắp xếp."""

    variant_id: int
    grind_code: GrindOptionId
    quantity: int


def _is_canonical_32_byte_base64url(token: str) -> bool:
    """Kiểm tra token là chuỗi base64url chuẩn giải mã ra đúng 32 byte (không dư bit rác)."""
    if not GUEST_TOKEN_B64URL_RE.fullmatch(token):
        return False

    padded = token if token.endswith("=") else f"{token}="
    try:
        decoded = base64.urlsafe_b64decode(padded.encode("ascii"))
    except (binascii.Error, ValueError):
        return False

    if len(decoded) != GUEST_TOKEN_BYTE_LENGTH:
        return False

    canonical_no_pad = base64.urlsafe_b64encode(decoded).decode("ascii").rstrip("=")
    token_no_pad = token.rstrip("=")
    return hmac.compare_digest(canonical_no_pad, token_no_pad)


def validate_guest_token(raw_token: str | None) -> str:
    """Xác thực định dạng `X-Guest-Token` (64 hex hoặc base64url biểu diễn đúng 32 byte).

    Không tự cắt khoảng trắng và không bao giờ phản chiếu giá trị token thô trong thông báo lỗi.
    """
    if not isinstance(raw_token, str) or not raw_token:
        raise InvalidGuestTokenError(
            "Thiếu hoặc không hợp lệ mã phiên khách (X-Guest-Token)."
        )

    if GUEST_TOKEN_HEX_RE.fullmatch(raw_token):
        return raw_token

    if _is_canonical_32_byte_base64url(raw_token):
        return raw_token

    raise InvalidGuestTokenError(
        "Mã phiên khách (X-Guest-Token) không đúng định dạng 256-bit (64 ký tự hex hoặc base64url 32 byte)."
    )


def hash_guest_token(raw_token: str) -> str:
    """Xác thực `X-Guest-Token` và băm SHA-256 (64 ký tự hex thường) để lưu/truy vấn DB."""
    validated = validate_guest_token(raw_token)
    return hashlib.sha256(validated.encode("utf-8")).hexdigest()


def constant_time_hash_equals(expected_hash: str, actual_hash: str) -> bool:
    """So sánh hai chuỗi băm theo thời gian hằng số bằng `hmac.compare_digest`."""
    if not isinstance(expected_hash, str) or not isinstance(actual_hash, str):
        return False
    return hmac.compare_digest(
        expected_hash.encode("utf-8"),
        actual_hash.encode("utf-8"),
    )


def validate_idempotency_key(raw_key: str | None) -> str:
    """Xác thực header `Idempotency-Key` (16–128 ký tự ASCII an toàn, không khoảng trắng).

    Router ở Giai đoạn 4D.2 ánh xạ `InvalidIdempotencyKeyError` sang HTTP 422.
    """
    if not isinstance(raw_key, str) or not raw_key:
        raise InvalidIdempotencyKeyError(
            "Thiếu khóa chống trùng lặp yêu cầu (Idempotency-Key)."
        )

    if not IDEMPOTENCY_KEY_RE.fullmatch(raw_key):
        raise InvalidIdempotencyKeyError(
            "Khóa chống trùng lặp (Idempotency-Key) phải dài 16–128 ký tự "
            "và chỉ chứa chữ cái, chữ số hoặc ký tự '.', '_', ':', '-'."
        )

    return raw_key


def _extract_item_fields(item: OrderItemLike | NormalizedOrderLine | Mapping[str, Any]) -> tuple[int, str, int]:
    """Đọc `(variant_id, grind_code, quantity)` mà không làm thay đổi đối tượng đầu vào."""
    if isinstance(item, NormalizedOrderLine):
        return item.variant_id, item.grind_code, item.quantity

    if isinstance(item, Mapping):
        variant_id = item.get("variantId", item.get("variant_id"))
        grind_code = item.get("grindCode", item.get("grind_code"))
        quantity = item.get("quantity")
        return variant_id, grind_code, quantity  # type: ignore[return-value]

    return item.variantId, item.grindCode, item.quantity


def normalize_order_items(
    items: Sequence[OrderItemLike | NormalizedOrderLine | Mapping[str, Any]],
    *,
    max_lines: int = DEFAULT_ORDER_MAX_LINES,
    max_item_quantity: int = DEFAULT_ORDER_MAX_ITEM_QUANTITY,
    max_total_items: int = DEFAULT_ORDER_MAX_TOTAL_ITEMS,
) -> tuple[NormalizedOrderLine, ...]:
    """Chuẩn hóa danh sách dòng đơn hàng theo quy tắc nghiệp vụ đã phê duyệt.

    - Không thay đổi danh sách hoặc phần tử đầu vào tại chỗ (non-mutating).
    - Gộp các dòng trùng `(variantId, grindCode)` và cộng dồn `quantity`.
    - Sắp xếp tăng dần theo `(variant_id, grind_code)` để kết quả ổn định.
    - Kiểm tra giới hạn số dòng thô (`1..max_lines`), giới hạn từng dòng sau khi gộp
      (`1..max_item_quantity`) và tổng số lượng gói (`1..max_total_items`).
    """
    if not items:
        raise OrderLimitExceededError("Đơn hàng phải có ít nhất 1 sản phẩm.")

    if len(items) > max_lines:
        raise OrderLimitExceededError(
            f"Đơn hàng mô phỏng cho phép tối đa {max_lines} dòng sản phẩm."
        )

    merged: dict[tuple[int, GrindOptionId], int] = {}

    for raw_item in items:
        variant_id, grind_code, quantity = _extract_item_fields(raw_item)

        if isinstance(variant_id, bool) or not isinstance(variant_id, int) or variant_id <= 0:
            raise OrderLimitExceededError("Mã biến thể (variantId) phải là số nguyên dương.")

        if not isinstance(grind_code, str) or grind_code not in VALID_GRIND_CODES:
            raise OrderLimitExceededError("Mã độ xay (grindCode) không hợp lệ.")

        if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity < 1:
            raise OrderLimitExceededError("Số lượng từng dòng phải là số nguyên dương.")

        if quantity > max_item_quantity:
            raise OrderLimitExceededError(
                f"Số lượng mỗi dòng không được vượt quá {max_item_quantity} gói."
            )

        key: tuple[int, GrindOptionId] = (variant_id, grind_code)  # type: ignore[assignment]
        merged[key] = merged.get(key, 0) + quantity

    normalized_lines: list[NormalizedOrderLine] = []
    total_quantity = 0

    for (variant_id, grind_code), merged_qty in sorted(merged.items(), key=lambda entry: entry[0]):
        if merged_qty > max_item_quantity:
            raise OrderLimitExceededError(
                f"Tổng số lượng sau khi gộp các dòng trùng quy cách và độ xay "
                f"không được vượt quá {max_item_quantity} gói mỗi dòng."
            )
        total_quantity += merged_qty
        normalized_lines.append(
            NormalizedOrderLine(
                variant_id=variant_id,
                grind_code=grind_code,
                quantity=merged_qty,
            )
        )

    if total_quantity > max_total_items:
        raise OrderLimitExceededError(
            f"Tổng số lượng sản phẩm trong một đơn hàng mô phỏng "
            f"không được vượt quá {max_total_items} gói."
        )

    return tuple(normalized_lines)


def compute_request_fingerprint(
    items: Sequence[OrderItemLike | NormalizedOrderLine | Mapping[str, Any]],
    payment_method: str,
    *,
    max_lines: int = DEFAULT_ORDER_MAX_LINES,
    max_item_quantity: int = DEFAULT_ORDER_MAX_ITEM_QUANTITY,
    max_total_items: int = DEFAULT_ORDER_MAX_TOTAL_ITEMS,
) -> str:
    """Tính SHA-256 fingerprint tất định từ danh sách `items` đã chuẩn hóa và `paymentMethod`.

    - Độc lập với thứ tự dòng gửi lên và độc lập với việc client tách hay gộp dòng trùng.
    - Thay đổi ngay khi khác `variantId`, `grindCode`, `quantity` hoặc `paymentMethod`.
    - Không chứa timestamp, giá bán hay tồn kho hiện tại.
    """
    if not isinstance(payment_method, str) or not payment_method.strip():
        raise ValueError("Phương thức thanh toán (paymentMethod) không hợp lệ.")

    normalized = normalize_order_items(
        items,
        max_lines=max_lines,
        max_item_quantity=max_item_quantity,
        max_total_items=max_total_items,
    )

    canonical_payload = {
        "items": [
            {
                "grindCode": line.grind_code,
                "quantity": line.quantity,
                "variantId": line.variant_id,
            }
            for line in normalized
        ],
        "paymentMethod": payment_method,
    }
    canonical_json = json.dumps(
        canonical_payload,
        ensure_ascii=True,
        separators=(",", ":"),
        sort_keys=True,
    )
    return hashlib.sha256(canonical_json.encode("utf-8")).hexdigest()


def generate_demo_order_code(now: datetime | None = None) -> str:
    """Sinh mã đơn hàng mô phỏng theo định dạng `TNX-DEMO-YYYYMMDD-XXXXXXXX`.

    - Ngày `YYYYMMDD` được chuẩn hóa theo UTC (đồng bộ với `orders.created_at` `TIMESTAMPTZ`).
    - Hậu tố 8 ký tự in hoa/chữ số được sinh bằng `secrets.choice`.
    - Khớp 100% ràng buộc PostgreSQL `CHECK (order_code ~ '^TNX-DEMO-[0-9]{8}-[A-Z0-9]{8}$')`.
    - Xử lý xung đột `UNIQUE (order_code)` sẽ tách biệt với xung đột `Idempotency-Key`
      trong `order_service.py` ở Giai đoạn 4D.2.
    """
    current_time = now if now is not None else datetime.now(timezone.utc)
    if current_time.tzinfo is None:
        utc_time = current_time.replace(tzinfo=timezone.utc)
    else:
        utc_time = current_time.astimezone(timezone.utc)

    date_part = utc_time.strftime("%Y%m%d")
    random_part = "".join(
        secrets.choice(ORDER_CODE_ALPHABET) for _ in range(ORDER_CODE_RANDOM_LENGTH)
    )
    return f"{ORDER_CODE_PREFIX}-{date_part}-{random_part}"


def is_valid_demo_order_code(order_code: str) -> bool:
    """Kiểm tra mã đơn hàng khớp định dạng `TNX-DEMO-YYYYMMDD-XXXXXXXX`."""
    return isinstance(order_code, str) and bool(ORDER_CODE_RE.fullmatch(order_code))


def sanitize_validation_errors(errors: Sequence[Mapping[str, Any]]) -> list[dict[str, Any]]:
    """Làm sạch danh sách lỗi Pydantic validation trước khi trả về client.

    - Loại bỏ toàn bộ trường `input` và dữ liệu ngữ cảnh `ctx` để không phản chiếu
      raw token, bí mật hay dữ liệu PII (họ tên, SĐT, email, địa chỉ) bị từ chối.
    - Với lỗi `extra_forbidden`, ẩn tên trường tùy ý do client tự đặt thành
      `<disallowed_field>` để tránh phản chiếu tên trường chứa dữ liệu nhạy cảm.
    """
    sanitized: list[dict[str, Any]] = []
    for err in errors:
        raw_loc = err.get("loc", ())
        loc = [str(part) for part in raw_loc] if isinstance(raw_loc, (list, tuple)) else [str(raw_loc)]
        err_type = str(err.get("type", "validation_error"))
        raw_msg = str(err.get("msg", "Dữ liệu đầu vào không hợp lệ."))

        if err_type == "extra_forbidden":
            if loc:
                loc = [*loc[:-1], "<disallowed_field>"]
            else:
                loc = ["<disallowed_field>"]
            safe_msg = "Trường dữ liệu này không được phép gửi trong yêu cầu đặt hàng mô phỏng."
        else:
            safe_msg = raw_msg

        sanitized.append(
            {
                "loc": loc,
                "type": err_type,
                "msg": safe_msg,
            }
        )
    return sanitized
