"""Kiểm thử tự động cho `backend/app/core/security.py` (Giai đoạn 4D.1).

Phạm vi:
- Xác thực định dạng `X-Guest-Token` (64 hex & base64url 32 byte hợp lệ / không hợp lệ).
- Băm SHA-256 chính xác và so sánh hằng thời gian `hmac.compare_digest`.
- Xác thực `Idempotency-Key` theo biên 16–128 ký tự và ký tự hợp lệ.
- Chuẩn hóa dòng đơn hàng (gộp trùng, sắp xếp ổn định, không mutate input, chặn vượt giới hạn).
- `request_fingerprint` tất định (không phụ thuộc thứ tự dòng / tách dòng, thay đổi khi khác nội dung).
- Sinh mã đơn `TNX-DEMO-YYYYMMDD-XXXXXXXX` tương thích CHECK constraint PostgreSQL.
- Làm sạch lỗi Pydantic validation không phản chiếu PII hay bí mật.
"""

from __future__ import annotations

import base64
from datetime import datetime, timedelta, timezone
import hashlib
from pathlib import Path
import re
import secrets
import sys

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.security import (
    InvalidGuestTokenError,
    InvalidIdempotencyKeyError,
    NormalizedOrderLine,
    ORDER_CODE_RE,
    OrderLimitExceededError,
    compute_request_fingerprint,
    constant_time_hash_equals,
    generate_demo_order_code,
    hash_guest_token,
    is_valid_demo_order_code,
    normalize_order_items,
    sanitize_validation_errors,
    validate_guest_token,
    validate_idempotency_key,
)


# ---------------------------------------------------------------------------
# 1. Guest Token & SHA-256
# ---------------------------------------------------------------------------


def test_validate_guest_token_accepts_valid_64_char_hex_and_hashes_accurately() -> None:
    hex_lower = secrets.token_hex(32)
    hex_upper = hex_lower.upper()

    assert validate_guest_token(hex_lower) == hex_lower
    assert validate_guest_token(hex_upper) == hex_upper

    expected_hash = hashlib.sha256(hex_lower.encode("utf-8")).hexdigest()
    actual_hash = hash_guest_token(hex_lower)

    assert actual_hash == expected_hash
    assert re.fullmatch(r"^[0-9a-f]{64}$", actual_hash) is not None
    assert constant_time_hash_equals(expected_hash, actual_hash) is True
    assert constant_time_hash_equals(expected_hash, "0" * 64) is False


def test_validate_guest_token_accepts_valid_32_byte_base64url_with_or_without_padding() -> None:
    raw_bytes = secrets.token_bytes(32)
    b64_padded = base64.urlsafe_b64encode(raw_bytes).decode("ascii")  # 44 ký tự (kết thúc '=')
    b64_unpadded = b64_padded.rstrip("=")  # 43 ký tự

    assert len(b64_padded) == 44
    assert len(b64_unpadded) == 43

    assert validate_guest_token(b64_padded) == b64_padded
    assert validate_guest_token(b64_unpadded) == b64_unpadded
    assert hash_guest_token(b64_unpadded) == hashlib.sha256(b64_unpadded.encode("utf-8")).hexdigest()


@pytest.mark.parametrize(
    "bad_token",
    [
        None,
        "",
        "   ",
        "a" * 63,  # hex thiếu 1 ký tự
        "a" * 65,  # hex thừa 1 ký tự
        "g" * 64,  # không phải hex và không phải 43/44 base64url
        f" {'a' * 64}",  # khoảng trắng đầu
        f"{'a' * 64}\n",  # ký tự xuống dòng cuối
        base64.urlsafe_b64encode(b"x" * 31).decode("ascii").rstrip("="),  # chỉ 31 byte
        base64.urlsafe_b64encode(b"x" * 33).decode("ascii").rstrip("="),  # 33 byte
        "A" * 42 + "B",  # ký tự cuối có bit thừa không chuẩn cho 32 byte base64url
        base64.b64encode(b"\xff" * 32).decode("ascii").rstrip("="),  # base64 thường chứa '+' hoặc '/'
        "short-token-1234",
    ],
)
def test_validate_guest_token_rejects_invalid_values_without_echoing_raw_token(
    bad_token: str | None,
) -> None:
    with pytest.raises(InvalidGuestTokenError) as exc_info:
        validate_guest_token(bad_token)

    if isinstance(bad_token, str) and len(bad_token.strip()) >= 8:
        assert bad_token not in str(exc_info.value)


