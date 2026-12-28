"""Kiểm thử chức năng cơ bản cho Order Service & 4 Order REST API (Giai đoạn 4D.2).

Nguyên tắc an toàn & cô lập dữ liệu:
- Chỉ chạy trên database kiểm thử `tiem_ngay_xua_test` qua `get_test_database_url()`,
  khẳng định `current_database() == 'tiem_ngay_xua_test'` (KHÔNG BAO GIỜ chạm `tiem_ngay_xua`).
- Dùng giao dịch PostgreSQL thật (`COMMIT`, `ROLLBACK`, `FOR UPDATE`, `ON DELETE CASCADE`)
  và luôn dọn sạch `orders` + khôi phục nguyên trạng `product_variants`/`products` từ `SEED_*`
  sau mỗi bài kiểm thử để không để lại đơn hàng hay sai lệch tồn kho.
"""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
import secrets
import sys
import uuid

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import delete, event, func, select, text, update
from sqlalchemy.orm import Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.core.security import generate_demo_order_code, hash_guest_token
from app.db.session import create_db_engine, get_db
from app.main import create_app
from app.models.order import Order, OrderItem
from app.models.product import Product, ProductVariant
from app.schemas.order import OrderCreateIn
from app.services import order_service
from scripts.seed_data import SEED_PRODUCTS, SEED_PRODUCT_VARIANTS


def _new_guest_token() -> str:
    return secrets.token_hex(32)


def _new_idem_key() -> str:
    return str(uuid.uuid4())


def _restore_test_database_baseline(factory: sessionmaker[Session]) -> None:
    """Dọn sạch toàn bộ đơn hàng kiểm thử và khôi phục chính xác dữ liệu seed gốc."""
    with factory() as session:
        session.execute(delete(Order))
        for variant_seed in SEED_PRODUCT_VARIANTS:
            session.execute(
                update(ProductVariant)
                .where(ProductVariant.id == variant_seed["id"])
                .values(
                    price_vnd=variant_seed["price_vnd"],
                    stock_quantity=variant_seed["stock_quantity"],
                    is_active=variant_seed["is_active"],
                )
            )
        for product_seed in SEED_PRODUCTS:
            session.execute(
                update(Product)
                .where(Product.id == product_seed["id"])
                .values(
                    name=product_seed["name"],
                    is_active=product_seed["is_active"],
                )
            )
        session.commit()


@pytest.fixture(scope="module")
def order_test_session_factory():
    """Sessionmaker trỏ đích danh `tiem_ngay_xua_test` với xác minh DB thực tế."""
    url = get_settings().get_test_database_url()
    engine = create_db_engine(url)
    with engine.connect() as conn:
        actual_db = str(conn.execute(text("SELECT current_database();")).scalar_one())
        assert actual_db == "tiem_ngay_xua_test", (
            f"Từ chối chạy test Order API trên '{actual_db}' (bắt buộc 'tiem_ngay_xua_test')."
        )
    factory = sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    try:
        yield factory
    finally:
        _restore_test_database_baseline(factory)
        engine.dispose()


@pytest.fixture()
def order_client(
    order_test_session_factory: sessionmaker[Session],
) -> Generator[tuple[TestClient, sessionmaker[Session]], None, None]:
    """FastAPI TestClient sạch (reset rate limiter & baseline DB trước/sau mỗi test)."""
    _restore_test_database_baseline(order_test_session_factory)
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        db = order_test_session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client, order_test_session_factory
    finally:
        app.state.order_rate_limiter.reset()
        _restore_test_database_baseline(order_test_session_factory)


# ---------------------------------------------------------------------------
# 1–4. Tạo đơn hợp lệ (201), tính giá từ DB, lưu orders/order_items, trừ tồn kho
# ---------------------------------------------------------------------------


