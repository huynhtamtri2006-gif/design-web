"""Kiểm thử toàn diện Seed Script trên `tiem_ngay_xua_test`.

Nguyên tắc an toàn:
- Chỉ kết nối `tiem_ngay_xua_test` qua `get_test_database_url()` và xác minh `current_database()`.
- Mọi thao tác thử nghiệm chạy trong outer transaction và ROLLBACK sạch sau mỗi test.
"""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
import sys

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.db.session import create_db_engine
from app.models import (
    Category,
    GrindOption,
    Order,
    OrderItem,
    Product,
    ProductGrindOption,
    ProductOrigin,
    ProductVariant,
)
from scripts.seed import (
    SeedConflictError,
    _parse_args,
    run_seed_for_target,
    seed_database,
)
from scripts.seed_data import SEED_PRODUCTS, SEED_PRODUCT_VARIANTS


@pytest.fixture(scope="module")
def test_engine():
    """Chỉ cho phép chạy bộ kiểm thử Seed trên database kiểm thử `tiem_ngay_xua_test`."""
    url = get_settings().get_test_database_url()
    engine = create_db_engine(url)
    with engine.connect() as conn:
        actual_db = str(conn.execute(text("SELECT current_database();")).scalar_one())
        assert actual_db == "tiem_ngay_xua_test", (
            f"Từ chối chạy test Seed trên '{actual_db}' (bắt buộc 'tiem_ngay_xua_test')."
        )
    try:
        yield engine
    finally:
        engine.dispose()


@pytest.fixture()
def clean_test_session(test_engine) -> Generator[Session, None, None]:
    """Cấp Session sạch (bọc trong outer transaction tự rollback sau khi kết thúc test).

    Nếu DB kiểm thử đã có dữ liệu seed từ trước, dọn tạm trong phạm vi transaction test
    (chỉ trong phiên đang mở và sẽ tự rollback về nguyên trạng khi test xong).
    """
    connection = test_engine.connect()
    outer_tx = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    try:
        # Xóa theo thứ tự FK chỉ trong transaction tạm (tự rollback sau test)
        session.execute(text("DELETE FROM order_items;"))
        session.execute(text("DELETE FROM orders;"))
        session.execute(text("DELETE FROM product_origins;"))
        session.execute(text("DELETE FROM product_grind_options;"))
        session.execute(text("DELETE FROM product_variants;"))
        session.execute(text("DELETE FROM products;"))
        session.execute(text("DELETE FROM grind_options;"))
        session.execute(text("DELETE FROM categories;"))
        session.flush()
        yield session
    finally:
        session.close()
        outer_tx.rollback()
        connection.close()


def test_seed_inserts_exact_64_records_and_zero_orders(clean_test_session: Session) -> None:
    summary = seed_database(clean_test_session)

    assert summary.database_name == "tiem_ngay_xua_test"
    assert summary.total_inserted == 64
    assert summary.total_skipped == 0

    counts = {
        "categories": clean_test_session.scalar(select(func.count()).select_from(Category)),
        "grind_options": clean_test_session.scalar(select(func.count()).select_from(GrindOption)),
        "products": clean_test_session.scalar(select(func.count()).select_from(Product)),
        "product_variants": clean_test_session.scalar(select(func.count()).select_from(ProductVariant)),
        "product_grind_options": clean_test_session.scalar(
            select(func.count()).select_from(ProductGrindOption)
        ),
        "product_origins": clean_test_session.scalar(select(func.count()).select_from(ProductOrigin)),
        "orders": clean_test_session.scalar(select(func.count()).select_from(Order)),
        "order_items": clean_test_session.scalar(select(func.count()).select_from(OrderItem)),
    }
    assert counts == {
        "categories": 4,
        "grind_options": 5,
        "products": 8,
        "product_variants": 18,
        "product_grind_options": 19,
        "product_origins": 10,
        "orders": 0,
        "order_items": 0,
    }


def test_seed_matches_frontend_ids_skus_prices_and_zero_stock_product(
    clean_test_session: Session,
) -> None:
    seed_database(clean_test_session)

    for expected in SEED_PRODUCT_VARIANTS:
        variant = clean_test_session.get(ProductVariant, expected["id"])
        assert variant is not None
        assert variant.product_id == expected["product_id"]
        assert variant.sku == expected["sku"]
        assert variant.weight_grams == expected["weight_grams"]
        assert variant.price_vnd == expected["price_vnd"]
        assert variant.stock_quantity == expected["stock_quantity"]

    # Xác nhận 2 biến thể Arabica Khe Sanh giữ nguyên stock_quantity = 0 (Out of Stock)
    ks_250 = clean_test_session.get(ProductVariant, 1041)
    ks_500 = clean_test_session.get(ProductVariant, 1042)
    assert ks_250 is not None and ks_250.stock_quantity == 0
    assert ks_500 is not None and ks_500.stock_quantity == 0