# ---------------------------------------------------------------------------
# 2. Idempotency-Key
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "valid_key",
    [
        "a" * 16,
        "b" * 128,
        "550e8400-e29b-41d4-a716-446655440000",
        "order_2026.12.28:checkout-001",
    ],
)
def test_validate_idempotency_key_accepts_valid_boundaries(valid_key: str) -> None:
    assert validate_idempotency_key(valid_key) == valid_key


@pytest.mark.parametrize(
    "bad_key",
    [
        None,
        "",
        "   ",
        "a" * 15,  # ngắn hơn 16
        "a" * 129,  # dài hơn 128
        "550e8400 e29b 41d4 a716",  # chứa khoảng trắng
        " 550e8400-e29b-41d4-a716-446655440000 ",  # khoảng trắng đầu/cuối
        "550e8400-e29b-41d4-a716-446655440000\r\n",  # CRLF
        "khóa-tiếng-việt-có-dấu-2026",  # non-ASCII
        "key-with-slash/1234567890",  # ký tự '/' ngoài whitelist
    ],
)
def test_validate_idempotency_key_rejects_invalid_values(bad_key: str | None) -> None:
    with pytest.raises(InvalidIdempotencyKeyError) as exc_info:
        validate_idempotency_key(bad_key)

    if isinstance(bad_key, str) and len(bad_key.strip()) >= 8:
        assert bad_key not in str(exc_info.value)


# ---------------------------------------------------------------------------
# 3. Normalization & Deterministic Request Fingerprint
# ---------------------------------------------------------------------------


def test_normalize_order_items_merges_duplicates_sorts_and_does_not_mutate_input() -> None:
    raw_items = [
        {"variantId": 1032, "grindCode": "phin", "quantity": 2},
        {"variantId": 1011, "grindCode": "phin", "quantity": 1},
        {"variantId": 1011, "grindCode": "espresso", "quantity": 3},
        {"variantId": 1011, "grindCode": "phin", "quantity": 4},
    ]
    snapshot_before = [dict(item) for item in raw_items]

    normalized = normalize_order_items(raw_items)

    assert normalized == (
        NormalizedOrderLine(variant_id=1011, grind_code="espresso", quantity=3),
        NormalizedOrderLine(variant_id=1011, grind_code="phin", quantity=5),
        NormalizedOrderLine(variant_id=1032, grind_code="phin", quantity=2),
    )
    # Input gốc hoàn toàn không bị sửa đổi tại chỗ
    assert raw_items == snapshot_before


def test_normalize_order_items_rejects_merged_line_over_20_and_total_over_50() -> None:
    with pytest.raises(OrderLimitExceededError):
        normalize_order_items(
            [
                {"variantId": 1011, "grindCode": "phin", "quantity": 12},
                {"variantId": 1011, "grindCode": "phin", "quantity": 9},
            ]
        )

    with pytest.raises(OrderLimitExceededError):
        normalize_order_items(
            [
                {"variantId": 1011, "grindCode": "phin", "quantity": 20},
                {"variantId": 1012, "grindCode": "phin", "quantity": 20},
                {"variantId": 1021, "grindCode": "whole_bean", "quantity": 11},
            ]
        )