def test_create_order_returns_201_uses_db_prices_persists_rows_and_deducts_stock(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token = _new_guest_token()
    idem_key = _new_idem_key()

    # Gửi 2 dòng trùng (1011, phin) để xác minh gộp dòng: 1 + 2 = 3 gói * 145.000 = 435.000₫
    res = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
        json={
            "items": [
                {"variantId": 1011, "grindCode": "phin", "quantity": 1},
                {"variantId": 1011, "grindCode": "phin", "quantity": 2},
            ],
            "paymentMethod": "cod_simulated",
        },
    )

    assert res.status_code == 201
    assert "idempotent-replayed" not in {k.lower() for k in res.headers.keys()}
    body = res.json()
    assert body["replayed"] is False

    order = body["order"]
    assert order["orderCode"].startswith("TNX-DEMO-")
    assert order["isSimulated"] is True
    assert order["status"] == "cho_xac_nhan_demo"
    assert order["paymentMethod"] == "cod_simulated"
    assert order["totalItems"] == 3
    assert order["subtotalAmount"] == 435000
    assert order["shippingFee"] == 0
    assert order["totalAmount"] == 435000
    assert len(order["items"]) == 1

    item = order["items"][0]
    assert item["productId"] == 101
    assert item["productSlug"] == "robusta-buon-ma-thuot-rang-moc"
    assert item["productName"] == "Robusta Buôn Ma Thuột"
    assert item["variantId"] == 1011
    assert item["sku"] == "TNX-BMT-250"
    assert item["weightGrams"] == 250
    assert item["grindId"] == "phin"
    assert item["quantity"] == 3
    assert item["unitPrice"] == 145000
    assert item["lineTotal"] == 435000

    # Không lộ trường nội bộ
    for forbidden in ("guest_session_hash", "idempotency_key", "request_fingerprint"):
        assert forbidden not in order

    # Xác minh trực tiếp trong PostgreSQL `tiem_ngay_xua_test`
    with factory() as session:
        variant = session.get(ProductVariant, 1011)
        assert variant is not None
        assert variant.stock_quantity == 15  # 18 - 3 = 15

        db_orders = session.scalars(select(Order)).all()
        assert len(db_orders) == 1
        assert db_orders[0].guest_session_hash == hash_guest_token(token)
        assert db_orders[0].subtotal_vnd == 435000

        db_items = session.scalars(select(OrderItem)).all()
        assert len(db_items) == 1
        assert db_items[0].quantity == 3
        assert db_items[0].line_total_vnd == 435000


def test_order_snapshot_remains_immutable_after_catalog_price_and_name_change(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token = _new_guest_token()

    create_res = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 2}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert create_res.status_code == 201
    order_code = create_res.json()["order"]["orderCode"]

    # Đổi giá biến thể và tên sản phẩm sau khi đặt đơn
    with factory() as session:
        session.execute(
            update(ProductVariant).where(ProductVariant.id == 1011).values(price_vnd=999000)
        )
        session.execute(
            update(Product).where(Product.id == 101).values(name="Tên mới sau khi đổi")
        )
        session.commit()

    detail_res = client.get(
        f"/api/v1/orders/{order_code}",
        headers={"X-Guest-Token": token},
    )
    assert detail_res.status_code == 200
    saved = detail_res.json()
    assert saved["subtotalAmount"] == 290000
    assert saved["items"][0]["productName"] == "Robusta Buôn Ma Thuột"
    assert saved["items"][0]["unitPrice"] == 145000
    assert saved["items"][0]["lineTotal"] == 290000


# ---------------------------------------------------------------------------
# 5–6. Cộng dồn tồn kho chéo độ xay & Thiếu kho trả 409 + Rollback
# ---------------------------------------------------------------------------


def test_cross_grind_stock_deduction_aggregates_total_for_same_variant(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token = _new_guest_token()

    # Variant 1011 (stock=18): 3 gói phin + 4 gói espresso => tổng trừ 7 => còn 11
    res = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [
                {"variantId": 1011, "grindCode": "phin", "quantity": 3},
                {"variantId": 1011, "grindCode": "espresso", "quantity": 4},
            ],
            "paymentMethod": "cod_simulated",
        },
    )

    assert res.status_code == 201
    order = res.json()["order"]
    assert order["totalItems"] == 7
    assert order["subtotalAmount"] == 7 * 145000
    assert len(order["items"]) == 2

    with factory() as session:
        variant = session.get(ProductVariant, 1011)
        assert variant is not None
        assert variant.stock_quantity == 11  # 18 - (3 + 4)


