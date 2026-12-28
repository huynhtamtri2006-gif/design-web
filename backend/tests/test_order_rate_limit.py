"""Kiểm thử tự động cho `backend/app/core/rate_limit.py` (Giai đoạn 4D.1).

Phạm vi:
- POST /api/v1/orders: tối đa 10 yêu cầu trong 60 giây; yêu cầu thứ 11 bị từ chối kèm `retry_after_seconds`.
- DELETE /api/v1/orders: tối đa 5 yêu cầu trong 60 giây; yêu cầu thứ 6 bị từ chối kèm `retry_after_seconds`.
- Dùng đồng hồ giả lập (`FakeClock`) thay cho `time.sleep(60)` nên kiểm thử chạy tức thì.
- Tách biệt cửa sổ POST và DELETE; phân biệt các phiên khách hàng; chống lạm dụng xoay token từ cùng IP.
- An toàn đa luồng (`ThreadPoolExecutor`) và dọn sạch các bucket hết hạn khỏi bộ nhớ.
- Giới hạn kích thước Request Body đúng biên `16.384` byte (PASS) và `16.385` byte (FAIL),
  kể cả khi `Content-Length` bị bỏ qua hoặc khai báo thấp hơn thực tế.
"""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.core.rate_limit import (
    DEFAULT_MAX_ORDER_REQUEST_BYTES,
    OrderRateLimiter,
    RateLimitExceededError,
    RequestBodyTooLargeError,
    normalize_direct_client_ip,
    read_async_stream_with_limit,
    read_chunks_with_limit,
    validate_content_length_header,
)


class FakeClock:
    """Đồng hồ monotonic giả lập giúp kiểm thử sliding-window không cần chờ 60 giây thực."""

    def __init__(self, initial: float = 1000.0) -> None:
        self.now = initial

    def __call__(self) -> float:
        return self.now

    def advance(self, seconds: float) -> None:
        self.now += seconds


# ---------------------------------------------------------------------------
# 1. POST & DELETE Sliding-Window Limits
# ---------------------------------------------------------------------------


def test_post_orders_allows_10_requests_and_blocks_11th_with_retry_after() -> None:
    clock = FakeClock(initial=100.0)
    limiter = OrderRateLimiter.from_settings(get_settings(), clock=clock)
    guest_a = "a" * 64

    for idx in range(10):
        result = limiter.check_post_order(guest_session_hash=guest_a, client_ip="127.0.0.1")
        assert result.allowed is True
        assert result.limit == 10
        assert result.remaining == 9 - idx
        assert result.retry_after_seconds == 0

    with pytest.raises(RateLimitExceededError) as exc_info:
        limiter.check_post_order(guest_session_hash=guest_a, client_ip="127.0.0.1")

    assert exc_info.value.limit == 10
    assert exc_info.value.window_seconds == 60
    assert exc_info.value.retry_after_seconds == 60


def test_delete_orders_allows_5_requests_and_blocks_6th_with_retry_after() -> None:
    clock = FakeClock(initial=200.0)
    limiter = OrderRateLimiter.from_settings(get_settings(), clock=clock)
    guest_a = "b" * 64

    for idx in range(5):
        result = limiter.check_delete_orders(guest_session_hash=guest_a, client_ip="127.0.0.2")
        assert result.allowed is True
        assert result.limit == 5
        assert result.remaining == 4 - idx

    with pytest.raises(RateLimitExceededError) as exc_info:
        limiter.check_delete_orders(guest_session_hash=guest_a, client_ip="127.0.0.2")

    assert exc_info.value.limit == 5
    assert exc_info.value.retry_after_seconds == 60


