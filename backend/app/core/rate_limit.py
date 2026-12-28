"""Bộ giới hạn tần suất (Sliding-window In-memory) và giới hạn kích thước Request Body.

Thiết kế theo phạm vi Mini Full-stack MVP (Giai đoạn 4D.1):
- Chỉ sử dụng Python Standard Library (`threading`, `time.monotonic`, `collections.deque`).
- Thread-safe, tách biệt cửa sổ `POST /api/v1/orders` (10 req/phút) và `DELETE /api/v1/orders` (5 req/phút).
- Áp dụng đồng thời theo phiên khách (`guest_session_hash`) và địa chỉ IP kết nối trực tiếp
  (`request.client.host`), TUYỆT ĐỐI không tự tin tưởng header `X-Forwarded-For` do client gửi.
- Không gắn toàn cục lên Product API hay Health API; chỉ dùng cho nhóm Order API ở Giai đoạn 4D.2.

Giới hạn kiến trúc MVP (ghi nhận trung thực):
- Bộ giới hạn lưu trạng thái trong bộ nhớ của tiến trình hiện tại (in-memory), nên KHÔNG chia sẻ
  trạng thái giữa nhiều worker process và sẽ tự đặt lại khi khởi động lại server.
  Điều này phù hợp với bản học tập & portfolio single-process hiện tại, chưa phải cơ chế phân tán.
"""

from __future__ import annotations

from collections import deque
from collections.abc import AsyncIterable, Callable, Iterable, Sequence
from dataclasses import dataclass
import math
import threading
import time

from app.core.config import Settings

DEFAULT_WINDOW_SECONDS = 60.0
DEFAULT_POST_ORDERS_LIMIT = 10
DEFAULT_DELETE_ORDERS_LIMIT = 5
DEFAULT_MAX_ORDER_REQUEST_BYTES = 16384

SCOPE_ORDERS_POST = "orders:post"
SCOPE_ORDERS_DELETE = "orders:delete"


class RateLimitExceededError(Exception):
    """Ngoại lệ khi vượt ngưỡng tần suất — Router 4D.2 ánh xạ sang HTTP 429 + `Retry-After`."""

    def __init__(
        self,
        *,
        scope: str,
        limit: int,
        window_seconds: int,
        retry_after_seconds: int,
    ) -> None:
        self.scope = scope
        self.limit = limit
        self.window_seconds = window_seconds
        self.retry_after_seconds = max(1, int(retry_after_seconds))
        self.detail = (
            f"Bạn đã gửi quá số lượt yêu cầu cho phép ({limit} lượt/{window_seconds} giây). "
            f"Vui lòng thử lại sau {self.retry_after_seconds} giây."
        )
        super().__init__(self.detail)


class RequestBodyTooLargeError(Exception):
    """Ngoại lệ khi kích thước Request Body vượt giới hạn — Router 4D.2 ánh xạ sang HTTP 413."""

    def __init__(self, *, max_bytes: int) -> None:
        self.max_bytes = max_bytes
        self.detail = (
            f"Kích thước dữ liệu yêu cầu vượt quá giới hạn cho phép ({max_bytes} byte)."
        )
        super().__init__(self.detail)


@dataclass(frozen=True, slots=True)
class RateLimitResult:
    """Kết quả kiểm tra giới hạn tần suất khi yêu cầu được phép đi tiếp."""

    allowed: bool
    limit: int
    remaining: int
    retry_after_seconds: int


