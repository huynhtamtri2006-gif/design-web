"""Lớp cơ sở SQLAlchemy 2.0 DeclarativeBase và quy ước đặt tên ràng buộc cho Alembic."""

from __future__ import annotations

from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

# Quy ước đặt tên nhất quán giúp Alembic sinh migration và downgrade sạch sẽ ở GĐ 4B.6
NAMING_CONVENTION: dict[str, str] = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Lớp cha cho toàn bộ 8 SQLAlchemy ORM models (triển khai ở GĐ 4B.6)."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)