def test_insufficient_stock_including_cross_grind_returns_409_and_rolls_back(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token = _new_guest_token()

    # Variant 1013 chỉ còn 4 gói: đặt 3 phin + 2 espresso = 5 > 4 (dù từng dòng đều <= 4!)
    # Kèm variant 1011 (stock=18) để chứng minh toàn bộ transaction đều ROLLBACK sạch.
    res = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [
                {"variantId": 1011, "grindCode": "phin", "quantity": 2},
                {"variantId": 1013, "grindCode": "phin", "quantity": 3},
                {"variantId": 1013, "grindCode": "espresso", "quantity": 2},
            ],
            "paymentMethod": "cod_simulated",
        },
    )

    assert res.status_code == 409
    assert "detail" in res.json()

    with factory() as session:
        v1011 = session.get(ProductVariant, 1011)
        v1013 = session.get(ProductVariant, 1013)
        assert v1011 is not None and v1011.stock_quantity == 18
        assert v1013 is not None and v1013.stock_quantity == 4
        assert session.scalar(select(func.count(Order.id))) == 0
        assert session.scalar(select(func.count(OrderItem.id))) == 0


def test_out_of_stock_inactive_and_unsupported_grind_return_expected_status(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token = _new_guest_token()

    # 1. Sản phẩm 1041 đã hết hàng (stock_quantity = 0) -> 409
    res_oos = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1041, "grindCode": "pour_over", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert res_oos.status_code == 409

    # 2. Độ xay không hỗ trợ cho sản phẩm 101 (Robusta BMT không có pour_over) -> 422
    res_bad_grind = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1011, "grindCode": "pour_over", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert res_bad_grind.status_code == 422

    # 3. Biến thể ngừng bán (is_active = FALSE) -> 409
    with factory() as session:
        session.execute(
            update(ProductVariant).where(ProductVariant.id == 1012).values(is_active=False)
        )
        session.commit()

    res_inactive = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1012, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert res_inactive.status_code == 409


# ---------------------------------------------------------------------------
# 7–8. Idempotency Replay (200 + không trừ kho lần 2) & Conflict (409)
# ---------------------------------------------------------------------------


def test_idempotency_replay_returns_200_and_does_not_deduct_stock_twice(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token = _new_guest_token()
    idem_key = _new_idem_key()

    # Đặt hết toàn bộ 4 gói tồn kho của variant 1013 (stock 4 -> 0)
    res_first = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
        json={
            "items": [
                {"variantId": 1013, "grindCode": "phin", "quantity": 2},
                {"variantId": 1013, "grindCode": "espresso", "quantity": 2},
            ],
            "paymentMethod": "cod_simulated",
        },
    )
    assert res_first.status_code == 201
    first_order = res_first.json()["order"]

    # Retry bằng đúng (X-Guest-Token, Idempotency-Key) nhưng đảo thứ tự dòng (cùng fingerprint):
    # Dù stock hiện bằng 0, server PHẢI replay đơn đã tạo (200 OK), KHÔNG báo nhầm hết hàng!
    res_replay = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
        json={
            "items": [
                {"variantId": 1013, "grindCode": "espresso", "quantity": 2},
                {"variantId": 1013, "grindCode": "phin", "quantity": 2},
            ],
            "paymentMethod": "cod_simulated",
        },
    )

    assert res_replay.status_code == 200
    assert res_replay.headers.get("Idempotent-Replayed") == "true"
    assert res_replay.json()["replayed"] is True
    assert res_replay.json()["order"] == first_order

    with factory() as session:
        v1013 = session.get(ProductVariant, 1013)
        assert v1013 is not None and v1013.stock_quantity == 0
        assert session.scalar(select(func.count(Order.id))) == 1