def test_sliding_window_resets_precisely_after_expiry_without_sleeping() -> None:
    clock = FakeClock(initial=500.0)
    limiter = OrderRateLimiter(post_limit=10, delete_limit=5, window_seconds=60.0, clock=clock)
    guest = "c" * 64

    # Gửi 5 lượt tại t=500 và 5 lượt tại t=520 (đủ 10 lượt)
    for _ in range(5):
        limiter.check_post_order(guest_session_hash=guest, client_ip="10.0.0.1")
    clock.advance(20.0)  # t=520
    for _ in range(5):
        limiter.check_post_order(guest_session_hash=guest, client_ip="10.0.0.1")

    # Tại t=520, request thứ 11 phải chờ 40 giây (cho đến khi lượt t=500 hết hạn ở t=560)
    with pytest.raises(RateLimitExceededError) as exc_info:
        limiter.check_post_order(guest_session_hash=guest, client_ip="10.0.0.1")
    assert exc_info.value.retry_after_seconds == 40

    # Tiến 40 giây -> t=560: 5 lượt cũ nhất hết hạn, 5 lượt t=520 vẫn còn -> được phép thêm 5 lượt
    clock.advance(40.0)
    for idx in range(5):
        result = limiter.check_post_order(guest_session_hash=guest, client_ip="10.0.0.1")
        assert result.allowed is True
        assert result.remaining == 4 - idx

    # Lượt tiếp theo bị chặn và phải đợi lượt t=520 hết hạn ở t=580 (còn 20 giây)
    with pytest.raises(RateLimitExceededError) as exc_info_2:
        limiter.check_post_order(guest_session_hash=guest, client_ip="10.0.0.1")
    assert exc_info_2.value.retry_after_seconds == 20


# ---------------------------------------------------------------------------
# 2. Scope Separation, Guest Isolation & IP Protection
# ---------------------------------------------------------------------------


def test_post_and_delete_buckets_are_independent() -> None:
    clock = FakeClock(initial=1000.0)
    limiter = OrderRateLimiter(post_limit=10, delete_limit=5, clock=clock)
    guest = "d" * 64

    for _ in range(10):
        limiter.check_post_order(guest_session_hash=guest, client_ip="10.0.0.2")

    with pytest.raises(RateLimitExceededError):
        limiter.check_post_order(guest_session_hash=guest, client_ip="10.0.0.2")

    # Vẫn được phép gọi DELETE (5 lượt độc lập)
    for _ in range(5):
        assert limiter.check_delete_orders(guest_session_hash=guest, client_ip="10.0.0.2").allowed is True


def test_different_guest_sessions_on_different_ips_are_isolated() -> None:
    clock = FakeClock(initial=1000.0)
    limiter = OrderRateLimiter(post_limit=10, delete_limit=5, clock=clock)
    guest_a = "1" * 64
    guest_b = "2" * 64

    for _ in range(10):
        limiter.check_post_order(guest_session_hash=guest_a, client_ip="192.0.2.10")

    with pytest.raises(RateLimitExceededError):
        limiter.check_post_order(guest_session_hash=guest_a, client_ip="192.0.2.10")

    # Phiên khách B trên IP khác vẫn có đủ 10 lượt
    res_b = limiter.check_post_order(guest_session_hash=guest_b, client_ip="192.0.2.20")
    assert res_b.allowed is True
    assert res_b.remaining == 9


def test_dual_key_blocks_token_rotation_from_same_ip_and_guest_hopping_ips_atomically() -> None:
    clock = FakeClock(initial=1000.0)
    limiter = OrderRateLimiter(post_limit=10, delete_limit=5, clock=clock)

    # Kẻ xấu xoay 10 guest token khác nhau nhưng từ cùng 1 IP trực tiếp -> chạm trần IP
    for i in range(10):
        fake_guest = f"{i:064x}"
        limiter.check_post_order(guest_session_hash=fake_guest, client_ip="198.51.100.7")

    fresh_guest = "f" * 64
    with pytest.raises(RateLimitExceededError):
        limiter.check_post_order(guest_session_hash=fresh_guest, client_ip="198.51.100.7")

    # Nhờ kiểm tra nguyên tử (2 pha), `fresh_guest` KHÔNG bị trừ nhầm lượt khi bị chặn bởi IP
    res_fresh_on_other_ip = limiter.check_post_order(
        guest_session_hash=fresh_guest,
        client_ip="198.51.100.99",
    )
    assert res_fresh_on_other_ip.allowed is True
    assert res_fresh_on_other_ip.remaining == 9


def test_normalize_direct_client_ip_handles_empty_and_whitespace() -> None:
    assert normalize_direct_client_ip(" 127.0.0.1 ") == "127.0.0.1"
    assert normalize_direct_client_ip("") is None
    assert normalize_direct_client_ip("   ") is None
    assert normalize_direct_client_ip(None) is None


# ---------------------------------------------------------------------------
# 3. Thread Safety, Cleanup & Reset
# ---------------------------------------------------------------------------


