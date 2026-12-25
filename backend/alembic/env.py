"""Alembic migration environment cho TIỆM NGÀY XƯA.

Nguyên tắc an toàn:
- Không đọc/ghi mật khẩu vào alembic.ini hay log.
- Chọn rõ đích kết nối qua `-x db=dev` (mặc định) hoặc `-x db=test` (không bao giờ fallback).
- Chặn cứng thao tác `downgrade` nếu không trỏ vào database kiểm thử (`-x db=test`).
"""

from __future__ import annotations

import os
import sys
from logging.config import fileConfig
from pathlib import Path

from alembic import context
from sqlalchemy import create_engine, pool, text
from sqlalchemy.engine import URL

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Import Base và toàn bộ 8 ORM models để nạp đầy đủ Base.metadata
import app.models  # noqa: F401
from app.core.config import get_settings
from app.db.base import Base

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def _resolve_target_env() -> str:
    """Xác định database đích ('dev' hoặc 'test') một cách tường minh."""
    x_args = context.get_x_argument(as_dictionary=True)
    raw = (x_args.get("db") or os.getenv("ALEMBIC_TARGET_DB") or "dev").strip().lower()
    if raw not in {"dev", "test"}:
        raise ValueError(
            f"Giá trị target DB không hợp lệ: '{raw}'. Chỉ chấp nhận '-x db=dev' hoặc '-x db=test'."
        )
    return raw


def _is_downgrade_command() -> bool:
    """Kiểm tra lệnh Alembic hiện tại có phải là downgrade hay không."""
    cmd_opts = getattr(config, "cmd_opts", None)
    cmd = getattr(cmd_opts, "cmd", None)
    if isinstance(cmd, tuple) and cmd:
        func = cmd[0]
        return getattr(func, "__name__", "") == "downgrade"
    return False


def _get_target_url(target_env: str) -> URL:
    """Lấy SQLAlchemy URL tương ứng từ Settings (không fallback test -> dev)."""
    settings = get_settings()
    if target_env == "test":
        return settings.get_test_database_url()
    return settings.get_database_url()


def run_migrations_offline() -> None:
    """Chạy migration ở chế độ offline (sinh SQL không cần kết nối DB)."""
    target_env = _resolve_target_env()
    if _is_downgrade_command() and target_env != "test":
        raise RuntimeError(
            "An toàn dữ liệu: chỉ được phép chạy 'alembic downgrade' trên database kiểm thử (-x db=test)."
        )

    url = _get_target_url(target_env)
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Chạy migration ở chế độ online với kết nối PostgreSQL trực tiếp qua URL an toàn."""
    target_env = _resolve_target_env()
    is_downgrade = _is_downgrade_command()

    if is_downgrade and target_env != "test":
        raise RuntimeError(
            "An toàn dữ liệu: chỉ được phép chạy 'alembic downgrade' trên database kiểm thử (-x db=test)."
        )

    url = _get_target_url(target_env)
    connectable = create_engine(url, poolclass=pool.NullPool, future=True)

    try:
        # Kiểm tra current_database() trên kết nối riêng để không kích hoạt SQLAlchemy 2.0 autobegin
        # trên kết nối chạy migration (tránh làm Alembic bỏ qua COMMIT giao dịch DDL).
        with connectable.connect() as verify_conn:
            actual_db = str(verify_conn.execute(text("SELECT current_database();")).scalar_one())

        if actual_db != url.database:
            raise RuntimeError(
                f"Database thực tế ('{actual_db}') không khớp đích cấu hình ('{url.database}')."
            )
        if is_downgrade and actual_db != "tiem_ngay_xua_test":
            raise RuntimeError(
                f"Chặn downgrade ngoài ý muốn trên database '{actual_db}'. "
                "Chỉ cho phép downgrade trên 'tiem_ngay_xua_test'."
            )

        with connectable.connect() as connection:
            context.configure(
                connection=connection,
                target_metadata=target_metadata,
                compare_type=True,
                compare_server_default=True,
            )

            with context.begin_transaction():
                context.run_migrations()
    finally:
        connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