def test_idempotency_same_key_different_payload_returns_409(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token = _new_guest_token()
    idem_key = _new_idem_key()

    res_1 = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert res_1.status_code == 201

    res_conflict = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 2}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert res_conflict.status_code == 409

    with factory() as session:
        v1011 = session.get(ProductVariant, 1011)
        assert v1011 is not None and v1011.stock_quantity == 17  # Chỉ trừ 1 gói từ đơn đầu
        assert session.scalar(select(func.count(Order.id))) == 1


def test_order_code_unique_collision_retries_cleanly_without_misclassifying_idempotency(
    order_test_session_factory: sessionmaker[Session],
) -> None:
    """Xung đột UNIQUE(order_code) phải rollback và retry sinh mã mới, KHÔNG báo Idempotency Conflict."""
    _restore_test_database_baseline(order_test_session_factory)
    try:
        token_a = _new_guest_token()
        token_b = _new_guest_token()
        colliding_code = "TNX-DEMO-20261228-COLLIDE1"
        fresh_code = generate_demo_order_code()

        payload = OrderCreateIn.model_validate(
            {
                "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
                "paymentMethod": "cod_simulated",
            }
        )

        with order_test_session_factory() as db_a:
            first = order_service.create_order(
                db_a,
                payload=payload,
                guest_session_hash=hash_guest_token(token_a),
                idempotency_key=_new_idem_key(),
                code_generator=lambda: colliding_code,
            )
            assert first.order.orderCode == colliding_code

        # Đơn B lần thử 1 sinh trùng `colliding_code`, lần thử 2 sinh `fresh_code` -> thành công!
        codes = iter([colliding_code, fresh_code])
        with order_test_session_factory() as db_b:
            second = order_service.create_order(
                db_b,
                payload=payload,
                guest_session_hash=hash_guest_token(token_b),
                idempotency_key=_new_idem_key(),
                code_generator=lambda: next(codes),
            )
            assert second.replayed is False
            assert second.order.orderCode == fresh_code

        with order_test_session_factory() as verify_db:
            v1011 = verify_db.get(ProductVariant, 1011)
            # Chỉ trừ đúng 2 gói (1 cho A, 1 cho B — lần thử bị trùng của B đã rollback sạch)
            assert v1011 is not None and v1011.stock_quantity == 16
            assert verify_db.scalar(select(func.count(Order.id))) == 2
    finally:
        _restore_test_database_baseline(order_test_session_factory)


# ---------------------------------------------------------------------------
# 9–12. Guest Token 401, Anti-IDOR 404, List Orders, Delete History (No Restock)
# ---------------------------------------------------------------------------