def test_concurrent_access_enforces_exact_limit_without_race_condition() -> None:
    clock = FakeClock(initial=2000.0)
    limiter = OrderRateLimiter(post_limit=10, delete_limit=5, clock=clock)
    guest = "e" * 64

    def worker(_index: int) -> bool:
        try:
            limiter.check_post_order(guest_session_hash=guest, client_ip="10.1.1.1")
            return True
        except RateLimitExceededError:
            return False

    with ThreadPoolExecutor(max_workers=16) as pool:
        results = list(pool.map(worker, range(30)))

    assert sum(1 for ok in results if ok) == 10
    assert sum(1 for ok in results if not ok) == 20


def test_expired_buckets_are_cleaned_up_and_reset_clears_state() -> None:
    clock = FakeClock(initial=3000.0)
    limiter = OrderRateLimiter(post_limit=10, delete_limit=5, window_seconds=60.0, clock=clock)

    for i in range(25):
        limiter.check_post_order(guest_session_hash=f"{i:064x}", client_ip=f"10.0.0.{i}")

    assert limiter.tracked_bucket_count() == 50  # 25 guest + 25 ip

    # Sau khi hết cửa sổ 60 giây, dọn tự động khi có request mới hoặc gọi cleanup_expired
    clock.advance(61.0)
    removed = limiter.cleanup_expired()
    assert removed == 50
    assert limiter.tracked_bucket_count() == 0

    limiter.check_delete_orders(guest_session_hash="a" * 64)
    assert limiter.tracked_bucket_count() == 1
    limiter.reset()
    assert limiter.tracked_bucket_count() == 0


# ---------------------------------------------------------------------------
# 4. Request Body Size Limit (16,384 vs 16,385 bytes)
# ---------------------------------------------------------------------------


def test_request_body_size_allows_exact_16384_bytes_and_rejects_16385_bytes() -> None:
    assert DEFAULT_MAX_ORDER_REQUEST_BYTES == 16384
    exact_payload = b"a" * 16384
    oversized_payload = b"a" * 16385

    # 1. Đúng 16.384 byte (chia nhiều chunk, có hoặc không có Content-Length) -> PASS
    chunks_ok = [exact_payload[:4096], exact_payload[4096:12288], exact_payload[12288:]]
    assert read_chunks_with_limit(chunks_ok, content_length="16384") == exact_payload
    assert read_chunks_with_limit(chunks_ok, content_length=None) == exact_payload

    # 2. 16.385 byte khai báo Content-Length thật -> chặn sớm ngay từ header
    with pytest.raises(RequestBodyTooLargeError) as exc_header:
        validate_content_length_header("16385", max_bytes=16384)
    assert exc_header.value.max_bytes == 16384

    # 3. 16.385 byte KHÔNG có Content-Length hoặc Content-Length giả mạo nhỏ hơn thực tế ("100")
    #    phải dừng đọc ngay khi vượt 16.384 byte, không đọc tiếp các chunk phía sau!
    chunks_read = 0

    def malicious_stream():
        nonlocal chunks_read
        for chunk in (b"x" * 10000, b"y" * 6385, b"z" * 1000000):
            chunks_read += 1
            yield chunk

    with pytest.raises(RequestBodyTooLargeError):
        read_chunks_with_limit(malicious_stream(), max_bytes=16384, content_length="100")

    # Đã dừng ở chunk thứ 2 (16.385 byte), KHÔNG chạm vào chunk 1 MB thứ 3
    assert chunks_read == 2

    # 4. Kiểm tra hàm async tương đương (dùng cho FastAPI Request.stream() ở 4D.2)
    async def run_async_checks() -> None:
        async def ok_stream() -> AsyncIterator[bytes]:
            yield exact_payload[:8192]
            yield exact_payload[8192:]

        async def bad_stream() -> AsyncIterator[bytes]:
            yield oversized_payload[:8192]
            yield oversized_payload[8192:]

        received = await read_async_stream_with_limit(ok_stream(), max_bytes=16384)
        assert len(received) == 16384

        with pytest.raises(RequestBodyTooLargeError):
            await read_async_stream_with_limit(bad_stream(), max_bytes=16384, content_length="128")

    asyncio.run(run_async_checks())
