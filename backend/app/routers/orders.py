"""Router REST API cho Đơn hàng COD mô phỏng (`/api/v1/orders*`) — Giai đoạn 4D.2.

Cung cấp đúng 4 endpoint theo hợp đồng đã phê duyệt ở Giai đoạn 4A & 4D.0:
1. `POST /api/v1/orders` — Tạo đơn hàng COD mô phỏng (201 Created / 200 OK replay).
2. `GET /api/v1/orders` — Xem danh sách lịch sử đơn hàng của phiên khách.
3. `GET /api/v1/orders/{order_code}` — Xem chi tiết 1 đơn hàng của phiên khách (404 nếu lạ/khách khác).
4. `DELETE /api/v1/orders` — Xóa lịch sử đơn hàng của phiên khách (không hoàn tồn kho).

Nguyên tắc bảo mật & kiểm soát lạm dụng:
- Mọi endpoint đều yêu cầu header `X-Guest-Token` hợp lệ (256-bit hex hoặc base64url 32 byte);
  thiếu hoặc sai định dạng trả HTTP 401.
- Rate Limit áp dụng riêng cho `POST` (10 req/phút) và `DELETE` (5 req/phút) theo đồng thời
  `guest_session_hash` và peer IP trực tiếp (`request.client.host`, KHÔNG tin `X-Forwarded-For`);
  vượt ngưỡng trả HTTP 429 kèm header `Retry-After`.
- `POST /api/v1/orders` đọc luồng `request.stream()` với giới hạn thực nhận `16.384` byte
  TRƯỚC KHI parse JSON (HTTP 413 nếu vượt ngưỡng), đồng thời bảo toàn đầy đủ Request Schema
  `OrderCreateIn` trên OpenAPI/Swagger UI.
- Không phản chiếu raw token, bí mật, PII hay tên trường tùy ý trong thông báo lỗi validation.
"""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Path, Query, Request, Response, status
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.rate_limit import (
    OrderRateLimiter,
    RateLimitExceededError,
    RequestBodyTooLargeError,
    normalize_direct_client_ip,
    order_rate_limiter as default_order_rate_limiter,
    read_async_stream_with_limit,
)
from app.core.security import (
    InvalidGuestTokenError,
    InvalidIdempotencyKeyError,
    hash_guest_token,
    sanitize_validation_errors,
    validate_idempotency_key,
)
from app.db.session import get_db
from app.schemas.order import (
    OrderCreateIn,
    OrderCreatedOut,
    OrderDeleteOut,
    OrderListOut,
    OrderOut,
    OrderStatus,
)
from app.services import order_service
from app.services.order_service import (
    IdempotencyConflictError,
    InsufficientStockError,
    InvalidGrindOptionError,
    OrderHistorySort,
    OrderPersistenceError,
    ProductUnavailableError,
)

router = APIRouter(tags=["Orders"])

def _build_self_contained_order_create_schema() -> dict[str, Any]:
    """Tạo JSON Schema tự chứa từ `OrderCreateIn` (inline `$defs` để Swagger UI không bị lỗi `$ref`)."""
    schema = OrderCreateIn.model_json_schema()
    defs = schema.pop("$defs", None)
    if isinstance(defs, dict):
        item_schema = defs.get("OrderCreateItemIn")
        items_prop = schema.get("properties", {}).get("items")
        if isinstance(item_schema, dict) and isinstance(items_prop, dict):
            items_prop["items"] = item_schema
    return schema


_ORDER_CREATE_OPENAPI_SCHEMA: dict[str, Any] = _build_self_contained_order_create_schema()

_ORDER_CREATE_OPENAPI_EXTRA: dict[str, Any] = {
    "requestBody": {
        "required": True,
        "description": (
            "Danh sách sản phẩm và phương thức thanh toán COD mô phỏng "
            "(Zero PII, không gửi giá bán, giới hạn body tối đa 16.384 byte)."
        ),
        "content": {
            "application/json": {
                "schema": _ORDER_CREATE_OPENAPI_SCHEMA,
                "example": {
                    "items": [
                        {
                            "variantId": 1011,
                            "grindCode": "phin",
                            "quantity": 2,
                        }
                    ],
                    "paymentMethod": "cod_simulated",
                },
            }
        },
    }
}


def get_order_rate_limiter(request: Request) -> OrderRateLimiter:
    """Lấy instance `OrderRateLimiter` gắn trên `app.state` (hoặc mặc định cho test cô lập)."""
    limiter = getattr(request.app.state, "order_rate_limiter", None)
    if isinstance(limiter, OrderRateLimiter):
        return limiter
    return default_order_rate_limiter


def require_guest_session_hash(
    x_guest_token: str | None = Header(
        default=None,
        alias="X-Guest-Token",
        description="Mã phiên khách 256-bit (64 ký tự hex hoặc base64url 32 byte).",
    ),
) -> str:
    """Xác thực bắt buộc `X-Guest-Token` và trả về SHA-256 `guest_session_hash`."""
    try:
        return hash_guest_token(x_guest_token or "")
    except InvalidGuestTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc


