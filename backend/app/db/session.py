"""Khởi tạo SQLAlchemy Engine, SessionLocal và dependency get_db() dùng psycopg 3."""

from __future__ import annotations

from collections.abc import Generator
from dataclasses import dataclass
from functools import lru_cache

from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL, Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


@dataclass(frozen=True, slots=True)
class DatabaseConnectionCheck:
    """Kết quả kiểm tra kết nối chỉ đọc tới PostgreSQL (không chứa mật khẩu/URL)."""

    ping_ok: bool
    database_name: str
    current_user: str
    can_use_public: bool
    can_create_in_public: bool


def create_db_engine(url: URL) -> Engine:
    """Tạo SQLAlchemy Engine với pool_pre_ping và tắt echo để tránh lộ thông tin nhạy cảm."""
    return create_engine(
        url,
        pool_pre_ping=True,
        echo=False,
        future=True,
    )


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    """Trả về SQLAlchemy Engine dùng chung cho Development/Production database."""
    settings = get_settings()
    return create_db_engine(settings.get_database_url())


@lru_cache(maxsize=1)
def get_session_factory() -> sessionmaker[Session]:
    """Trả về sessionmaker chuẩn SQLAlchemy 2.0."""
    return sessionmaker(
        bind=get_engine(),
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency cung cấp SQLAlchemy Session và luôn đóng kết nối sau mỗi request."""
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    finally:
        db.close()


def check_database_connection(url: URL) -> DatabaseConnectionCheck:
    """Thực hiện smoke test kết nối chỉ đọc (không tạo bảng, không ghi/xóa dữ liệu)."""
    engine = create_db_engine(url)
    try:
        with engine.connect() as conn:
            ping_value = conn.execute(text("SELECT 1;")).scalar_one()
            db_name, db_user = conn.execute(
                text("SELECT current_database(), current_user;")
            ).one()
            can_use, can_create = conn.execute(
                text(
                    "SELECT "
                    "has_schema_privilege(current_user, 'public', 'USAGE'), "
                    "has_schema_privilege(current_user, 'public', 'CREATE');"
                )
            ).one()
            return DatabaseConnectionCheck(
                ping_ok=(ping_value == 1),
                database_name=str(db_name),
                current_user=str(db_user),
                can_use_public=bool(can_use),
                can_create_in_public=bool(can_create),
            )
    finally:
        engine.dispose()