class SlidingWindowRateLimiter:
    """Sliding-window rate limiter in-memory thread-safe sử dụng monotonic clock."""

    def __init__(
        self,
        *,
        window_seconds: float = DEFAULT_WINDOW_SECONDS,
        clock: Callable[[], float] = time.monotonic,
        cleanup_interval_seconds: float = DEFAULT_WINDOW_SECONDS,
    ) -> None:
        if window_seconds <= 0:
            raise ValueError("window_seconds phải lớn hơn 0.")
        if cleanup_interval_seconds <= 0:
            raise ValueError("cleanup_interval_seconds phải lớn hơn 0.")

        self._window_seconds = float(window_seconds)
        self._clock = clock
        self._cleanup_interval_seconds = float(cleanup_interval_seconds)
        self._lock = threading.Lock()
        self._buckets: dict[tuple[str, str], deque[float]] = {}
        self._last_cleanup = self._clock()

    @property
    def window_seconds(self) -> float:
        return self._window_seconds

    def _prune_bucket_locked(self, bucket: deque[float], cutoff: float) -> None:
        """Loại bỏ các mốc thời gian đã rơi ra ngoài cửa sổ trượt."""
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

    def _cleanup_expired_locked(self, now: float) -> int:
        """Dọn toàn bộ các bucket đã hết hạn để tránh bộ nhớ phình theo thời gian."""
        cutoff = now - self._window_seconds
        removed_keys = 0
        for bucket_key in list(self._buckets.keys()):
            bucket = self._buckets[bucket_key]
            self._prune_bucket_locked(bucket, cutoff)
            if not bucket:
                del self._buckets[bucket_key]
                removed_keys += 1
        self._last_cleanup = now
        return removed_keys

    def check_and_record_many(
        self,
        *,
        scope: str,
        keys: Sequence[str],
        limit: int,
    ) -> RateLimitResult:
        """Kiểm tra nguyên tử đồng thời nhiều khóa (VD guest_hash + client_ip).

        Nếu bất kỳ khóa nào vượt ngưỡng, KHÔNG ghi nhận lượt cho bất kỳ khóa nào còn lại
        và ném `RateLimitExceededError` kèm `retry_after_seconds`.
        """
        if limit < 1:
            raise ValueError("limit phải lớn hơn hoặc bằng 1.")

        unique_keys = tuple(dict.fromkeys(k for k in keys if k))
        if not unique_keys:
            raise ValueError("Cần ít nhất một khóa định danh để áp dụng giới hạn tần suất.")

        with self._lock:
            now = self._clock()
            if now - self._last_cleanup >= self._cleanup_interval_seconds:
                self._cleanup_expired_locked(now)

            cutoff = now - self._window_seconds
            max_retry_after = 0
            min_remaining = limit

            # Pha 1: Kiểm tra tất cả khóa trước khi ghi nhận (tránh cộng nhầm khi 1 khóa bị chặn)
            for key in unique_keys:
                bucket_key = (scope, key)
                bucket = self._buckets.get(bucket_key)
                if bucket is not None:
                    self._prune_bucket_locked(bucket, cutoff)
                    if not bucket:
                        del self._buckets[bucket_key]
                        bucket = None

                current_count = len(bucket) if bucket is not None else 0
                if current_count >= limit:
                    assert bucket is not None
                    wait_seconds = (bucket[0] + self._window_seconds) - now
                    retry_after = max(1, math.ceil(wait_seconds))
                    if retry_after > max_retry_after:
                        max_retry_after = retry_after

            if max_retry_after > 0:
                raise RateLimitExceededError(
                    scope=scope,
                    limit=limit,
                    window_seconds=int(round(self._window_seconds)),
                    retry_after_seconds=max_retry_after,
                )

            # Pha 2: Mọi khóa đều hợp lệ -> ghi nhận mốc thời gian hiện tại
            for key in unique_keys:
                bucket_key = (scope, key)
                bucket = self._buckets.get(bucket_key)
                if bucket is None:
                    bucket = deque()
                    self._buckets[bucket_key] = bucket
                bucket.append(now)
                remaining_for_key = max(0, limit - len(bucket))
                if remaining_for_key < min_remaining:
                    min_remaining = remaining_for_key

            return RateLimitResult(
                allowed=True,
                limit=limit,
                remaining=min_remaining,
                retry_after_seconds=0,
            )

    def check_and_record(self, *, scope: str, key: str, limit: int) -> RateLimitResult:
        """Kiểm tra và ghi nhận một lượt truy cập cho một cặp `(scope, key)`."""
        return self.check_and_record_many(scope=scope, keys=(key,), limit=limit)

    def cleanup_expired(self) -> int:
        """Chủ động dọn các bucket hết hạn và trả về số khóa đã xóa."""
        with self._lock:
            return self._cleanup_expired_locked(self._clock())

    def tracked_bucket_count(self) -> int:
        """Trả về số lượng bucket đang giữ trong bộ nhớ (phục vụ kiểm thử dọn bộ nhớ)."""
        with self._lock:
            return len(self._buckets)

    def reset(self) -> None:
        """Đặt lại toàn bộ trạng thái bộ đếm (phục vụ cô lập kiểm thử pytest)."""
        with self._lock:
            self._buckets.clear()
            self._last_cleanup = self._clock()


def normalize_direct_client_ip(client_host: str | None) -> str | None:
    """Chuẩn hóa địa chỉ IP từ kết nối trực tiếp (`request.client.host`).

    KHÔNG đọc và KHÔNG tin tưởng header `X-Forwarded-For` / `X-Real-IP` do client gửi.
    """
    if not isinstance(client_host, str):
        return None
    cleaned = client_host.strip()
    return cleaned if cleaned else None