def _extract_peer_ip(request: Request) -> str | None:
    """Chỉ lấy IP từ kết nối trực tiếp (`request.client.host`), KHÔNG đọc `X-Forwarded-For`."""
    client = request.client
    if client is None:
        return None
    return normalize_direct_client_ip(client.host)


@router.post(
    "/orders",
    response_model=OrderCreatedOut,
    status_code=status.HTTP_201_CREATED,
    summary="Tạo đơn hàng COD mô phỏng (có Idempotency & trừ tồn kho nguyên tử)",
    openapi_extra=_ORDER_CREATE_OPENAPI_EXTRA,
    responses={
        status.HTTP_201_CREATED: {
            "model": OrderCreatedOut,
            "description": "Tạo mới đơn hàng COD mô phỏng thành công (`replayed: false`).",
        },
        status.HTTP_200_OK: {
            "model": OrderCreatedOut,
            "description": (
                "Replay đơn hàng đã tạo trước đó cùng `(X-Guest-Token, Idempotency-Key)` "
                "và cùng nội dung (`replayed: true`, header `Idempotent-Replayed: true`)."
            ),
        },
        status.HTTP_401_UNAUTHORIZED: {
            "description": "Thiếu hoặc sai định dạng header `X-Guest-Token`.",
        },
        status.HTTP_409_CONFLICT: {
            "description": "Hết hàng / không đủ tồn kho, sản phẩm ngừng bán, hoặc xung đột `Idempotency-Key`.",
        },
        status.HTTP_413_CONTENT_TOO_LARGE: {
            "description": "Kích thước Request Body vượt quá giới hạn 16.384 byte.",
        },
        status.HTTP_422_UNPROCESSABLE_CONTENT: {
            "description": "Thiếu/sai `Idempotency-Key`, JSON không hợp lệ, sai schema hoặc độ xay không hợp lệ.",
        },
        status.HTTP_429_TOO_MANY_REQUESTS: {
            "description": "Vượt giới hạn tần suất `POST /api/v1/orders` (10 yêu cầu/phút), kèm `Retry-After`.",
        },
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "description": "Lỗi tạm thời khi lưu đơn hàng (VD cạn lượt retry sinh mã đơn duy nhất hoặc lỗi toàn vẹn hệ thống).",
        },
    },
)
async def create_order_endpoint(
    request: Request,
    response: Response,
    guest_session_hash: str = Depends(require_guest_session_hash),
    idempotency_key_header: str | None = Header(
        default=None,
        alias="Idempotency-Key",
        description="Khóa chống trùng lặp yêu cầu dài 16–128 ký tự (khuyến nghị UUIDv4).",
    ),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    limiter: OrderRateLimiter = Depends(get_order_rate_limiter),
) -> OrderCreatedOut | JSONResponse:
    """Tạo đơn hàng COD mô phỏng sau khi kiểm tra Guest Token, Rate Limit, Body Size và Pydantic."""
    # 1. Áp dụng Rate Limit cho POST (10 req/phút theo guest_session_hash + peer IP)
    try:
        limiter.check_post_order(
            guest_session_hash=guest_session_hash,
            client_ip=_extract_peer_ip(request),
        )
    except RateLimitExceededError as exc:
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={"detail": exc.detail},
            headers={"Retry-After": str(exc.retry_after_seconds)},
        )

    # 2. Đọc Request Body theo luồng với trần byte thực nhận TRƯỚC KHI parse JSON (HTTP 413)
    try:
        raw_body = await read_async_stream_with_limit(
            request.stream(),
            max_bytes=settings.max_order_request_bytes,
            content_length=request.headers.get("content-length"),
        )
    except RequestBodyTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=exc.detail,
        ) from exc

    # 3. Xác thực header Idempotency-Key (16–128 ký tự hợp lệ -> 422 nếu sai)
    try:
        idempotency_key = validate_idempotency_key(idempotency_key_header)
    except InvalidIdempotencyKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc

    # 4. Parse UTF-8 + JSON an toàn (không phản chiếu nội dung body thô)
    if not raw_body.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Nội dung yêu cầu (Request Body) không được để trống.",
        )

    try:
        parsed_body = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Dữ liệu JSON không hợp lệ hoặc sai bảng mã UTF-8.",
        ) from exc

    if not isinstance(parsed_body, dict):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Nội dung yêu cầu phải là một đối tượng JSON hợp lệ.",
        )

    # 5. Xác thực Pydantic v2 (`extra="forbid"`, `StrictInt`) và làm sạch lỗi chống rò rỉ dữ liệu
    try:
        order_in = OrderCreateIn.model_validate(parsed_body)
    except ValidationError as exc:
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content={"detail": sanitize_validation_errors(exc.errors())},
        )

    # 6. Thực thi Order Service (Transaction nguyên tử + SELECT FOR UPDATE + Idempotency 3 lớp)
    try:
        created = order_service.create_order(
            db,
            payload=order_in,
            guest_session_hash=guest_session_hash,
            idempotency_key=idempotency_key,
        )
    except (IdempotencyConflictError, InsufficientStockError, ProductUnavailableError) as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=exc.detail,
        ) from exc
    except InvalidGrindOptionError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=exc.detail,
        ) from exc
    except OrderPersistenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=exc.detail,
        ) from exc

    if created.replayed:
        response.status_code = status.HTTP_200_OK
        response.headers["Idempotent-Replayed"] = "true"
    else:
        response.status_code = status.HTTP_201_CREATED

    return created