def test_invalid_or_missing_guest_token_returns_401_on_all_order_endpoints(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _factory = order_client
    bad_headers_list = [
        {},
        {"X-Guest-Token": ""},
        {"X-Guest-Token": "short-invalid-token"},
    ]

    for bad_headers in bad_headers_list:
        assert (
            client.post(
                "/api/v1/orders",
                headers={**bad_headers, "Idempotency-Key": _new_idem_key()},
                json={
                    "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
                    "paymentMethod": "cod_simulated",
                },
            ).status_code
            == 401
        )
        assert client.get("/api/v1/orders", headers=bad_headers).status_code == 401
        assert (
            client.get("/api/v1/orders/TNX-DEMO-20261228-AB12CD34", headers=bad_headers).status_code
            == 401
        )
        assert client.delete("/api/v1/orders", headers=bad_headers).status_code == 401


def test_guest_isolation_list_orders_detail_404_and_delete_without_restocking(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, factory = order_client
    token_a = _new_guest_token()
    token_b = _new_guest_token()

    # Khách A tạo 2 đơn (tổng 3 gói variant 1011), Khách B tạo 1 đơn (2 gói variant 1011)
    a1 = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token_a, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        },
    )
    a2 = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token_a, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1011, "grindCode": "espresso", "quantity": 2}],
            "paymentMethod": "cod_simulated",
        },
    )
    b1 = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token_b, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 2}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert a1.status_code == 201 and a2.status_code == 201 and b1.status_code == 201
    code_a1 = a1.json()["order"]["orderCode"]
    code_a2 = a2.json()["order"]["orderCode"]
    code_b1 = b1.json()["order"]["orderCode"]

    # Tồn kho sau 3 đơn: 18 - (1 + 2 + 2) = 13
    with factory() as session:
        assert session.get(ProductVariant, 1011).stock_quantity == 13  # type: ignore[union-attr]

    # Khách A chỉ thấy đúng 2 đơn của A (mặc định sort newest)
    list_a = client.get("/api/v1/orders", headers={"X-Guest-Token": token_a})
    assert list_a.status_code == 200
    assert list_a.json()["total"] == 2
    assert [o["orderCode"] for o in list_a.json()["items"]] == [code_a2, code_a1]

    # Sort oldest & tìm theo q (không phân biệt hoa/thường) & lọc status
    list_a_oldest = client.get(
        "/api/v1/orders",
        headers={"X-Guest-Token": token_a},
        params={"sort": "oldest", "status": "cho_xac_nhan_demo"},
    )
    assert [o["orderCode"] for o in list_a_oldest.json()["items"]] == [code_a1, code_a2]

    search_a = client.get(
        "/api/v1/orders",
        headers={"X-Guest-Token": token_a},
        params={"q": code_a1[-8:].lower()},
    )
    assert search_a.status_code == 200
    assert search_a.json()["total"] == 1
    assert search_a.json()["items"][0]["orderCode"] == code_a1

    # Anti-IDOR: Khách B đọc đơn của A -> 404 (đồng nhất với đơn không tồn tại)
    cross_read = client.get(f"/api/v1/orders/{code_a1}", headers={"X-Guest-Token": token_b})
    missing_read = client.get(
        "/api/v1/orders/TNX-DEMO-20261228-ZZZZZZZZ",
        headers={"X-Guest-Token": token_b},
    )
    assert cross_read.status_code == 404
    assert missing_read.status_code == 404
    assert cross_read.json() == missing_read.json()

    # Khách A xóa lịch sử -> deletedCount = 2, giữ nguyên đơn của B, KHÔNG hoàn tồn kho (vẫn 13)
    del_a = client.delete("/api/v1/orders", headers={"X-Guest-Token": token_a})
    assert del_a.status_code == 200
    assert del_a.json() == {"deletedCount": 2}

    assert client.get("/api/v1/orders", headers={"X-Guest-Token": token_a}).json() == {
        "items": [],
        "total": 0,
    }
    list_b_after = client.get("/api/v1/orders", headers={"X-Guest-Token": token_b})
    assert list_b_after.status_code == 200
    assert list_b_after.json()["total"] == 1
    assert list_b_after.json()["items"][0]["orderCode"] == code_b1

    with factory() as session:
        assert session.get(ProductVariant, 1011).stock_quantity == 13  # type: ignore[union-attr]
        assert session.scalar(select(func.count(Order.id))) == 1
        assert session.scalar(select(func.count(OrderItem.id))) == 1


# ---------------------------------------------------------------------------
# 13–15. Rate Limit (429), Body Size Limit (413), Safe Validation Errors (422)
# ---------------------------------------------------------------------------


