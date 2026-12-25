"""Cấu hình ứng dụng Backend TIỆM NGÀY XƯA qua pydantic-settings.

Nguyên tắc bảo mật:
- Không có mật khẩu mặc định trong mã nguồn.
- Dùng SecretStr để không vô tình in DATABASE_URL hoặc mật khẩu ra log/repr.
- Từ chối tài khoản quản trị `postgres` cho ứng dụng Backend.
- Không bao giờ fallback TEST_DATABASE_URL sang database chính `tiem_ngay_xua`.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL, make_url

BACKEND_ROOT = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = BACKEND_ROOT / ".env"

PLACEHOLDER_PASSWORD = "CHANGE_ME_LOCAL_PASSWORD"
FORBIDDEN_SUPERUSER = "postgres"


def _validate_non_admin_url(url: URL, *, label: str) -> URL:
    """Xác thực URL kết nối PostgreSQL không dùng placeholder và không dùng superuser."""
    if not url.drivername.startswith("postgresql"):
        raise ValueError(f"{label} phải sử dụng dialect PostgreSQL (khuyến nghị postgresql+psycopg).")

    if not url.username:
        raise ValueError(f"{label} thiếu tên tài khoản PostgreSQL (khuyến nghị tnx_app).")

    if url.username.lower() == FORBIDDEN_SUPERUSER:
        raise ValueError(
            f"{label} không được sử dụng tài khoản quản trị 'postgres'. "
            "Vui lòng dùng tài khoản ứng dụng 'tnx_app'."
        )

    if not url.password or url.password == PLACEHOLDER_PASSWORD:
        raise ValueError(
            f"{label} chưa có mật khẩu cục bộ hợp lệ. "
            "Vui lòng tự cập nhật mật khẩu của 'tnx_app' trong tệp backend/.env."
        )

    if not url.database:
        raise ValueError(f"{label} thiếu tên database đích.")

    return url


class Settings(BaseSettings):
    """Cấu hình môi trường đọc từ tệp backend/.env hoặc biến môi trường hệ thống."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE_PATH),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Thông tin ứng dụng
    app_name: str = Field(default="Tiem Ngay Xua Coffee API")
    app_env: str = Field(default="development")
    api_v1_prefix: str = Field(default="/api/v1")
    debug: bool = Field(default=False)

    # Cách 1: Chuỗi kết nối đầy đủ (URL-encode nếu mật khẩu chứa ký tự đặc biệt)
    database_url: SecretStr | None = Field(default=None)
    test_database_url: SecretStr | None = Field(default=None)

    # Cách 2: Khai báo theo thành phần để lắp ghép an toàn bằng SQLAlchemy URL.create
    # (không cần tự URL-encode nếu mật khẩu có @, #, :, /, %, ?, &)
    db_host: str = Field(default="127.0.0.1")
    db_port: int = Field(default=5432, ge=1, le=65535)
    db_user: str = Field(default="tnx_app")
    db_password: SecretStr | None = Field(default=None)
    db_name: str = Field(default="tiem_ngay_xua")
    test_db_name: str | None = Field(default=None)

    # CORS — danh sách nguồn gốc Frontend được phép (phân tách bằng dấu phẩy)
    cors_origins: str = Field(default="http://localhost:5173,http://127.0.0.1:5173")

    # Giới hạn bảo vệ bản Demo (theo thiết kế Giai đoạn 4A)
    order_max_lines: int = Field(default=20, ge=1, le=100)
    order_max_item_quantity: int = Field(default=20, ge=1, le=100)
    order_max_total_items: int = Field(default=50, ge=1, le=500)
    max_order_request_bytes: int = Field(default=16384, ge=1024)
    rate_limit_orders_post_per_min: int = Field(default=10, ge=1)
    rate_limit_orders_delete_per_min: int = Field(default=5, ge=1)

    @property
    def cors_origin_list(self) -> list[str]:
        """Trả về danh sách nguồn gốc CORS đã cắt khoảng trắng."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def get_database_url(self) -> URL:
        """Tạo đối tượng SQLAlchemy URL an toàn cho Development database."""
        if self.database_url is not None and self.database_url.get_secret_value().strip():
            raw = self.database_url.get_secret_value().strip()
            return _validate_non_admin_url(make_url(raw), label="DATABASE_URL")

        if self.db_password is not None and self.db_password.get_secret_value():
            url = URL.create(
                drivername="postgresql+psycopg",
                username=self.db_user,
                password=self.db_password.get_secret_value(),
                host=self.db_host,
                port=self.db_port,
                database=self.db_name,
            )
            return _validate_non_admin_url(url, label="DB_* (Development)")

        raise RuntimeError(
            "Thiếu cấu hình kết nối Development database. "
            "Vui lòng tạo tệp backend/.env từ backend/.env.example và cấu hình DATABASE_URL "
            "(hoặc DB_PASSWORD + DB_NAME)."
        )

    def get_test_database_url(self) -> URL:
        """Tạo đối tượng SQLAlchemy URL riêng biệt cho Testing database.

        Tuyệt đối KHÔNG fallback sang Development database khi thiếu TEST_DATABASE_URL.
        """
        dev_db_name: str | None = None
        try:
            dev_db_name = self.get_database_url().database
        except (RuntimeError, ValueError):
            dev_db_name = self.db_name

        test_url: URL | None = None

        if self.test_database_url is not None and self.test_database_url.get_secret_value().strip():
            raw = self.test_database_url.get_secret_value().strip()
            test_url = _validate_non_admin_url(make_url(raw), label="TEST_DATABASE_URL")
        elif (
            self.test_db_name
            and self.test_db_name.strip()
            and self.db_password is not None
            and self.db_password.get_secret_value()
        ):
            url = URL.create(
                drivername="postgresql+psycopg",
                username=self.db_user,
                password=self.db_password.get_secret_value(),
                host=self.db_host,
                port=self.db_port,
                database=self.test_db_name.strip(),
            )
            test_url = _validate_non_admin_url(url, label="DB_* (Testing)")

        if test_url is None:
            raise RuntimeError(
                "Thiếu TEST_DATABASE_URL (hoặc TEST_DB_NAME + DB_PASSWORD). "
                "Hệ thống không tự động fallback sang database chính để bảo vệ dữ liệu."
            )

        if dev_db_name and test_url.database == dev_db_name:
            raise ValueError(
                "TEST_DATABASE_URL không được trỏ trùng vào Development database. "
                "Vui lòng cấu hình database kiểm thử riêng (tiem_ngay_xua_test)."
            )

        return test_url


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Trả về instance Settings dùng chung (cache theo tiến trình)."""
    return Settings()
