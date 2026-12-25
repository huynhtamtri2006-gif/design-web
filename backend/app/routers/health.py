"""Router kiểm tra sức khỏe hệ thống và kết nối PostgreSQL (`/api/v1/health`)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.common import HealthResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Kiểm tra trạng thái Backend và kết nối PostgreSQL",
    responses={
        status.HTTP_200_OK: {
            "model": HealthResponse,
            "description": "Backend và PostgreSQL đang hoạt động bình thường.",
        },
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": HealthResponse,
            "description": "Không thể kết nối tới PostgreSQL (không tiết lộ thông tin nhạy cảm).",
        },
    },
)
def health_check(db: Session = Depends(get_db)) -> HealthResponse | JSONResponse:
    """Thực thi truy vấn chỉ đọc `SELECT 1` để xác minh kết nối PostgreSQL."""
    try:
        ping = db.execute(text("SELECT 1;")).scalar_one()
        if ping != 1:
            raise SQLAlchemyError("Unexpected health query result.")
    except (SQLAlchemyError, RuntimeError, OSError):
        # Tuyệt đối không trả exception message, DATABASE_URL, mật khẩu hay stack trace
        payload = HealthResponse(status="error", database="unavailable")
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(),
        )

    return HealthResponse(status="ok", database="connected")
