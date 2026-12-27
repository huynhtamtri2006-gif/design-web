"""Bộ kiểm thử tự động toàn diện cho Product REST API (`/api/v1/categories`, `/api/v1/products*`).

Nguyên tắc an toàn:
- Chỉ chạy trên database kiểm thử `tiem_ngay_xua_test` qua `get_test_database_url()`,
  khẳng định `current_database() == 'tiem_ngay_xua_test'` (không bao giờ fallback sang DB chính).
- Mọi bài test có tạo/cập nhật dữ liệu thử nghiệm (inactive product/variant, đo N+1 với 8 sản phẩm)
  đều chạy trong transaction ngoài và tự ROLLBACK sạch sau khi kết thúc.
"""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
import sys

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import event, text
from sqlalchemy.orm import Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.db.session import create_db_engine, get_db
from app.main import create_app
from app.models import (
    Product,
    ProductGrindOption,
    ProductOrigin,
    ProductVariant,
)
from scripts.seed_data import SEED_CATEGORIES, SEED_PRODUCTS, SEED_PRODUCT_VARIANTS


@pytest.fixture(scope="module")
def test_engine():
    """Engine trỏ đích danh `tiem_ngay_xua_test` với xác minh tên DB thực tế."""
    url = get_settings().get_test_database_url()
    engine = create_db_engine(url)
    with engine.connect() as conn:
        actual_db = str(conn.execute(text("SELECT current_database();")).scalar_one())
        assert actual_db == "tiem_ngay_xua_test", (
            f"Từ chối chạy test Product API trên '{actual_db}' (bắt buộc 'tiem_ngay_xua_test')."
        )
    try:
        yield engine
    finally:
        engine.dispose()