def test_rate_limit_returns_429_with_retry_after_for_post_and_delete(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _factory = order_client
    token = _new_guest_token()

    # POST: 10 request hợp lệ (dùng sản phẩm 1011 tồn kho 18, mỗi đơn 1 gói -> 10 đơn)
    for _ in range(10):
        res = client.post(
            "/api/v1/orders",
            headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
            json={
                "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
                "paymentMethod": "cod_simulated",
            },
        )
        assert res.status_code == 201

    # Request POST thứ 11 -> 429 kèm Retry-After
    res_11 = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert res_11.status_code == 429
    assert int(res_11.headers["Retry-After"]) >= 1

    # DELETE độc lập: 5 lượt được phép, lượt thứ 6 -> 429 kèm Retry-After
    for _ in range(5):
        del_res = client.delete("/api/v1/orders", headers={"X-Guest-Token": token})
        assert del_res.status_code == 200

    del_6 = client.delete("/api/v1/orders", headers={"X-Guest-Token": token})
    assert del_6.status_code == 429
    assert int(del_6.headers["Retry-After"]) >= 1

    # Health & Product API không bị ảnh hưởng bởi Rate Limit của Order API
    assert client.get("/api/v1/health").status_code == 200
    assert client.get("/api/v1/products").status_code == 200


def test_request_body_exceeding_16384_bytes_returns_413(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _factory = order_client
    token = _new_guest_token()
    oversized_body = b"{" + (b" " * 16384) + b"}"  # 16.386 byte > 16.384 byte

    res = client.post(
        "/api/v1/orders",
        headers={
            "X-Guest-Token": token,
            "Idempotency-Key": _new_idem_key(),
            "Content-Type": "application/json",
        },
        content=oversized_body,
    )
    assert res.status_code == 413


def test_chunked_request_body_without_content_length_returns_413_and_stops_early(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    """Body vượt 16.384 byte KHÔNG có Content-Length trả 413 và ASGI `receive()` dừng đọc sớm."""
    import asyncio

    client, _factory = order_client
    token = _new_guest_token()

    # 1. Qua TestClient với luồng chunked (không có Content-Length) -> 413
    def chunked_oversized_stream():
        yield b"{" + b" " * 8192
        yield b" " * 8192
        yield b"}"

    res = client.post(
        "/api/v1/orders",
        headers={
            "X-Guest-Token": token,
            "Idempotency-Key": _new_idem_key(),
            "Content-Type": "application/json",
        },
        content=chunked_oversized_stream(),
    )
    assert res.status_code == 413

    # 2. Gọi trực tiếp ASGI `app(scope, receive, send)` KHÔNG gửi header `content-length`
    #    để chứng minh FastAPI/Orders Router dừng đọc ngay ở chunk thứ 2 (16.385 byte) và KHÔNG đọc chunk 100 KB.
    asgi_chunks = [
        {"type": "http.request", "body": b"{" + b" " * 8192, "more_body": True},
        {"type": "http.request", "body": b" " * 8192, "more_body": True},
        {"type": "http.request", "body": b" " * 100000, "more_body": False},
    ]
    receive_calls = 0
    response_status = 0

    async def fake_receive():
        nonlocal receive_calls
        idx = receive_calls
        receive_calls += 1
        return asgi_chunks[idx]

    async def fake_send(message):
        nonlocal response_status
        if message["type"] == "http.response.start":
            response_status = message["status"]

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": "/api/v1/orders",
        "raw_path": b"/api/v1/orders",
        "query_string": b"",
        "headers": [
            (b"host", b"127.0.0.1"),
            (b"content-type", b"application/json"),
            (b"x-guest-token", _new_guest_token().encode("ascii")),
            (b"idempotency-key", _new_idem_key().encode("ascii")),
        ],
        "client": ("127.0.0.1", 55000),
        "server": ("127.0.0.1", 8000),
    }

    asyncio.run(client.app(scope, fake_receive, fake_send))  # type: ignore[arg-type]
    assert response_status == 413
    # Dừng ngay ở chunk thứ 2 (8.193 + 8.192 = 16.385 byte > 16.384), KHÔNG gọi receive cho chunk 100 KB thứ 3!
    assert receive_calls == 2


def test_validation_error_never_leaks_pii_secrets_or_arbitrary_field_names(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _factory = order_client
    token = _new_guest_token()
    sensitive_phone = "0987654321"
    sensitive_email = "nguyenvana.secret@example.com"
    sensitive_custom_field = "my_secret_credit_card_field_999"

    res = client.post(
        "/api/v1/orders",
        headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
            "phone": sensitive_phone,
            "email": sensitive_email,
            sensitive_custom_field: "super-secret-value-xyz",
        },
    )

    assert res.status_code == 422
    raw_response = res.text
    assert token not in raw_response
    assert sensitive_phone not in raw_response
    assert sensitive_email not in raw_response
    assert sensitive_custom_field not in raw_response
    assert "super-secret-value-xyz" not in raw_response

    # Lỗi JSON cú pháp sai cũng không phản chiếu nội dung thô
    bad_json_res = client.post(
        "/api/v1/orders",
        headers={
            "X-Guest-Token": token,
            "Idempotency-Key": _new_idem_key(),
            "Content-Type": "application/json",
        },
        content=b'{"secret_token_raw_12345": broken_json',
    )
    assert bad_json_res.status_code == 422
    assert "secret_token_raw_12345" not in bad_json_res.text


def test_openapi_documents_order_endpoints_and_cors_exposes_order_headers(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _factory = order_client

    spec = client.get("/openapi.json").json()
    assert "/api/v1/orders" in spec["paths"]
    assert "/api/v1/orders/{order_code}" in spec["paths"]

    post_spec = spec["paths"]["/api/v1/orders"]["post"]
    req_schema = post_spec["requestBody"]["content"]["application/json"]["schema"]
    assert "$defs" not in req_schema
    assert "variantId" in req_schema["properties"]["items"]["items"]["properties"]
    assert "paymentMethod" in req_schema["properties"]
    assert {"200", "201", "401", "409", "413", "422", "429", "503"}.issubset(
        set(post_spec["responses"].keys())
    )

    # Kiểm tra CORS expose Idempotent-Replayed & Retry-After
    cors_res = client.get(
        "/api/v1/orders",
        headers={
            "Origin": "http://localhost:5173",
            "X-Guest-Token": _new_guest_token(),
        },
    )
    assert cors_res.status_code == 200
    exposed = cors_res.headers.get("access-control-expose-headers", "")
    assert "Idempotent-Replayed" in exposed
    assert "Retry-After" in exposed


def test_list_orders_uses_constant_select_count_without_n_plus_1(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    """Chứng minh `GET /api/v1/orders` dùng `selectinload` (3 SELECT cố định, không N+1)."""
    client, factory = order_client
    token = _new_guest_token()

    for _ in range(4):
        res = client.post(
            "/api/v1/orders",
            headers={"X-Guest-Token": token, "Idempotency-Key": _new_idem_key()},
            json={
                "items": [
                    {"variantId": 1011, "grindCode": "phin", "quantity": 1},
                    {"variantId": 1021, "grindCode": "whole_bean", "quantity": 1},
                ],
                "paymentMethod": "cod_simulated",
            },
        )
        assert res.status_code == 201

    engine = factory.kw["bind"]
    select_statements: list[str] = []

    def _count_selects(_conn, _cursor, statement: str, *_args) -> None:
        if statement.lstrip().upper().startswith("SELECT"):
            select_statements.append(statement)

    event.listen(engine, "before_cursor_execute", _count_selects)
    try:
        list_res = client.get("/api/v1/orders", headers={"X-Guest-Token": token})
    finally:
        event.remove(engine, "before_cursor_execute", _count_selects)

    assert list_res.status_code == 200
    assert list_res.json()["total"] == 4
    # 3 câu SELECT cố định: orders + order_items + product_variants (không tăng theo 4 đơn x 2 dòng)
    assert len(select_statements) == 3


def test_rate_limit_ignores_spoofed_x_forwarded_for_header(
    order_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    """Giả mạo X-Forwarded-For + xoay Guest Token trên cùng peer IP vẫn bị chặn ở lượt thứ 11."""
    client, _factory = order_client

    for idx in range(10):
        res = client.post(
            "/api/v1/orders",
            headers={
                "X-Guest-Token": _new_guest_token(),
                "Idempotency-Key": _new_idem_key(),
                "X-Forwarded-For": f"203.0.113.{idx + 1}",
            },
            json={
                "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
                "paymentMethod": "cod_simulated",
            },
        )
        assert res.status_code == 201

    blocked = client.post(
        "/api/v1/orders",
        headers={
            "X-Guest-Token": _new_guest_token(),
            "Idempotency-Key": _new_idem_key(),
            "X-Forwarded-For": "198.51.100.250",
        },
        json={
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        },
    )
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) >= 1