def test_request_fingerprint_is_order_independent_and_merge_invariant() -> None:
    payload_a = [
        {"variantId": 1031, "grindCode": "espresso", "quantity": 2},
        {"variantId": 1011, "grindCode": "phin", "quantity": 3},
    ]
    payload_b = [
        {"variantId": 1011, "grindCode": "phin", "quantity": 1},
        {"variantId": 1031, "grindCode": "espresso", "quantity": 2},
        {"variantId": 1011, "grindCode": "phin", "quantity": 2},
    ]

    fp_a = compute_request_fingerprint(payload_a, "cod_simulated")
    fp_b = compute_request_fingerprint(payload_b, "cod_simulated")

    assert fp_a == fp_b
    assert re.fullmatch(r"^[0-9a-f]{64}$", fp_a) is not None


def test_request_fingerprint_changes_when_variant_grind_quantity_or_payment_differs() -> None:
    base = [{"variantId": 1011, "grindCode": "phin", "quantity": 2}]
    fp_base = compute_request_fingerprint(base, "cod_simulated")

    fp_diff_qty = compute_request_fingerprint(
        [{"variantId": 1011, "grindCode": "phin", "quantity": 3}],
        "cod_simulated",
    )
    fp_diff_grind = compute_request_fingerprint(
        [{"variantId": 1011, "grindCode": "espresso", "quantity": 2}],
        "cod_simulated",
    )
    fp_diff_variant = compute_request_fingerprint(
        [{"variantId": 1012, "grindCode": "phin", "quantity": 2}],
        "cod_simulated",
    )
    fp_diff_payment = compute_request_fingerprint(base, "other_simulated")

    assert len({fp_base, fp_diff_qty, fp_diff_grind, fp_diff_variant, fp_diff_payment}) == 5


# ---------------------------------------------------------------------------
# 4. Demo Order Code Generation
# ---------------------------------------------------------------------------


def test_generate_demo_order_code_matches_postgres_check_constraint() -> None:
    fixed_vn_time = datetime(2026, 12, 28, 2, 30, 0, tzinfo=timezone(timedelta(hours=7)))
    # 2026-12-28 02:30+07:00 == 2026-12-27 19:30 UTC
    code_utc = generate_demo_order_code(now=fixed_vn_time)
    assert code_utc.startswith("TNX-DEMO-20261227-")
    assert ORDER_CODE_RE.fullmatch(code_utc) is not None
    assert is_valid_demo_order_code(code_utc) is True

    generated = {generate_demo_order_code() for _ in range(50)}
    assert len(generated) == 50
    for code in generated:
        assert ORDER_CODE_RE.fullmatch(code) is not None


def test_is_valid_demo_order_code_rejects_malformed_codes() -> None:
    assert is_valid_demo_order_code("TNX-DEMO-20261228-ABCD") is False  # chỉ 4 ký tự cuối
    assert is_valid_demo_order_code("TNX-DEMO-20261228-abcd1234") is False  # chữ thường
    assert is_valid_demo_order_code("TNX-REAL-20261228-ABCD1234") is False  # sai tiền tố


# ---------------------------------------------------------------------------
# 5. Safe Validation Error Sanitization
# ---------------------------------------------------------------------------


def test_sanitize_validation_errors_strips_input_and_ctx_values() -> None:
    raw_errors = [
        {
            "type": "extra_forbidden",
            "loc": ("body", "phone"),
            "msg": "Extra inputs are not permitted",
            "input": "0912345678",
            "ctx": {"raw": "secret-token-value"},
        }
    ]
    cleaned = sanitize_validation_errors(raw_errors)

    assert len(cleaned) == 1
    assert cleaned[0]["loc"] == ["body", "<disallowed_field>"]
    assert "input" not in cleaned[0]
    assert "ctx" not in cleaned[0]
    assert "phone" not in str(cleaned)
    assert "0912345678" not in str(cleaned)
    assert "secret-token-value" not in str(cleaned)
