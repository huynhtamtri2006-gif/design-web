"""SQLAlchemy 2.0 ORM models cho nhóm sản phẩm cà phê (5 bảng).

Bao gồm:
- `products`
- `product_variants`
- `grind_options`
- `product_grind_options`
- `product_origins`
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.order import OrderItem


class Product(Base):
    """Bảng thực thể chính lưu thông tin dòng cà phê và thuộc tính cảm quan."""

    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("slug ~ '^[a-z0-9-]+$'", name="slug_format"),
        CheckConstraint("length(btrim(name)) > 0", name="name_not_blank"),
        CheckConstraint("format IN ('whole_bean', 'ground')", name="format_valid"),
        CheckConstraint("length(btrim(origin_label)) > 0", name="origin_label_not_blank"),
        CheckConstraint("bean_category IN ('robusta', 'arabica', 'blend')", name="bean_cat_valid"),
        CheckConstraint("length(btrim(bean_type_label)) > 0", name="bean_type_label_not_blank"),
        CheckConstraint("length(btrim(process_method)) > 0", name="process_method_not_blank"),
        CheckConstraint("roast_level IN ('light', 'medium', 'dark')", name="roast_level_valid"),
        CheckConstraint("length(btrim(roast_label)) > 0", name="roast_label_not_blank"),
        CheckConstraint("acidity_score BETWEEN 1 AND 5", name="acidity_score_range"),
        CheckConstraint("bitterness_score BETWEEN 1 AND 5", name="bitterness_score_range"),
        CheckConstraint("body_score BETWEEN 1 AND 5", name="body_score_range"),
        CheckConstraint("jsonb_typeof(flavor_notes) = 'array'", name="flavor_notes_is_array"),
        CheckConstraint("length(btrim(short_description)) > 0", name="short_desc_not_blank"),
        CheckConstraint("image_url LIKE '/images/%'", name="image_url_prefix"),
        CheckConstraint("length(btrim(image_alt)) > 0", name="image_alt_not_blank"),
        CheckConstraint("length(btrim(image_caption)) > 0", name="image_caption_not_blank"),
        CheckConstraint("image_width > 0", name="image_width_positive"),
        CheckConstraint("image_height > 0", name="image_height_positive"),
        CheckConstraint(
            "badge_text IS NULL OR length(btrim(badge_text)) > 0",
            name="badge_text_not_blank",
        ),
        Index(
            "idx_products_catalog_filter",
            "is_active",
            "bean_category",
            "format",
            "roast_level",
        ),
        Index("idx_products_category_featured", "category_id", "is_featured"),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(always=False), primary_key=True)
    category_id: Mapped[int] = mapped_column(
        SmallInteger,
        ForeignKey("categories.id", ondelete="RESTRICT", onupdate="RESTRICT"),
        nullable=False,
    )
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    format: Mapped[str] = mapped_column(String(20), nullable=False)
    origin_label: Mapped[str] = mapped_column(String(120), nullable=False)
    bean_category: Mapped[str] = mapped_column(String(20), nullable=False)
    bean_type_label: Mapped[str] = mapped_column(String(160), nullable=False)
    process_method: Mapped[str] = mapped_column(String(120), nullable=False)
    roast_level: Mapped[str] = mapped_column(String(20), nullable=False)
    roast_label: Mapped[str] = mapped_column(String(60), nullable=False)
    acidity_score: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    bitterness_score: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    body_score: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    flavor_notes: Mapped[list[str]] = mapped_column(
        JSONB,
        nullable=False,
        default=list,
        server_default=text("'[]'::jsonb"),
    )
    short_description: Mapped[str] = mapped_column(Text, nullable=False)
    image_url: Mapped[str] = mapped_column(String(255), nullable=False)
    image_alt: Mapped[str] = mapped_column(String(255), nullable=False)
    image_caption: Mapped[str] = mapped_column(String(255), nullable=False)
    image_width: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
        default=800,
        server_default=text("800"),
    )
    image_height: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
        default=1000,
        server_default=text("1000"),
    )
    is_featured: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("FALSE"),
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("TRUE"),
    )
    badge_text: Mapped[str | None] = mapped_column(String(60), nullable=True, default=None)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )

    category: Mapped["Category"] = relationship(back_populates="products")
    variants: Mapped[list["ProductVariant"]] = relationship(back_populates="product")
    grind_links: Mapped[list["ProductGrindOption"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    origins: Mapped[list["ProductOrigin"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class ProductVariant(Base):
    """Biến thể khối lượng đóng gói (250g/500g/1000g) — nguồn chân lý duy nhất cho giá & tồn kho."""

    __tablename__ = "product_variants"
    __table_args__ = (
        UniqueConstraint("product_id", "weight_grams", name="uq_product_variants_product_weight"),
        CheckConstraint("sku ~ '^[A-Z0-9-]+$'", name="sku_format"),
        CheckConstraint("weight_grams IN (250, 500, 1000)", name="weight_grams_valid"),
        CheckConstraint("price_vnd > 0", name="price_vnd_positive"),
        CheckConstraint("stock_quantity >= 0", name="stock_quantity_non_negative"),
        Index("idx_variants_product_price", "product_id", "price_vnd", "stock_quantity"),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(always=False), primary_key=True)
    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="RESTRICT", onupdate="RESTRICT"),
        nullable=False,
    )
    sku: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    weight_grams: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    price_vnd: Mapped[int] = mapped_column(BigInteger, nullable=False)
    stock_quantity: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("TRUE"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )

    product: Mapped["Product"] = relationship(back_populates="variants")
    order_items: Mapped[list["OrderItem"]] = relationship(back_populates="variant")


class GrindOption(Base):
    """Danh mục chuẩn 5 tùy chọn dạng hạt và cỡ xay (tuyệt đối không có tồn kho)."""

    __tablename__ = "grind_options"
    __table_args__ = (
        CheckConstraint(
            "code IN ('whole_bean', 'phin', 'espresso', 'pour_over', 'cold_brew')",
            name="code_valid",
        ),
        CheckConstraint("length(btrim(label)) > 0", name="label_not_blank"),
        CheckConstraint("length(btrim(hint)) > 0", name="hint_not_blank"),
        CheckConstraint(
            "brew_method IS NULL OR brew_method IN ('phin', 'espresso', 'pour_over', 'cold_brew')",
            name="brew_method_valid",
        ),
        CheckConstraint(
            "(is_whole_bean = TRUE AND brew_method IS NULL) "
            "OR (is_whole_bean = FALSE AND brew_method IS NOT NULL)",
            name="whole_bean_brew_consistency",
        ),
        CheckConstraint("sort_order >= 0", name="sort_order_non_negative"),
    )

    id: Mapped[int] = mapped_column(SmallInteger, Identity(always=False), primary_key=True)
    code: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    label: Mapped[str] = mapped_column(String(100), nullable=False)
    hint: Mapped[str] = mapped_column(Text, nullable=False)
    brew_method: Mapped[str | None] = mapped_column(String(30), unique=True, nullable=True)
    is_whole_bean: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("FALSE"),
    )
    sort_order: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
        default=0,
        server_default=text("0"),
    )

    product_links: Mapped[list["ProductGrindOption"]] = relationship(back_populates="grind_option")
    order_items: Mapped[list["OrderItem"]] = relationship(back_populates="grind_option")


class ProductGrindOption(Base):
    """Bảng liên kết N-N giữa sản phẩm và các độ xay/kiểu pha hỗ trợ."""

    __tablename__ = "product_grind_options"
    __table_args__ = (
        CheckConstraint("sort_order >= 0", name="sort_order_non_negative"),
        Index("idx_pgo_grind_product", "grind_option_id", "product_id"),
        Index(
            "uq_product_default_grind",
            "product_id",
            unique=True,
            postgresql_where=text("is_default = TRUE"),
        ),
    )

    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="CASCADE", onupdate="RESTRICT"),
        primary_key=True,
    )
    grind_option_id: Mapped[int] = mapped_column(
        SmallInteger,
        ForeignKey("grind_options.id", ondelete="RESTRICT", onupdate="RESTRICT"),
        primary_key=True,
    )
    is_default: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("FALSE"),
    )
    sort_order: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
        default=0,
        server_default=text("0"),
    )

    product: Mapped["Product"] = relationship(back_populates="grind_links")
    grind_option: Mapped["GrindOption"] = relationship(back_populates="product_links")


class ProductOrigin(Base):
    """Bảng liên kết đa trị lưu các mã vùng trồng chuẩn hóa của từng sản phẩm."""

    __tablename__ = "product_origins"
    __table_args__ = (
        CheckConstraint(
            "origin_code IN ('cau-dat', 'buon-ma-thuot', 'son-la', 'khe-sanh', 'dak-lak')",
            name="origin_code_valid",
        ),
        Index("idx_product_origins_code_product", "origin_code", "product_id"),
    )

    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="CASCADE", onupdate="RESTRICT"),
        primary_key=True,
    )
    origin_code: Mapped[str] = mapped_column(String(30), primary_key=True)

    product: Mapped["Product"] = relationship(back_populates="origins")