@pytest.fixture(scope="module")
def api_client(test_engine) -> Generator[TestClient, None, None]:
    """FastAPI TestClient gắn dependency override `get_db` sang `tiem_ngay_xua_test`."""
    factory = sessionmaker(
        bind=test_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        db = factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client


@pytest.fixture()
def isolated_client_and_session(
    test_engine,
) -> Generator[tuple[TestClient, Session], None, None]:
    """Client + Session chạy chung trong 1 outer transaction tự ROLLBACK sau mỗi test."""
    connection = test_engine.connect()
    outer_tx = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client, session
    finally:
        session.close()
        outer_tx.rollback()
        connection.close()


# ==============================================================================
# A. Categories API (`GET /api/v1/categories`)
# ==============================================================================


def test_categories_returns_4_ordered_items_matching_frontend_contract(
    api_client: TestClient,
) -> None:
    res = api_client.get("/api/v1/categories")
    assert res.status_code == 200

    body = res.json()
    assert isinstance(body, list)
    assert len(body) == 4
    assert [c["id"] for c in body] == [c["id"] for c in SEED_CATEGORIES]
    assert [c["slug"] for c in body] == [c["slug"] for c in SEED_CATEGORIES]

    expected_keys = {"id", "slug", "name", "formatLabel", "shortDescription", "recommendedFor"}
    for item, seed in zip(body, SEED_CATEGORIES, strict=True):
        assert set(item.keys()) == expected_keys
        assert item["name"] == seed["name"]
        assert item["formatLabel"] == seed["format_label"]
        assert item["shortDescription"] == seed["short_description"]
        assert item["recommendedFor"] == seed["recommended_for"]


# ==============================================================================
# B. Products API (`GET /api/v1/products`)
# ==============================================================================


def test_products_default_returns_8_products_18_variants_matching_seed(
    api_client: TestClient,
) -> None:
    res = api_client.get("/api/v1/products")
    assert res.status_code == 200

    payload = res.json()
    assert set(payload.keys()) == {"items", "total"}
    assert payload["total"] == 8
    items = payload["items"]
    assert [p["id"] for p in items] == [101, 102, 103, 104, 105, 106, 107, 108]

    # Kiểm tra tổng đúng 18 biến thể khớp ID, SKU, weightGrams, price, stockQuantity
    all_variants = [v for p in items for v in p["variants"]]
    assert len(all_variants) == 18
    by_id = {v["id"]: v for v in all_variants}
    for seed_v in SEED_PRODUCT_VARIANTS:
        got = by_id[seed_v["id"]]
        assert got["sku"] == seed_v["sku"]
        assert got["weightGrams"] == seed_v["weight_grams"]
        assert got["price"] == seed_v["price_vnd"]
        assert got["stockQuantity"] == seed_v["stock_quantity"]

    # Mỗi sản phẩm có đúng 1 độ xay mặc định và biến thể sắp theo trọng lượng tăng dần
    for product in items:
        weights = [v["weightGrams"] for v in product["variants"]]
        assert weights == sorted(weights)
        defaults = [g for g in product["grindOptions"] if g["isDefault"]]
        assert len(defaults) == 1
        assert isinstance(defaults[0]["id"], str)

    # Xác minh 4 sản phẩm mới (105..108) đúng định dạng nguyên hạt, độ xay mặc định whole_bean & điểm cảm quan
    expected_new_scores = {
        105: (5, 1, 2, ["son-la"], ["pour_over"]),
        106: (1, 5, 5, ["dak-lak"], ["phin"]),
        107: (3, 2, 3, ["khe-sanh"], ["espresso", "pour_over"]),
        108: (2, 3, 4, ["dak-lak", "son-la"], ["espresso", "phin"]),
    }
    for pid, (acid, bitter, body, origins, brews) in expected_new_scores.items():
        prod = next(p for p in items if p["id"] == pid)
        assert prod["format"] == "whole_bean"
        assert prod["acidityScore"] == acid
        assert prod["bitternessScore"] == bitter
        assert prod["bodyScore"] == body
        assert prod["originCodes"] == origins
        assert prod["recommendedBrews"] == brews
        assert prod["isOutOfStock"] is False
        default_grind = next(g for g in prod["grindOptions"] if g["isDefault"])
        assert default_grind["id"] == "whole_bean"

    # Sản phẩm 104 (Arabica Khe Sanh sơ chế mật) vẫn xuất hiện khi stock=all và đánh dấu hết hàng
    khe_sanh = next(p for p in items if p["id"] == 104)
    assert khe_sanh["isOutOfStock"] is True
    assert all(v["stockQuantity"] == 0 for v in khe_sanh["variants"])


@pytest.mark.parametrize(
    ("params", "expected_ids"),
    [
        # Lọc vùng trồng (bao gồm 2 dòng phối trộn 103, 108 ở cả Sơn La lẫn Đắk Lắk — không nhân dòng)
        ({"origin": "buon-ma-thuot"}, [101]),
        ({"origin": "cau-dat"}, [102]),
        ({"origin": "son-la"}, [103, 105, 108]),
        ({"origin": "dak-lak"}, [103, 106, 108]),
        ({"origin": "khe-sanh"}, [104, 107]),
        # Lọc loại hạt
        ({"bean": "robusta"}, [101, 106]),
        ({"bean": "arabica"}, [102, 104, 105, 107]),
        ({"bean": "blend"}, [103, 108]),
        # Lọc dạng cà phê
        ({"format": "whole_bean"}, [102, 105, 106, 107, 108]),
        ({"format": "ground"}, [101, 103, 104]),
        # Lọc mức rang
        ({"roast": "light"}, [104, 105]),
        ({"roast": "medium"}, [102, 103, 107, 108]),
        ({"roast": "dark"}, [101, 106]),
        # Lọc kiểu pha
        ({"brew": "phin"}, [101, 103, 106, 108]),
        ({"brew": "espresso"}, [101, 103, 107, 108]),
        ({"brew": "pour_over"}, [102, 104, 105, 107]),
        ({"brew": "cold_brew"}, [102, 104]),
        # Lọc tồn kho & nổi bật
        ({"stock": "in_stock"}, [101, 102, 103, 105, 106, 107, 108]),
        ({"featured": "true"}, [101, 102, 103, 104, 105, 106, 107, 108]),
        ({"featured": "false"}, []),
        # Luật lọc danh mục N9 của Frontend
        ({"category": "ca-phe-hat"}, [102, 105, 106, 107, 108]),
        ({"category": "rang-xay-pha-phin"}, [101, 103, 106, 108]),
        ({"category": "rang-xay-pha-may"}, [101, 103, 107, 108]),
        ({"category": "rang-xay-pour-over"}, [102, 104, 105, 107]),
        # Lọc kết hợp đa tiêu chí & kết quả rỗng
        ({"bean": "arabica", "stock": "in_stock"}, [102, 105, 107]),
        ({"brew": "phin", "roast": "medium"}, [103, 108]),
        ({"origin": "son-la", "brew": "espresso", "stock": "in_stock"}, [103, 108]),
        ({"origin": "khe-sanh", "roast": "medium", "stock": "in_stock"}, [107]),
        ({"bean": "robusta", "roast": "light"}, []),
    ],
)
def test_products_filters_individual_combined_n9_and_empty(
    api_client: TestClient,
    params: dict[str, str],
    expected_ids: list[int],
) -> None:
    res = api_client.get("/api/v1/products", params=params)
    assert res.status_code == 200
    payload = res.json()
    ids = [p["id"] for p in payload["items"]]
    assert ids == expected_ids
    assert payload["total"] == len(expected_ids)
    # Bảo đảm không có bản ghi sản phẩm nào bị nhân bản
    assert len(ids) == len(set(ids))


@pytest.mark.parametrize(
    ("query", "expected_ids"),
    [
        ("Mật ong", [104]),
        ("mật ong", [104]),
        ("CẦU ĐẤT", [102]),
        ("Nguyên hạt", [102, 105, 106, 107, 108]),
        ("Phin", [101, 103, 106, 108]),
        ("cold brew", [102, 104]),
        ("pour-over", [102, 104, 105, 107]),
        ("Sơn La", [103, 105, 108]),
        ("50/50", [108]),
        ("Đắk Lắk", [101, 103, 106, 108]),
        # Ký tự đặc biệt LIKE/ILIKE phải được escape an toàn, không khớp wildcard bừa
        ("%%", []),
        ("___", []),
        ("\\", []),
        ("không-khớp-gì-hết", []),
    ],
)
def test_products_search_vietnamese_case_insensitive_and_escaped_wildcards(
    api_client: TestClient,
    query: str,
    expected_ids: list[int],
) -> None:
    res = api_client.get("/api/v1/products", params={"q": query})
    assert res.status_code == 200
    payload = res.json()
    assert [p["id"] for p in payload["items"]] == expected_ids
    assert payload["total"] == len(expected_ids)


def test_products_sorting_and_pagination_preserve_total_before_slicing(
    api_client: TestClient,
) -> None:
    asc_res = api_client.get("/api/v1/products", params={"sort": "price_asc"})
    assert asc_res.status_code == 200
    asc_items = asc_res.json()["items"]
    assert [(p["id"], p["lowestPrice"]) for p in asc_items] == [
        (101, 145000),
        (106, 150000),
        (103, 165000),
        (108, 170000),
        (105, 175000),
        (102, 185000),
        (107, 190000),
        (104, 195000),
    ]

    desc_res = api_client.get("/api/v1/products", params={"sort": "price_desc"})
    assert desc_res.status_code == 200
    desc_items = desc_res.json()["items"]
    assert [(p["id"], p["lowestPrice"]) for p in desc_items] == [
        (104, 195000),
        (107, 190000),
        (102, 185000),
        (105, 175000),
        (108, 170000),
        (103, 165000),
        (106, 150000),
        (101, 145000),
    ]

    page_res = api_client.get(
        "/api/v1/products",
        params={"sort": "price_asc", "limit": 3, "offset": 2},
    )
    assert page_res.status_code == 200
    page_body = page_res.json()
    assert page_body["total"] == 8
    assert [p["id"] for p in page_body["items"]] == [103, 108, 105]

    beyond_res = api_client.get("/api/v1/products", params={"limit": 2, "offset": 20})
    assert beyond_res.status_code == 200
    assert beyond_res.json() == {"items": [], "total": 8}


def test_products_hide_inactive_product_inactive_variant_and_zero_active_variant_product(
    isolated_client_and_session: tuple[TestClient, Session],
) -> None:
    client, db = isolated_client_and_session

    # 1. Sản phẩm is_active = FALSE (ẩn hoàn toàn khỏi list, detail 404, related)
    inactive_prod = Product(
        category_id=1,
        slug="test-inactive-coffee",
        name="Cà phê đã ngừng bán",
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
        short_description="Test inactive product.",
        image_url="/images/beans-arabica-caudat.webp",
        image_alt="Alt",
        image_caption="Caption",
        is_featured=True,
        is_active=False,
    )
    db.add(inactive_prod)
    db.flush()
    db.add(
        ProductVariant(
            product_id=inactive_prod.id,
            sku="TNX-INACT-250",
            weight_grams=250,
            price_vnd=100000,
            stock_quantity=5,
            is_active=True,
        )
    )

    # 2. Sản phẩm is_active = TRUE nhưng KHÔNG có biến thể active nào -> phải ẩn nhất quán
    no_active_var_prod = Product(
        category_id=1,
        slug="test-zero-active-variants",
        name="Cà phê chưa mở biến thể",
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
        short_description="Test product with only inactive variant.",
        image_url="/images/beans-arabica-caudat.webp",
        image_alt="Alt",
        image_caption="Caption",
        is_featured=False,
        is_active=True,
    )
    db.add(no_active_var_prod)
    db.flush()
    db.add(
        ProductVariant(
            product_id=no_active_var_prod.id,
            sku="TNX-NOACTV-250",
            weight_grams=250,
            price_vnd=90000,
            stock_quantity=5,
            is_active=False,
        )
    )

    # 3. Vô hiệu hóa biến thể rẻ nhất 250g (145.000đ) của sản phẩm 101 -> lowestPrice phải lên 275.000đ
    var_1011 = db.get(ProductVariant, 1011)
    assert var_1011 is not None
    var_1011.is_active = False
    db.flush()

    list_res = client.get("/api/v1/products")
    assert list_res.status_code == 200
    body = list_res.json()
    returned_ids = [p["id"] for p in body["items"]]
    assert returned_ids == [101, 102, 103, 104, 105, 106, 107, 108]
    assert inactive_prod.id not in returned_ids
    assert no_active_var_prod.id not in returned_ids

    bmt = next(p for p in body["items"] if p["id"] == 101)
    assert [v["id"] for v in bmt["variants"]] == [1012, 1013]
    assert bmt["lowestPrice"] == 275000

    # Detail của cả 2 sản phẩm không đủ điều kiện đều trả 404
    assert client.get("/api/v1/products/test-inactive-coffee").status_code == 404
    assert client.get("/api/v1/products/test-zero-active-variants").status_code == 404


@pytest.mark.parametrize(
    "params",
    [
        {"origin": "ha-noi"},
        {"bean": "liberica"},
        {"format": "capsule"},
        {"roast": "extra_dark"},
        {"brew": "syphon"},
        {"stock": "out_of_stock"},
        {"sort": "newest"},
        {"category": "tra-sua"},
        {"limit": 0},
        {"limit": 51},
        {"offset": -1},
        {"q": "a" * 121},
    ],
)
def test_products_invalid_query_params_return_422(
    api_client: TestClient,
    params: dict[str, object],
) -> None:
    res = api_client.get("/api/v1/products", params=params)
    assert res.status_code == 422


# ==============================================================================
# C. Product Detail API (`GET /api/v1/products/{slug}`)
# ==============================================================================


def test_product_detail_valid_404_and_422(api_client: TestClient) -> None:
    res = api_client.get("/api/v1/products/phoi-tron-ngay-xua-son-la-dak-lak")
    assert res.status_code == 200
    p = res.json()

    expected_fields = {
        "id",
        "slug",
        "name",
        "categorySlug",
        "format",
        "origin",
        "originCodes",
        "beanCategory",
        "beanType",
        "processMethod",
        "roastLevel",
        "roastLabel",
        "acidityScore",
        "bitternessScore",
        "bodyScore",
        "flavorNotes",
        "recommendedBrews",
        "shortDescription",
        "imageUrl",
        "imageAlt",
        "imageCaption",
        "imageWidth",
        "imageHeight",
        "isFeatured",
        "badgeText",
        "lowestPrice",
        "isOutOfStock",
        "variants",
        "grindOptions",
    }
    assert set(p.keys()) == expected_fields
    assert p["id"] == 103
    assert p["origin"] == "Đắk Lắk & Sơn La"
    assert p["originCodes"] == ["dak-lak", "son-la"]
    assert p["recommendedBrews"] == ["espresso", "phin"]
    assert p["lowestPrice"] == 165000
    assert p["isOutOfStock"] is False

    # Không lộ trường nội bộ DB hay mật khẩu
    for forbidden in ("created_at", "updated_at", "createdAt", "price_vnd", "password"):
        assert forbidden not in p

    # Xác minh chi tiết cho cả 4 sản phẩm mới (105..108)
    for slug, expected_id, expected_price in [
        ("arabica-son-la-rang-sang", 105, 175000),
        ("robusta-dak-lak-rang-dam", 106, 150000),
        ("arabica-khe-sanh-rang-vua", 107, 190000),
        ("robusta-arabica-blend-50-50", 108, 170000),
    ]:
        detail_res = api_client.get(f"/api/v1/products/{slug}")
        assert detail_res.status_code == 200
        detail_body = detail_res.json()
        assert detail_body["id"] == expected_id
        assert detail_body["lowestPrice"] == expected_price
        assert len(detail_body["variants"]) == 2

    # Slug không tồn tại -> 404
    not_found = api_client.get("/api/v1/products/slug-khong-ton-tai")
    assert not_found.status_code == 404
    assert "detail" in not_found.json()

    # Slug sai định dạng -> 422
    invalid_slug = api_client.get("/api/v1/products/INVALID_SLUG!")
    assert invalid_slug.status_code == 422


# ==============================================================================
# D. Related Products API (`GET /api/v1/products/{slug}/related`)
# ==============================================================================


def test_related_products_scoring_order_limit_and_errors(api_client: TestClient) -> None:
    # Robusta BMT (101: phin, espresso, buon-ma-thuot, dark):
    # - 103: +4 (phin+espresso) +1 (in_stock) = 5
    # - 108: +4 (phin+espresso) +1 (in_stock) = 5
    # - 106: +2 (phin) +1 (dark) +1 (in_stock) = 4
    # - 107: +2 (espresso) +1 (in_stock) = 3
    res_101 = api_client.get("/api/v1/products/robusta-buon-ma-thuot-rang-moc/related")
    assert res_101.status_code == 200
    related_101 = res_101.json()
    assert [p["id"] for p in related_101] == [103, 108, 106]
    assert all(p["id"] != 101 for p in related_101)

    # Arabica Cầu Đất (102: pour_over, cold_brew, cau-dat, medium):
    # - 104: +4 (pour_over+cold_brew) = 4
    # - 107: +2 (pour_over) +1 (medium) +1 (in_stock) = 4
    # - 105: +2 (pour_over) +1 (in_stock) = 3
    # - 103: +1 (medium) +1 (in_stock) = 2
    # - 108: +1 (medium) +1 (in_stock) = 2
    # - 101: +1 (in_stock) = 1
    res_102 = api_client.get("/api/v1/products/arabica-cau-dat-da-lat/related", params={"limit": 2})
    assert res_102.status_code == 200
    assert [p["id"] for p in res_102.json()] == [104, 107]

    # Xác minh biên hợp lệ theo API Contract (limit 1–6) trên danh mục 8 sản phẩm
    res_limit_1 = api_client.get("/api/v1/products/arabica-cau-dat-da-lat/related", params={"limit": 1})
    assert res_limit_1.status_code == 200
    assert [p["id"] for p in res_limit_1.json()] == [104]

    res_limit_6 = api_client.get("/api/v1/products/arabica-cau-dat-da-lat/related", params={"limit": 6})
    assert res_limit_6.status_code == 200
    assert [p["id"] for p in res_limit_6.json()] == [104, 107, 105, 103, 108, 101]

    # Slug không tồn tại -> 404; limit sai biên (ngoài 1–6) -> 422
    assert api_client.get("/api/v1/products/khong-ton-tai/related").status_code == 404
    assert (
        api_client.get("/api/v1/products/arabica-cau-dat-da-lat/related", params={"limit": 0}).status_code
        == 422
    )
    assert (
        api_client.get("/api/v1/products/arabica-cau-dat-da-lat/related", params={"limit": 7}).status_code
        == 422
    )


# ==============================================================================
# E. Query Performance & N+1 Proof (SQLAlchemy event listener)
# ==============================================================================


def test_products_endpoint_has_constant_query_count_no_n_plus_1(
    isolated_client_and_session: tuple[TestClient, Session],
) -> None:
    client, db = isolated_client_and_session
    engine = db.get_bind()

    executed_sql: list[str] = []

    def _on_before_execute(_conn, _cursor, statement, _params, _context, _executemany) -> None:
        if statement.lstrip().upper().startswith("SELECT"):
            executed_sql.append(statement)

    event.listen(engine, "before_cursor_execute", _on_before_execute)
    try:
        # 1. Đo số câu SELECT khi có 8 sản phẩm (dữ liệu Seed hiện tại)
        executed_sql.clear()
        res_8 = client.get("/api/v1/products")
        assert res_8.status_code == 200
        assert res_8.json()["total"] == 8
        query_count_with_8 = len(executed_sql)

        # 2. Thêm tạm 4 sản phẩm mới (mỗi sản phẩm có biến thể, độ xay, đa vùng trồng) -> tổng 12 sản phẩm
        for idx in range(4):
            base_seed = SEED_PRODUCTS[idx]
            extra_prod = Product(
                category_id=base_seed["category_id"],
                slug=f"nplus1-test-coffee-{idx}",
                name=f"Cà phê kiểm thử N+1 #{idx}",
                format=base_seed["format"],
                origin_label=base_seed["origin_label"],
                bean_category=base_seed["bean_category"],
                bean_type_label=base_seed["bean_type_label"],
                process_method=base_seed["process_method"],
                roast_level=base_seed["roast_level"],
                roast_label=base_seed["roast_label"],
                acidity_score=base_seed["acidity_score"],
                bitterness_score=base_seed["bitterness_score"],
                body_score=base_seed["body_score"],
                flavor_notes=list(base_seed["flavor_notes"]),
                short_description="Kiểm thử query count không tăng tuyến tính với selectinload.",
                image_url=base_seed["image_url"],
                image_alt=base_seed["image_alt"],
                image_caption=base_seed["image_caption"],
                is_featured=False,
                is_active=True,
            )
            db.add(extra_prod)
            db.flush()
            db.add_all(
                [
                    ProductVariant(
                        product_id=extra_prod.id,
                        sku=f"TNX-NP1-{idx}-250",
                        weight_grams=250,
                        price_vnd=150000 + idx * 10000,
                        stock_quantity=5,
                        is_active=True,
                    ),
                    ProductVariant(
                        product_id=extra_prod.id,
                        sku=f"TNX-NP1-{idx}-500",
                        weight_grams=500,
                        price_vnd=290000 + idx * 10000,
                        stock_quantity=3,
                        is_active=True,
                    ),
                    ProductGrindOption(
                        product_id=extra_prod.id,
                        grind_option_id=2,
                        is_default=True,
                        sort_order=1,
                    ),
                    ProductGrindOption(
                        product_id=extra_prod.id,
                        grind_option_id=3,
                        is_default=False,
                        sort_order=2,
                    ),
                    ProductOrigin(product_id=extra_prod.id, origin_code="son-la"),
                    ProductOrigin(product_id=extra_prod.id, origin_code="dak-lak"),
                ]
            )
        db.flush()
        db.expire_all()

        # 3. Đo lại số câu SELECT khi số sản phẩm tăng từ 8 -> 12
        executed_sql.clear()
        res_12 = client.get("/api/v1/products")
        assert res_12.status_code == 200
        assert res_12.json()["total"] == 12
        assert len(res_12.json()["items"]) == 12
        query_count_with_12 = len(executed_sql)
    finally:
        event.remove(engine, "before_cursor_execute", _on_before_execute)

    # Xác minh thực nghiệm không phát sinh N+1 tuyến tính giữa 8 và 12 sản phẩm
    assert query_count_with_8 > 0
    assert query_count_with_12 == query_count_with_8
