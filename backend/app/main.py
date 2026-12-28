"""Điểm khởi tạo ứng dụng FastAPI cho TIỆM NGÀY XƯA (Mini Full-stack MVP).

Nguyên tắc:
- Không gọi `Base.metadata.create_all()` khi khởi chạy (lược đồ luôn quản lý bằng Alembic).
- Không tự Seed hoặc thay đổi dữ liệu khi khởi chạy.
- Chỉ bật CORS cho các nguồn gốc Frontend đã cấu hình trong `Settings.cors_origin_list`
  và chỉ expose các header cần thiết (`Idempotent-Replayed`, `Retry-After`).
- Làm sạch lỗi `RequestValidationError` để không phản chiếu giá trị đầu vào nhạy cảm.
- Giải phóng sạch SQLAlchemy Engine khi ứng dụng tắt (lifespan shutdown).
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.core.rate_limit import OrderRateLimiter
from app.core.security import sanitize_validation_errors
from app.db.session import get_engine
from app.routers import health, orders, products

APP_TITLE = "TIỆM NGÀY XƯA — Tiem Ngay Xua Coffee API"
APP_VERSION = "0.1.0"
APP_DESCRIPTION = (
    "REST API Backend (Mini Full-stack MVP) cho dự án học tập & portfolio "
    "TIỆM NGÀY XƯA — cà phê hạt và rang xay mộc Việt Nam."
)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Quản lý vòng đời ứng dụng: chỉ đóng sạch kết nối DB khi tắt server."""
    yield
    if get_engine.cache_info().currsize > 0:
        get_engine().dispose()


def create_app(settings: Settings | None = None) -> FastAPI:
    """Tạo và cấu hình instance FastAPI theo thiết kế đã duyệt."""
    active_settings = settings or get_settings()

    application = FastAPI(
        title=APP_TITLE,
        version=APP_VERSION,
        description=APP_DESCRIPTION,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # Bộ giới hạn tần suất chỉ áp dụng cho Order Router (POST/DELETE), KHÔNG gắn vào Product/Health
    application.state.order_rate_limiter = OrderRateLimiter.from_settings(active_settings)

    @application.exception_handler(RequestValidationError)
    async def safe_validation_exception_handler(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content={"detail": sanitize_validation_errors(exc.errors())},
        )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-Guest-Token", "Idempotency-Key"],
        expose_headers=["Idempotent-Replayed", "Retry-After"],
    )

    application.include_router(health.router, prefix=active_settings.api_v1_prefix)
    application.include_router(products.router, prefix=active_settings.api_v1_prefix)
    application.include_router(orders.router, prefix=active_settings.api_v1_prefix)

    return application


app = create_app()