def test_seed_relationships_multi_origin_blend_and_single_default_grind(
    clean_test_session: Session,
) -> None:
    seed_database(clean_test_session)

    blend = clean_test_session.get(Product, 103)
    assert blend is not None
    assert blend.name == "Phối Trộn Ngày Xưa (70/30)"
    assert {o.origin_code for o in blend.origins} == {"son-la", "dak-lak"}

    blend_50 = clean_test_session.get(Product, 108)
    assert blend_50 is not None
    assert blend_50.name == "Robusta & Arabica Blend (50/50)"
    assert {o.origin_code for o in blend_50.origins} == {"son-la", "dak-lak"}

    expected_defaults = {
        101: "phin",
        102: "whole_bean",
        103: "espresso",
        104: "pour_over",
        105: "whole_bean",
        106: "whole_bean",
        107: "whole_bean",
        108: "whole_bean",
    }
    for product_id, expected_code in expected_defaults.items():
        product = clean_test_session.get(Product, product_id)
        assert product is not None
        default_links = [link for link in product.grind_links if link.is_default]
        assert len(default_links) == 1
        assert default_links[0].grind_option.code == expected_code


def test_seed_is_idempotent_and_does_not_overwrite_modified_stock(
    clean_test_session: Session,
) -> None:
    first = seed_database(clean_test_session)
    assert first.total_inserted == 64
    assert first.total_skipped == 0

    # Giả lập tồn kho bị thay đổi sau khi có đơn hàng (18 -> 12)
    variant = clean_test_session.get(ProductVariant, 1011)
    assert variant is not None
    variant.stock_quantity = 12
    clean_test_session.flush()

    # Chạy Seed lần 2: không tạo thêm bản ghi và KHÔNG khôi phục/ghi đè tồn kho về 18
    second = seed_database(clean_test_session)
    assert second.total_inserted == 0
    assert second.total_skipped == 64

    clean_test_session.refresh(variant)
    assert variant.stock_quantity == 12


def test_seed_syncs_identity_sequences_without_collision_or_regression(
    clean_test_session: Session,
) -> None:
    first = seed_database(clean_test_session)
    assert first.sequence_values["categories"] >= 4
    assert first.sequence_values["grind_options"] >= 5
    assert first.sequence_values["products"] >= 108
    assert first.sequence_values["product_variants"] >= 1082

    # Thêm mới Category, Product, ProductVariant KHÔNG truyền id -> không đụng khóa chính
    new_cat = Category(
        slug="test-seq-cat",
        name="Danh mục kiểm thử sequence",
        format_label="Test",
        short_description="Test sequence.",
        recommended_for="Test",
        sort_order=99,
    )
    clean_test_session.add(new_cat)
    clean_test_session.flush()
    assert new_cat.id >= 5

    new_prod = Product(
        category_id=new_cat.id,
        slug="test-seq-product",
        name="Sản phẩm kiểm thử sequence",
        format="whole_bean",
        origin_label="Cầu Đất, Đà Lạt",
        bean_category="arabica",
        bean_type_label="100% Arabica",
        process_method="Sơ chế ướt",
        roast_level="medium",
        roast_label="Rang vừa",
        acidity_score=3,
        bitterness_score=2,
        body_score=3,
        flavor_notes=["Test"],
        short_description="Test sequence.",
        image_url="/images/beans-arabica-caudat.webp",
        image_alt="Alt",
        image_caption="Caption",
        is_featured=False,
        is_active=False,
    )
    clean_test_session.add(new_prod)
    clean_test_session.flush()
    assert new_prod.id >= 105

    new_var = ProductVariant(
        product_id=new_prod.id,
        sku="TNX-SEQ-250",
        weight_grams=250,
        price_vnd=150000,
        stock_quantity=1,
    )
    clean_test_session.add(new_var)
    clean_test_session.flush()
    assert new_var.id >= 1043

    # Xóa bản ghi vừa tạo rồi chạy seed lại -> sequence KHÔNG được phép lùi xuống thấp hơn ID đã cấp
    high_prod_id = new_prod.id
    clean_test_session.delete(new_var)
    clean_test_session.delete(new_prod)
    clean_test_session.delete(new_cat)
    clean_test_session.flush()

    resync = seed_database(clean_test_session)
    assert resync.sequence_values["products"] >= high_prod_id


def test_seed_detects_conflict_and_rolls_back_on_invalid_data(
    clean_test_session: Session,
) -> None:
    # 1. Xung đột dữ liệu: id=1 đang có slug khác -> phải báo SeedConflictError và rollback sạch
    clean_test_session.add(
        Category(
            id=1,
            slug="conflict-slug",
            name="Xung đột",
            format_label="Xung đột",
            short_description="Xung đột",
            recommended_for="Test",
        )
    )
    clean_test_session.flush()

    with pytest.raises(SeedConflictError):
        with clean_test_session.begin_nested():
            seed_database(clean_test_session)

    # Không có danh mục thứ 2 hay sản phẩm nào lọt vào DB
    assert clean_test_session.scalar(select(func.count()).select_from(Category)) == 1
    assert clean_test_session.scalar(select(func.count()).select_from(Product)) == 0

    # 2. Dữ liệu không hợp lệ vi phạm CHECK PostgreSQL -> IntegrityError và rollback toàn bộ
    clean_test_session.execute(text("DELETE FROM categories;"))
    clean_test_session.flush()

    bad_products = (dict(SEED_PRODUCTS[0], acidity_score=99),) + SEED_PRODUCTS[1:]
    with pytest.raises(IntegrityError):
        with clean_test_session.begin_nested():
            seed_database(clean_test_session, products=bad_products)

    assert clean_test_session.scalar(select(func.count()).select_from(Category)) == 0
    assert clean_test_session.scalar(select(func.count()).select_from(Product)) == 0


def test_seed_cli_requires_explicit_target_db() -> None:
    with pytest.raises(ValueError):
        run_seed_for_target("production")

    with pytest.raises(SystemExit):
        _parse_args([])
