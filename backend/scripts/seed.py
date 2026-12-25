"""Script Seed dữ liệu danh mục cà phê idempotent và an toàn cho TIỆM NGÀY XƯA.

Đặc tính bắt buộc:
- Nạp theo đúng thứ tự khóa ngoại:
  categories -> grind_options -> products -> product_variants -> product_grind_options -> product_origins.
- Chạy trọn vẹn trong một transaction (rollback toàn bộ khi có lỗi hoặc xung đột).
- Idempotent & không phá hủy: chạy nhiều lần không sinh trùng lặp và KHÔNG tự động ghi đè
  tồn kho hoặc dữ liệu hiện có.
- Phát hiện xung đột khóa tự nhiên/khóa chính thì báo lỗi rõ (`SeedConflictError`) và dừng an toàn.
- Đồng bộ PostgreSQL Identity Sequence mà KHÔNG bao giờ làm lùi sequence hiện tại.
- Yêu cầu chỉ định tường minh `--db test` hoặc `--db dev` (tuyệt đối không tự fallback).
- Không tạo bất kỳ bản ghi giả nào cho `orders` hoặc `order_items`.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
from pathlib import Path
import sys
from typing import Any

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.db.session import create_db_engine
from app.models import (
    Category,
    GrindOption,
    Product,
    ProductGrindOption,
    ProductOrigin,
    ProductVariant,
)
from scripts.seed_data import (
    SEED_CATEGORIES,
    SEED_GRIND_OPTIONS,
    SEED_PRODUCTS,
    SEED_PRODUCT_GRIND_OPTIONS,
    SEED_PRODUCT_ORIGINS,
    SEED_PRODUCT_VARIANTS,
)

IDENTITY_TABLES: tuple[str, ...] = (
    "categories",
    "grind_options",
    "products",
    "product_variants",
)


class SeedConflictError(RuntimeError):
    """Ngoại lệ khi dữ liệu hiện có trong DB xung đột với dữ liệu Seed chuẩn."""


@dataclass
class TableSeedStats:
    """Thống kê số dòng chèn mới và bỏ qua (đã tồn tại hợp lệ) của một bảng."""

    inserted: int = 0
    skipped: int = 0


@dataclass
class SeedSummary:
    """Tổng kết kết quả một lần chạy Seed."""

    database_name: str
    stats: dict[str, TableSeedStats] = field(
        default_factory=lambda: {
            "categories": TableSeedStats(),
            "grind_options": TableSeedStats(),
            "products": TableSeedStats(),
            "product_variants": TableSeedStats(),
            "product_grind_options": TableSeedStats(),
            "product_origins": TableSeedStats(),
        }
    )
    sequence_values: dict[str, int] = field(default_factory=dict)

    @property
    def total_inserted(self) -> int:
        return sum(s.inserted for s in self.stats.values())

    @property
    def total_skipped(self) -> int:
        return sum(s.skipped for s in self.stats.values())


def _seed_categories(session: Session, rows: tuple[dict[str, Any], ...], stats: TableSeedStats) -> None:
    for row in rows:
        by_id = session.get(Category, row["id"])
        by_slug = session.scalar(select(Category).where(Category.slug == row["slug"]))

        if by_id is not None and by_id.slug != row["slug"]:
            raise SeedConflictError(
                f"Xung đột categories: id={row['id']} đang có slug='{by_id.slug}', "
                f"không khớp dữ liệu seed slug='{row['slug']}'."
            )
        if by_slug is not None and by_slug.id != row["id"]:
            raise SeedConflictError(
                f"Xung đột categories: slug='{row['slug']}' đang gắn với id={by_slug.id}, "
                f"không khớp dữ liệu seed id={row['id']}."
            )

        if by_id is not None:
            stats.skipped += 1
            continue

        session.add(Category(**row))
        stats.inserted += 1

    session.flush()


def _seed_grind_options(session: Session, rows: tuple[dict[str, Any], ...], stats: TableSeedStats) -> None:
    for row in rows:
        by_id = session.get(GrindOption, row["id"])
        by_code = session.scalar(select(GrindOption).where(GrindOption.code == row["code"]))
        by_brew = (
            session.scalar(
                select(GrindOption).where(GrindOption.brew_method == row["brew_method"])
            )
            if row["brew_method"] is not None
            else None
        )

        if by_id is not None and (
            by_id.code != row["code"] or by_id.brew_method != row["brew_method"]
        ):
            raise SeedConflictError(
                f"Xung đột grind_options: id={row['id']} hiện có code='{by_id.code}', "
                f"brew_method={by_id.brew_method!r}; không khớp seed code='{row['code']}'."
            )
        if by_code is not None and by_code.id != row["id"]:
            raise SeedConflictError(
                f"Xung đột grind_options: code='{row['code']}' đang gắn với id={by_code.id}, "
                f"không khớp seed id={row['id']}."
            )
        if by_brew is not None and by_brew.id != row["id"]:
            raise SeedConflictError(
                f"Xung đột grind_options: brew_method='{row['brew_method']}' đang gắn với "
                f"id={by_brew.id}, không khớp seed id={row['id']}."
            )

        if by_id is not None:
            stats.skipped += 1
            continue

        session.add(GrindOption(**row))
        stats.inserted += 1

    session.flush()


def _seed_products(session: Session, rows: tuple[dict[str, Any], ...], stats: TableSeedStats) -> None:
    for row in rows:
        by_id = session.get(Product, row["id"])
        by_slug = session.scalar(select(Product).where(Product.slug == row["slug"]))

        if by_id is not None and by_id.slug != row["slug"]:
            raise SeedConflictError(
                f"Xung đột products: id={row['id']} đang có slug='{by_id.slug}', "
                f"không khớp dữ liệu seed slug='{row['slug']}'."
            )
        if by_slug is not None and by_slug.id != row["id"]:
            raise SeedConflictError(
                f"Xung đột products: slug='{row['slug']}' đang gắn với id={by_slug.id}, "
                f"không khớp dữ liệu seed id={row['id']}."
            )

        if by_id is not None:
            stats.skipped += 1
            continue

        session.add(Product(**row))
        stats.inserted += 1

    session.flush()


def _seed_product_variants(
    session: Session,
    rows: tuple[dict[str, Any], ...],
    stats: TableSeedStats,
) -> None:
    for row in rows:
        by_id = session.get(ProductVariant, row["id"])
        by_sku = session.scalar(select(ProductVariant).where(ProductVariant.sku == row["sku"]))
        by_prod_weight = session.scalar(
            select(ProductVariant).where(
                ProductVariant.product_id == row["product_id"],
                ProductVariant.weight_grams == row["weight_grams"],
            )
        )

        if by_id is not None and (
            by_id.sku != row["sku"]
            or by_id.product_id != row["product_id"]
            or by_id.weight_grams != row["weight_grams"]
        ):
            raise SeedConflictError(
                f"Xung đột product_variants: id={row['id']} hiện là "
                f"(product_id={by_id.product_id}, sku='{by_id.sku}', weight={by_id.weight_grams}g), "
                f"không khớp seed (product_id={row['product_id']}, sku='{row['sku']}', weight={row['weight_grams']}g)."
            )
        if by_sku is not None and by_sku.id != row["id"]:
            raise SeedConflictError(
                f"Xung đột product_variants: sku='{row['sku']}' đang gắn với id={by_sku.id}, "
                f"không khớp seed id={row['id']}."
            )
        if by_prod_weight is not None and by_prod_weight.id != row["id"]:
            raise SeedConflictError(
                f"Xung đột product_variants: cặp (product_id={row['product_id']}, "
                f"weight_grams={row['weight_grams']}) đang gắn với id={by_prod_weight.id}, "
                f"không khớp seed id={row['id']}."
            )

        if by_id is not None:
            # Không bao giờ tự động ghi đè stock_quantity hoặc price_vnd hiện có
            stats.skipped += 1
            continue

        session.add(ProductVariant(**row))
        stats.inserted += 1

    session.flush()


def _seed_product_grind_options(
    session: Session,
    rows: tuple[dict[str, Any], ...],
    stats: TableSeedStats,
) -> None:
    for row in rows:
        existing = session.get(ProductGrindOption, (row["product_id"], row["grind_option_id"]))
        if existing is not None:
            stats.skipped += 1
            continue

        if row["is_default"]:
            other_default = session.scalar(
                select(ProductGrindOption).where(
                    ProductGrindOption.product_id == row["product_id"],
                    ProductGrindOption.is_default.is_(True),
                )
            )
            if other_default is not None:
                raise SeedConflictError(
                    f"Xung đột product_grind_options: product_id={row['product_id']} "
                    f"đã có độ xay mặc định grind_option_id={other_default.grind_option_id}, "
                    f"không thể đặt thêm mặc định grind_option_id={row['grind_option_id']}."
                )

        session.add(ProductGrindOption(**row))
        stats.inserted += 1

    session.flush()


def _seed_product_origins(
    session: Session,
    rows: tuple[dict[str, Any], ...],
    stats: TableSeedStats,
) -> None:
    for row in rows:
        existing = session.get(ProductOrigin, (row["product_id"], row["origin_code"]))
        if existing is not None:
            stats.skipped += 1
            continue

        session.add(ProductOrigin(**row))
        stats.inserted += 1

    session.flush()


def _verify_catalog_invariants(session: Session) -> None:
    """Bảo đảm mọi sản phẩm active có >= 1 biến thể, >= 1 vùng trồng, >= 1 độ xay và đúng 1 mặc định."""
    active_products = session.scalars(select(Product).where(Product.is_active.is_(True))).all()
    for product in active_products:
        variant_count = session.scalar(
            select(func.count()).select_from(ProductVariant).where(ProductVariant.product_id == product.id)
        )
        origin_count = session.scalar(
            select(func.count()).select_from(ProductOrigin).where(ProductOrigin.product_id == product.id)
        )
        grind_count = session.scalar(
            select(func.count())
            .select_from(ProductGrindOption)
            .where(ProductGrindOption.product_id == product.id)
        )
        default_grind_count = session.scalar(
            select(func.count())
            .select_from(ProductGrindOption)
            .where(
                ProductGrindOption.product_id == product.id,
                ProductGrindOption.is_default.is_(True),
            )
        )
        if not variant_count or variant_count < 1:
            raise SeedConflictError(f"Sản phẩm id={product.id} thiếu biến thể khối lượng.")
        if not origin_count or origin_count < 1:
            raise SeedConflictError(f"Sản phẩm id={product.id} thiếu vùng trồng trong product_origins.")
        if not grind_count or grind_count < 1 or default_grind_count != 1:
            raise SeedConflictError(
                f"Sản phẩm id={product.id} phải có >= 1 độ xay và đúng 1 độ xay mặc định "
                f"(hiện có grind={grind_count}, default={default_grind_count})."
            )


def _sync_identity_sequences(session: Session) -> dict[str, int]:
    """Đồng bộ Identity Sequence sau khi chèn ID chỉ định mà KHÔNG bao giờ làm lùi sequence."""
    synced: dict[str, int] = {}

    for table_name in IDENTITY_TABLES:
        seq_full = session.execute(
            text("SELECT pg_get_serial_sequence(:tbl, 'id');"),
            {"tbl": f"public.{table_name}"},
        ).scalar_one()
        if not seq_full:
            raise RuntimeError(f"Không tìm thấy Identity sequence cho bảng '{table_name}'.")

        seq_name_only = seq_full.split(".")[-1].strip('"')
        max_id = session.execute(text(f"SELECT MAX(id) FROM public.{table_name};")).scalar_one()
        seq_last_value = session.execute(
            text(
                "SELECT last_value FROM pg_sequences "
                "WHERE schemaname = 'public' AND sequencename = :seq_name;"
            ),
            {"seq_name": seq_name_only},
        ).scalar_one()

        if max_id is None and seq_last_value is None:
            synced[table_name] = 0
            continue

        # Lấy giá trị lớn nhất giữa MAX(id) hiện có và last_value hiện tại của sequence
        # để bảo đảm sequence không bao giờ bị kéo lùi.
        target_value = max(int(max_id or 1), int(seq_last_value or 1))
        applied_value = int(
            session.execute(
                text("SELECT setval(:seq_full, :target_val, true);"),
                {"seq_full": seq_full, "target_val": target_value},
            ).scalar_one()
        )
        synced[table_name] = applied_value

    return synced


def seed_database(
    session: Session,
    *,
    categories: tuple[dict[str, Any], ...] = SEED_CATEGORIES,
    grind_options: tuple[dict[str, Any], ...] = SEED_GRIND_OPTIONS,
    products: tuple[dict[str, Any], ...] = SEED_PRODUCTS,
    product_variants: tuple[dict[str, Any], ...] = SEED_PRODUCT_VARIANTS,
    product_grind_options: tuple[dict[str, Any], ...] = SEED_PRODUCT_GRIND_OPTIONS,
    product_origins: tuple[dict[str, Any], ...] = SEED_PRODUCT_ORIGINS,
) -> SeedSummary:
    """Thực thi Seed toàn bộ 6 bảng danh mục trong transaction đang mở của `session`."""
    db_name = str(session.execute(text("SELECT current_database();")).scalar_one())
    summary = SeedSummary(database_name=db_name)

    _seed_categories(session, categories, summary.stats["categories"])
    _seed_grind_options(session, grind_options, summary.stats["grind_options"])
    _seed_products(session, products, summary.stats["products"])
    _seed_product_variants(session, product_variants, summary.stats["product_variants"])
    _seed_product_grind_options(
        session, product_grind_options, summary.stats["product_grind_options"]
    )
    _seed_product_origins(session, product_origins, summary.stats["product_origins"])

    _verify_catalog_invariants(session)
    summary.sequence_values = _sync_identity_sequences(session)

    return summary


def run_seed_for_target(target_db: str) -> SeedSummary:
    """Kết nối đích danh `dev` hoặc `test`, thực thi Seed trong 1 transaction duy nhất."""
    normalized = target_db.strip().lower()
    if normalized not in {"dev", "test"}:
        raise ValueError("Tham số --db chỉ chấp nhận 'dev' hoặc 'test' (không có giá trị mặc định).")

    settings = get_settings()
    url = settings.get_database_url() if normalized == "dev" else settings.get_test_database_url()

    engine = create_db_engine(url)
    try:
        with Session(bind=engine) as session:
            with session.begin():
                actual_db = str(session.execute(text("SELECT current_database();")).scalar_one())
                if actual_db != url.database:
                    raise RuntimeError(
                        f"Database thực tế ('{actual_db}') không khớp đích cấu hình ('{url.database}')."
                    )
                summary = seed_database(session)
        return summary
    finally:
        engine.dispose()


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Seed dữ liệu danh mục cà phê TIỆM NGÀY XƯA (idempotent, 1 transaction)."
    )
    parser.add_argument(
        "--db",
        required=True,
        choices=("dev", "test"),
        help="Bắt buộc chọn đích rõ ràng: 'test' (tiem_ngay_xua_test) hoặc 'dev' (tiem_ngay_xua).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv)
    try:
        summary = run_seed_for_target(args.db)
    except Exception as exc:  # noqa: BLE001
        print(f"[SEED FAILED] Đã rollback toàn bộ transaction. Lý do: {exc}", file=sys.stderr)
        return 1

    print(f"[SEED OK] Database: {summary.database_name}")
    for table_name, table_stats in summary.stats.items():
        print(
            f"  - {table_name:<22} inserted={table_stats.inserted:<3} skipped={table_stats.skipped}"
        )
    print(
        f"  => Tổng chèn mới: {summary.total_inserted} | Bỏ qua (đã tồn tại): {summary.total_skipped}"
    )
    print(f"  => Identity sequences synced (last_value): {summary.sequence_values}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