class OrderRateLimiter:
    """Bộ giới hạn tần suất dành riêng cho nhóm Order REST API (POST và DELETE)."""

    def __init__(
        self,
        *,
        post_limit: int = DEFAULT_POST_ORDERS_LIMIT,
        delete_limit: int = DEFAULT_DELETE_ORDERS_LIMIT,
        window_seconds: float = DEFAULT_WINDOW_SECONDS,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.post_limit = post_limit
        self.delete_limit = delete_limit
        self._limiter = SlidingWindowRateLimiter(
            window_seconds=window_seconds,
            clock=clock,
        )

    @classmethod
    def from_settings(
        cls,
        settings: Settings,
        *,
        clock: Callable[[], float] = time.monotonic,
    ) -> "OrderRateLimiter":
        """Khởi tạo bộ giới hạn từ cấu hình `Settings` hiện có."""
        return cls(
            post_limit=settings.rate_limit_orders_post_per_min,
            delete_limit=settings.rate_limit_orders_delete_per_min,
            window_seconds=DEFAULT_WINDOW_SECONDS,
            clock=clock,
        )

    def _build_keys(self, guest_session_hash: str, client_ip: str | None) -> tuple[str, ...]:
        if not isinstance(guest_session_hash, str) or not guest_session_hash.strip():
            raise ValueError("guest_session_hash là bắt buộc khi áp dụng rate limit đơn hàng.")

        keys = [f"guest:{guest_session_hash}"]
        normalized_ip = normalize_direct_client_ip(client_ip)
        if normalized_ip is not None:
            keys.append(f"ip:{normalized_ip}")
        return tuple(keys)

    def check_post_order(
        self,
        *,
        guest_session_hash: str,
        client_ip: str | None = None,
    ) -> RateLimitResult:
        """Áp dụng giới hạn `POST /api/v1/orders` (mặc định 10 yêu cầu/60 giây)."""
        return self._limiter.check_and_record_many(
            scope=SCOPE_ORDERS_POST,
            keys=self._build_keys(guest_session_hash, client_ip),
            limit=self.post_limit,
        )

    def check_delete_orders(
        self,
        *,
        guest_session_hash: str,
        client_ip: str | None = None,
    ) -> RateLimitResult:
        """Áp dụng giới hạn `DELETE /api/v1/orders` (mặc định 5 yêu cầu/60 giây)."""
        return self._limiter.check_and_record_many(
            scope=SCOPE_ORDERS_DELETE,
            keys=self._build_keys(guest_session_hash, client_ip),
            limit=self.delete_limit,
        )

    def cleanup_expired(self) -> int:
        return self._limiter.cleanup_expired()

    def tracked_bucket_count(self) -> int:
        return self._limiter.tracked_bucket_count()

    def reset(self) -> None:
        self._limiter.reset()


def validate_content_length_header(
    content_length: str | None,
    *,
    max_bytes: int = DEFAULT_MAX_ORDER_REQUEST_BYTES,
) -> int | None:
    """Kiểm tra sớm header `Content-Length` nếu hợp lệ; luôn vẫn phải đếm byte thực nhận."""
    if max_bytes < 1:
        raise ValueError("max_bytes phải lớn hơn hoặc bằng 1.")

    if content_length is None:
        return None

    stripped = content_length.strip()
    if not stripped:
        return None

    try:
        declared_length = int(stripped)
    except ValueError:
        return None

    if declared_length < 0:
        return None

    if declared_length > max_bytes:
        raise RequestBodyTooLargeError(max_bytes=max_bytes)

    return declared_length


def read_chunks_with_limit(
    chunks: Iterable[bytes],
    *,
    max_bytes: int = DEFAULT_MAX_ORDER_REQUEST_BYTES,
    content_length: str | None = None,
) -> bytes:
    """Đọc luồng byte đồng bộ với giới hạn kích thước thực nhận (mặc định 16.384 byte).

    Dừng đọc ngay lập tức khi tổng số byte thực nhận vượt `max_bytes`, không phụ thuộc
    vào việc client có gửi hay giả mạo header `Content-Length` hay không.
    """
    validate_content_length_header(content_length, max_bytes=max_bytes)

    buffer = bytearray()
    total_received = 0
    for chunk in chunks:
        if not chunk:
            continue
        total_received += len(chunk)
        if total_received > max_bytes:
            raise RequestBodyTooLargeError(max_bytes=max_bytes)
        buffer.extend(chunk)

    return bytes(buffer)


async def read_async_stream_with_limit(
    stream: AsyncIterable[bytes],
    *,
    max_bytes: int = DEFAULT_MAX_ORDER_REQUEST_BYTES,
    content_length: str | None = None,
) -> bytes:
    """Đọc `request.stream()` bất đồng bộ của FastAPI/Starlette với giới hạn kích thước thực nhận.

    Router ở Giai đoạn 4D.2 bắt `RequestBodyTooLargeError` để trả HTTP 413.
    """
    validate_content_length_header(content_length, max_bytes=max_bytes)

    buffer = bytearray()
    total_received = 0
    async for chunk in stream:
        if not chunk:
            continue
        total_received += len(chunk)
        if total_received > max_bytes:
            raise RequestBodyTooLargeError(max_bytes=max_bytes)
        buffer.extend(chunk)

    return bytes(buffer)


# Instance mặc định chỉ dành cho Order Router ở GĐ 4D.2 (KHÔNG gắn vào Product/Health API).
order_rate_limiter = OrderRateLimiter()