@router.get(
    "/orders",
    response_model=OrderListOut,
    summary="Lấy danh sách đơn hàng mô phỏng của phiên khách hiện tại",
    responses={
        status.HTTP_200_OK: {
            "model": OrderListOut,
            "description": "Danh sách đơn hàng thuộc đúng phiên khách hiện tại.",
        },
        status.HTTP_401_UNAUTHORIZED: {
            "description": "Thiếu hoặc sai định dạng header `X-Guest-Token`.",
        },
        status.HTTP_422_UNPROCESSABLE_CONTENT: {
            "description": "Tham số truy vấn `q`, `status` hoặc `sort` không hợp lệ.",
        },
    },
)
def list_orders_endpoint(
    q: str | None = Query(
        default=None,
        max_length=64,
        description="Tìm theo mã đơn hàng (không phân biệt chữ hoa/thường).",
    ),
    order_status: OrderStatus | None = Query(
        default=None,
        alias="status",
        description="Lọc theo trạng thái đơn hàng mô phỏng (`cho_xac_nhan_demo`).",
    ),
    sort: OrderHistorySort = Query(
        default="newest",
        description="Sắp xếp thời gian tạo (`newest` hoặc `oldest`).",
    ),
    guest_session_hash: str = Depends(require_guest_session_hash),
    db: Session = Depends(get_db),
) -> OrderListOut:
    """Trả về danh sách đơn hàng của đúng `guest_session_hash` hiện tại."""
    return order_service.list_orders(
        db,
        guest_session_hash=guest_session_hash,
        q=q,
        status=order_status,
        sort=sort,
    )


@router.get(
    "/orders/{order_code}",
    response_model=OrderOut,
    summary="Lấy chi tiết đơn hàng mô phỏng theo mã đơn",
    responses={
        status.HTTP_200_OK: {
            "model": OrderOut,
            "description": "Chi tiết đơn hàng thuộc đúng phiên khách hiện tại.",
        },
        status.HTTP_401_UNAUTHORIZED: {
            "description": "Thiếu hoặc sai định dạng header `X-Guest-Token`.",
        },
        status.HTTP_404_NOT_FOUND: {
            "description": "Không tìm thấy đơn hàng hoặc đơn thuộc phiên khách khác.",
        },
    },
)
def get_order_detail_endpoint(
    order_code: str = Path(
        ...,
        min_length=1,
        max_length=64,
        description="Mã đơn hàng mô phỏng (`TNX-DEMO-YYYYMMDD-XXXXXXXX`).",
    ),
    guest_session_hash: str = Depends(require_guest_session_hash),
    db: Session = Depends(get_db),
) -> OrderOut:
    """Trả về chi tiết đơn hàng nếu khớp đúng phiên khách; trả 404 đồng nhất để chống dò mã đơn."""
    order = order_service.get_order_by_code(
        db,
        guest_session_hash=guest_session_hash,
        order_code=order_code,
    )
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy đơn hàng mô phỏng bạn yêu cầu.",
        )
    return order


@router.delete(
    "/orders",
    response_model=OrderDeleteOut,
    summary="Xóa toàn bộ lịch sử đơn hàng mô phỏng của phiên khách hiện tại",
    responses={
        status.HTTP_200_OK: {
            "model": OrderDeleteOut,
            "description": "Số lượng đơn hàng thuộc phiên khách hiện tại đã được xóa (không hoàn tồn kho).",
        },
        status.HTTP_401_UNAUTHORIZED: {
            "description": "Thiếu hoặc sai định dạng header `X-Guest-Token`.",
        },
        status.HTTP_429_TOO_MANY_REQUESTS: {
            "description": "Vượt giới hạn tần suất `DELETE /api/v1/orders` (5 yêu cầu/phút), kèm `Retry-After`.",
        },
    },
)
def delete_guest_orders_endpoint(
    request: Request,
    guest_session_hash: str = Depends(require_guest_session_hash),
    db: Session = Depends(get_db),
    limiter: OrderRateLimiter = Depends(get_order_rate_limiter),
) -> OrderDeleteOut | JSONResponse:
    """Xóa lịch sử đơn hàng của phiên khách hiện tại (không ảnh hưởng khách khác, không hoàn tồn kho)."""
    try:
        limiter.check_delete_orders(
            guest_session_hash=guest_session_hash,
            client_ip=_extract_peer_ip(request),
        )
    except RateLimitExceededError as exc:
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={"detail": exc.detail},
            headers={"Retry-After": str(exc.retry_after_seconds)},
        )

    return order_service.delete_guest_orders(
        db,
        guest_session_hash=guest_session_hash,
    )
