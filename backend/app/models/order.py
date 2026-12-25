"""SQLAlchemy 2.0 ORM models cho nhóm đơn hàng mô phỏng (2 bảng).

Bao gồm:
- `orders` (0 cột PII, bảo vệ bằng SHA-256 X-Guest-Token & Idempotency-Key)
- `order_items` (không chứa product_id dư thừa; giữ 7 cột snapshot bất biến)
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    BigInteger,
    Boolean,
    CHAR,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    SmallInteger,
    String,
    UniqueConstraint,
    desc,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.product import GrindOption, ProductVariant


class Order(Base):
    """Bảng đầu mục đơn hàng COD mô phỏng (Zero PII, có Idempotency)."""

    __tablename__ = "orders"
    __table_args__ = (
        UniqueConstraint(
            "guest_session_hash",
            "idempotency_key",
            name="uq_orders_guest_idempotency",
        ),
        CheckConstraint(
            "order_code ~ '^TNX-DEMO-[0-9]{8}-[A-Z0-9]{8}$'",
            name="order_code_format",
        ),
        CheckConstraint(
            "guest_session_hash ~ '^[0-9a-f]{64}$'",
            name="guest_session_hash_sha256",
        ),
        CheckConstraint(
            "length(btrim(idempotency_key)) BETWEEN 16 AND 128",
            name="idempotency_key_length",
        ),
        CheckConstraint(
            "request_fingerprint ~ '^[0-9a-f]{64}$'",
            name="request_fingerprint_sha256",
        ),
        CheckConstraint("is_simulated = TRUE", name="is_simulated_true"),
        CheckConstraint("status IN ('cho_xac_nhan_demo')", name="status_valid"),
        CheckConstraint("payment_method IN ('cod_simulated')", name="payment_method_valid"),
        CheckConstraint("total_items > 0 AND total_items <= 50", name="total_items_range"),
        CheckConstraint("subtotal_vnd > 0", name="subtotal_vnd_positive"),
        CheckConstraint("shipping_fee_vnd = 0", name="shipping_fee_zero"),
        CheckConstraint("total_vnd = subtotal_vnd + shipping_fee_vnd", name="total_vnd_formula"),
        CheckConstraint("length(btrim(shipping_note)) > 0", name="shipping_note_not_blank"),
        Index("idx_orders_guest_created", "guest_session_hash", desc("created_at")),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=False), primary_key=True)
    order_code: Mapped[str] = mapped_column(String(36), unique=True, nullable=False)
    guest_session_hash: Mapped[str] = mapped_column(CHAR(64), nullable=False)
    idempotency_key: Mapped[str] = mapped_column(String(128), nullable=False)
    request_fingerprint: Mapped[str] = mapped_column(CHAR(64), nullable=False)
    is_simulated: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("TRUE"),
    )
    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="cho_xac_nhan_demo",
        server_default=text("'cho_xac_nhan_demo'"),
    )
    payment_method: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="cod_simulated",
        server_default=text("'cod_simulated'"),
    )
    total_items: Mapped[int] = mapped_column(Integer, nullable=False)
    subtotal_vnd: Mapped[int] = mapped_column(BigInteger, nullable=False)
    shipping_fee_vnd: Mapped[int] = mapped_column(
        BigInteger,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    total_vnd: Mapped[int] = mapped_column(BigInteger, nullable=False)
    shipping_note: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        default="Chưa tính phí giao hàng trong bản mô phỏng.",
        server_default=text("'Chưa tính phí giao hàng trong bản mô phỏng.'"),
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

    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class OrderItem(Base):
    """Bảng chi tiết dòng đơn hàng kèm 7 cột snapshot bất biến (không có product_id dư thừa)."""

    __tablename__ = "order_items"
    __table_args__ = (
        UniqueConstraint(
            "order_id",
            "variant_id",
            "grind_option_id",
            name="uq_order_items_order_variant_grind",
        ),
        CheckConstraint(
            "length(btrim(product_slug_snapshot)) > 0",
            name="product_slug_snapshot_not_blank",
        ),
        CheckConstraint(
            "length(btrim(product_name_snapshot)) > 0",
            name="product_name_snapshot_not_blank",
        ),
        CheckConstraint("length(btrim(sku_snapshot)) > 0", name="sku_snapshot_not_blank"),
        CheckConstraint(
            "weight_grams_snapshot IN (250, 500, 1000)",
            name="weight_grams_snapshot_valid",
        ),
        CheckConstraint(
            "length(btrim(grind_code_snapshot)) > 0",
            name="grind_code_snapshot_not_blank",
        ),
        CheckConstraint(
            "length(btrim(grind_label_snapshot)) > 0",
            name="grind_label_snapshot_not_blank",
        ),
        CheckConstraint("unit_price_snapshot_vnd > 0", name="unit_price_snapshot_positive"),
        CheckConstraint("quantity > 0 AND quantity <= 20", name="quantity_range"),
        CheckConstraint(
            "line_total_vnd = unit_price_snapshot_vnd * quantity",
            name="line_total_vnd_formula",
        ),
        Index("idx_order_items_order_id", "order_id"),
        Index("idx_order_items_variant_id", "variant_id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=False), primary_key=True)
    order_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("orders.id", ondelete="CASCADE", onupdate="RESTRICT"),
        nullable=False,
    )
    variant_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("product_variants.id", ondelete="RESTRICT", onupdate="RESTRICT"),
        nullable=False,
    )
    grind_option_id: Mapped[int] = mapped_column(
        SmallInteger,
        ForeignKey("grind_options.id", ondelete="RESTRICT", onupdate="RESTRICT"),
        nullable=False,
    )
    product_slug_snapshot: Mapped[str] = mapped_column(String(120), nullable=False)
    product_name_snapshot: Mapped[str] = mapped_column(String(160), nullable=False)
    sku_snapshot: Mapped[str] = mapped_column(String(40), nullable=False)
    weight_grams_snapshot: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    grind_code_snapshot: Mapped[str] = mapped_column(String(30), nullable=False)
    grind_label_snapshot: Mapped[str] = mapped_column(String(100), nullable=False)
    unit_price_snapshot_vnd: Mapped[int] = mapped_column(BigInteger, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    line_total_vnd: Mapped[int] = mapped_column(BigInteger, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )

    order: Mapped["Order"] = relationship(back_populates="items")
    variant: Mapped["ProductVariant"] = relationship(back_populates="order_items")
    grind_option: Mapped["GrindOption"] = relationship(back_populates="order_items")
