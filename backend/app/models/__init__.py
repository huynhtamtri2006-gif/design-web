"""Tập hợp toàn bộ 8 SQLAlchemy ORM models của TIỆM NGÀY XƯA.

Import module này (VD từ Alembic `env.py`) sẽ tự động đăng ký đầy đủ
8 bảng nghiệp vụ vào `Base.metadata`.
"""

from app.models.category import Category
from app.models.order import Order, OrderItem
from app.models.product import (
    GrindOption,
    Product,
    ProductGrindOption,
    ProductOrigin,
    ProductVariant,
)

__all__ = [
    "Category",
    "GrindOption",
    "Order",
    "OrderItem",
    "Product",
    "ProductGrindOption",
    "ProductOrigin",
    "ProductVariant",
]
