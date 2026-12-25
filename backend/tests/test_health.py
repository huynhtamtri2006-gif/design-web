"""Kiểm thử tự động FastAPI Application, Swagger/ReDoc, CORS và `/api/v1/health`.

Nguyên tắc an toàn:
- Bài test HTTP 200 sử dụng dependency override trỏ tới database kiểm thử `tiem_ngay_xua_test`.
- Bài test HTTP 503 mô phỏng lỗi mất kết nối bằng mock session (KHÔNG làm gián đoạn PostgreSQL thật).
- Không chạm vào hay thay đổi dữ liệu trong Development database `tiem_ngay_xua`.
"""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
import sys

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.db.session import create_db_engine, get_db
from app.main import APP_TITLE, create_app

SENSITIVE_KEYWORDS = (
    "password",
    "secret",
    "tnx_app",
    "postgresql",
    "5432",
    "traceback",
    "127.0.0.1",
)


@pytest.fixture(scope="module")
def test_session_factory():
    """Tạo sessionmaker trỏ đích danh tới `tiem_ngay_xua_test` cho bài kiểm thử API."""
    url = get_settings().get_test_database_url()
    engine = create_db_engine(url)
    with engine.connect() as conn:
        actual_db = str(conn.execute(text("SELECT current_database();")).scalar_one())
        assert actual_db == "tiem_ngay_xua_test", (
            f"Từ chối chạy test health trên '{actual_db}' (bắt buộc 'tiem_ngay_xua_test')."
        )
    factory = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)
    try:
        yield factory
    finally:
        engine.dispose()


def test_health_returns_200_with_test_database(test_session_factory) -> None:
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        db = test_session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}

    raw_lower = response.text.lower()
    for word in SENSITIVE_KEYWORDS:
        assert word not in raw_lower


def test_health_returns_503_when_database_unavailable_without_leaking_secrets() -> None:
    app = create_app()

    class _BrokenSession:
        def execute(self, *_args, **_kwargs):
            raise OperationalError(
                statement="SELECT 1;",
                params={},
                orig=Exception(
                    "FATAL: postgresql+psycopg://tnx_app:TOP_SECRET_PASSWORD@127.0.0.1:5432/tiem_ngay_xua"
                ),
            )

    def override_broken_db():
        yield _BrokenSession()

    app.dependency_overrides[get_db] = override_broken_db

    with TestClient(app) as client:
        response = client.get("/api/v1/health")

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "unavailable"}

    raw_lower = response.text.lower()
    for word in SENSITIVE_KEYWORDS:
        assert word not in raw_lower


def test_swagger_redoc_and_openapi_endpoints_work() -> None:
    app = create_app()

    with TestClient(app) as client:
        docs_res = client.get("/docs")
        redoc_res = client.get("/redoc")
        openapi_res = client.get("/openapi.json")

    assert docs_res.status_code == 200
    assert "swagger" in docs_res.text.lower()

    assert redoc_res.status_code == 200
    assert "redoc" in redoc_res.text.lower()

    assert openapi_res.status_code == 200
    schema = openapi_res.json()
    assert schema["info"]["title"] == APP_TITLE
    assert "/api/v1/health" in schema["paths"]


def test_cors_allows_configured_frontend_origin_and_blocks_unknown_origin() -> None:
    app = create_app()

    with TestClient(app) as client:
        allowed_res = client.options(
            "/api/v1/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        blocked_res = client.options(
            "/api/v1/health",
            headers={
                "Origin": "https://untrusted.example.com",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert allowed_res.status_code == 200
    assert allowed_res.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert "access-control-allow-origin" not in blocked_res.headers
