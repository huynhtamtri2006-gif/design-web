"""Kiểm thử Concurrency thực tế, Transaction Atomicity & Rollback Fault Injection trên PostgreSQL (GĐ 4D.3).

Nguyên tắc an toàn & kỹ thuật:
- Chỉ chạy trên database kiểm thử `tiem_ngay_xua_test` qua `get_test_database_url()`,
  khẳng định `current_database() == 'tiem_ngay_xua_test'` trước mọi thao tác ghi.
- Sử dụng nhiều SQLAlchemy Session và kết nối PostgreSQL độc lập thực sự (pool đa kết nối),
  đồng bộ các luồng bằng `threading.Barrier` / `threading.Event` có timeout tường minh,
  không phụ thuộc `time.sleep` ngẫu nhiên.
- Mọi bài test có commit thật trên `tiem_ngay_xua_test` đều có cơ chế dọn dẹp an toàn trong
  `finally` (kể cả khi assertion thất bại) để khôi phục nguyên trạng 64 bản ghi danh mục,
  tổng tồn kho 213 gói, `orders = 0` và `order_items = 0`.
"""

from __future__ import annotations

from collections.abc import Generator
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import secrets
import sys
import threading
from typing import Any
import uuid

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, delete, event, func, select, text, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.core.security import generate_demo_order_code, hash_guest_token
from app.db.session import get_db
from app.main import create_app
from app.models.order import Order, OrderItem
from app.models.product import Product, ProductVariant
from app.schemas.order import OrderCreateIn
from app.services import order_service
from app.services.order_service import IdempotencyConflictError, OrderPersistenceError
from scripts.seed_data import SEED_PRODUCTS, SEED_PRODUCT_VARIANTS

SYNC_TIMEOUT_SECONDS = 10.0


def _new_guest_token() -> str:
    return secrets.token_hex(32)


def _new_idem_key() -> str:
    return str(uuid.uuid4())


def _restore_test_database_baseline(factory: sessionmaker[Session]) -> None:
    """Xóa sạch toàn bộ đơn hàng kiểm thử và khôi phục chính xác dữ liệu seed trên `tiem_ngay_xua_test`."""
    with factory() as session:
        actual_db = str(session.execute(text("SELECT current_database();")).scalar_one())
        assert actual_db == "tiem_ngay_xua_test", (
            f"Từ chối khôi phục dữ liệu trên '{actual_db}' (bắt buộc 'tiem_ngay_xua_test')."
        )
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
def concurrent_pg_env():
    """Engine đa kết nối trỏ đích danh `tiem_ngay_xua_test` phục vụ kiểm thử concurrency thật."""
    url = get_settings().get_test_database_url()
    engine = create_engine(
        url,
        pool_pre_ping=True,
        pool_size=8,
        max_overflow=8,
        echo=False,
        future=True,
    )
    with engine.connect() as conn:
        actual_db = str(conn.execute(text("SELECT current_database();")).scalar_one())
        assert actual_db == "tiem_ngay_xua_test", (
            f"Từ chối chạy test concurrency trên '{actual_db}' (bắt buộc 'tiem_ngay_xua_test')."
        )

    factory = sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    try:
        yield engine, factory
    finally:
        _restore_test_database_baseline(factory)
        engine.dispose()


@pytest.fixture()
def isolated_app_and_factory(concurrent_pg_env):
    """Tạo FastAPI app gắn `tiem_ngay_xua_test` và bảo đảm dọn sạch sau mỗi test kể cả khi fail."""
    engine, factory = concurrent_pg_env
    _restore_test_database_baseline(factory)
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        db = factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield app, engine, factory
    finally:
        app.state.order_rate_limiter.reset()
        _restore_test_database_baseline(factory)


# ===========================================================================
# PHẦN A — KIỂM THỬ CONCURRENCY THỰC TẾ TRÊN POSTGRESQL (6 TÌNH HUỐNG)
# ===========================================================================


def test_concurrency_1_two_guests_race_for_last_package(isolated_app_and_factory) -> None:
    """Tình huống 1: Hai khách hàng đồng thời mua gói cà phê cuối cùng (stock=1)."""
    app, _engine, factory = isolated_app_and_factory

    with factory() as s:
        s.execute(update(ProductVariant).where(ProductVariant.id == 1013).values(stock_quantity=1))
        s.commit()

    barrier = threading.Barrier(2, timeout=SYNC_TIMEOUT_SECONDS)

    def place_order(guest_token: str) -> tuple[int, dict[str, Any]]:
        with TestClient(app) as client:
            barrier.wait()
            res = client.post(
                "/api/v1/orders",
                headers={
                    "X-Guest-Token": guest_token,
                    "Idempotency-Key": _new_idem_key(),
                },
                json={
                    "items": [{"variantId": 1013, "grindCode": "phin", "quantity": 1}],
                    "paymentMethod": "cod_simulated",
                },
            )
            return res.status_code, res.json()

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(place_order, _new_guest_token())
        f2 = pool.submit(place_order, _new_guest_token())
        results = [f1.result(timeout=SYNC_TIMEOUT_SECONDS), f2.result(timeout=SYNC_TIMEOUT_SECONDS)]

    statuses = sorted(status_code for status_code, _ in results)
    assert statuses == [201, 409]

    with factory() as verify:
        v1013 = verify.get(ProductVariant, 1013)
        assert v1013 is not None and v1013.stock_quantity == 0
        assert verify.scalar(select(func.count(Order.id))) == 1
        assert verify.scalar(select(func.count(OrderItem.id))) == 1


def test_concurrency_2_same_guest_same_idempotency_key_same_payload_at_lock_boundary(
    isolated_app_and_factory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Tình huống 2: Hai request đồng thời cùng Guest Token, cùng Idempotency-Key & cùng payload.

    Đồng bộ cả hai kết nối vượt qua fast-path cùng lúc rồi cạnh tranh thực sự tại `SELECT FOR UPDATE`
    khi đặt hết toàn bộ lượng tồn kho còn lại (stock=2, đặt 2 gói):
    - Một request tạo đơn thành công (`201 Created`, `replayed=false`).
    - Request còn lại chờ khóa `FOR UPDATE`, kiểm tra lại Idempotency ở Lớp 2 trước khi báo hết hàng
      và trả về `200 OK` (`replayed=true`, header `Idempotent-Replayed: true`) với cùng `orderCode`.
    - Tồn kho chỉ trừ đúng 1 lần (`2 -> 0`), chỉ tạo đúng 1 đơn hàng.
    """
    app, _engine, factory = isolated_app_and_factory

    with factory() as s:
        s.execute(update(ProductVariant).where(ProductVariant.id == 1013).values(stock_quantity=2))
        s.commit()

    fast_path_barrier = threading.Barrier(2, timeout=SYNC_TIMEOUT_SECONDS)
    original_loader = order_service._load_order_by_idempotency
    fast_path_calls = 0
    calls_lock = threading.Lock()

    def synchronized_loader(db: Session, *, guest_session_hash: str, idempotency_key: str):
        nonlocal fast_path_calls
        res = original_loader(
            db,
            guest_session_hash=guest_session_hash,
            idempotency_key=idempotency_key,
        )
        # Chỉ đồng bộ 2 lượt gọi fast-path đầu tiên (khi cả 2 đều chưa thấy đơn -> cùng lao vào FOR UPDATE)
        should_wait = False
        with calls_lock:
            if res is None and fast_path_calls < 2:
                fast_path_calls += 1
                should_wait = True
        if should_wait:
            fast_path_barrier.wait()
        return res

    monkeypatch.setattr(order_service, "_load_order_by_idempotency", synchronized_loader)

    shared_token = _new_guest_token()
    shared_key = _new_idem_key()
    payload = {
        "items": [{"variantId": 1013, "grindCode": "phin", "quantity": 2}],
        "paymentMethod": "cod_simulated",
    }

    def send_request() -> tuple[int, dict[str, str], dict[str, Any]]:
        with TestClient(app) as client:
            res = client.post(
                "/api/v1/orders",
                headers={"X-Guest-Token": shared_token, "Idempotency-Key": shared_key},
                json=payload,
            )
            return res.status_code, dict(res.headers), res.json()

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(send_request)
        f2 = pool.submit(send_request)
        res_pair = [f1.result(timeout=SYNC_TIMEOUT_SECONDS), f2.result(timeout=SYNC_TIMEOUT_SECONDS)]

    by_status = {status_code: (headers, body) for status_code, headers, body in res_pair}
    assert sorted(by_status.keys()) == [200, 201]

    created_headers, created_body = by_status[201]
    replay_headers, replay_body = by_status[200]

    assert created_body["replayed"] is False
    assert replay_body["replayed"] is True
    assert "idempotent-replayed" not in {k.lower() for k in created_headers}
    assert replay_headers.get("idempotent-replayed") == "true"
    assert replay_body["order"] == created_body["order"]

    with factory() as verify:
        v1013 = verify.get(ProductVariant, 1013)
        assert v1013 is not None and v1013.stock_quantity == 0
        assert verify.scalar(select(func.count(Order.id))) == 1
        assert verify.scalar(select(func.count(OrderItem.id))) == 1


def test_concurrency_3_idempotency_replay_after_first_order_exhausts_stock(
    isolated_app_and_factory,
) -> None:
    """Tình huống 3: Đơn đầu tiên mua hết sạch tồn kho (4 -> 0), gửi lại cùng Idempotency-Key vẫn replay 200."""
    app, _engine, factory = isolated_app_and_factory
    token = _new_guest_token()
    idem_key = _new_idem_key()

    with TestClient(app) as client:
        first = client.post(
            "/api/v1/orders",
            headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
            json={
                "items": [{"variantId": 1013, "grindCode": "phin", "quantity": 4}],
                "paymentMethod": "cod_simulated",
            },
        )
        assert first.status_code == 201

        replay = client.post(
            "/api/v1/orders",
            headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
            json={
                "items": [{"variantId": 1013, "grindCode": "phin", "quantity": 4}],
                "paymentMethod": "cod_simulated",
            },
        )
        assert replay.status_code == 200
        assert replay.headers.get("Idempotent-Replayed") == "true"
        assert replay.json()["replayed"] is True
        assert replay.json()["order"] == first.json()["order"]

    with factory() as verify:
        v1013 = verify.get(ProductVariant, 1013)
        assert v1013 is not None and v1013.stock_quantity == 0
        assert verify.scalar(select(func.count(Order.id))) == 1


def test_concurrency_4_same_idempotency_key_different_payload_same_and_different_variants(
    isolated_app_and_factory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Tình huống 4: Hai request đồng thời cùng Guest Token & Idempotency-Key nhưng khác payload.

    Kiểm chứng cả 2 nhánh:
    - Nhánh 4a: Cùng biến thể `1011`, khác số lượng (khóa `FOR UPDATE` tuần tự hóa + Lớp 2 chặn 409).
    - Nhánh 4b: Hai biến thể KHÁC NHAU (`1011` vs `1021`), đồng bộ bằng barrier ngay trước bước
      sinh `order_code` / `INSERT orders` để cả hai kết nối thật cùng trừ kho và cùng INSERT,
      kích hoạt đúng ràng buộc `uq_orders_guest_idempotency` trên PostgreSQL; bên thua phải
      rollback sạch tồn kho biến thể của mình và trả 409.
    """
    app, _engine, factory = isolated_app_and_factory

    # --- Nhánh 4a: Cùng biến thể 1011, khác quantity (2 vs 5) ---
    token_a = _new_guest_token()
    key_a = _new_idem_key()
    barrier_a = threading.Barrier(2, timeout=SYNC_TIMEOUT_SECONDS)

    def send_variant_1011(qty: int) -> tuple[int, int]:
        with TestClient(app) as client:
            barrier_a.wait()
            res = client.post(
                "/api/v1/orders",
                headers={"X-Guest-Token": token_a, "Idempotency-Key": key_a},
                json={
                    "items": [{"variantId": 1011, "grindCode": "phin", "quantity": qty}],
                    "paymentMethod": "cod_simulated",
                },
            )
            return qty, res.status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        f_a1 = pool.submit(send_variant_1011, 2)
        f_a2 = pool.submit(send_variant_1011, 5)
        r_a = [
            f_a1.result(timeout=SYNC_TIMEOUT_SECONDS),
            f_a2.result(timeout=SYNC_TIMEOUT_SECONDS),
        ]

    assert sorted(code for _, code in r_a) == [201, 409]
    winner_qty_a = next(qty for qty, code in r_a if code == 201)
    with factory() as verify:
        assert verify.get(ProductVariant, 1011).stock_quantity == 18 - winner_qty_a  # type: ignore[union-attr]
        assert verify.scalar(select(func.count(Order.id))) == 1

    # Dọn lại cho Nhánh 4b
    _restore_test_database_baseline(factory)
    app.state.order_rate_limiter.reset()

    # --- Nhánh 4b: Hai biến thể khác nhau (1011 vs 1021) kích hoạt UNIQUE uq_orders_guest_idempotency ---
    insert_barrier = threading.Barrier(2, timeout=SYNC_TIMEOUT_SECONDS)
    original_code_gen = order_service.generate_demo_order_code

    def barrier_code_generator() -> str:
        # Cả hai kết nối đã xong FOR UPDATE & UPDATE product_variants -> đồng loạt vào INSERT orders!
        insert_barrier.wait()
        return original_code_gen()

    monkeypatch.setattr(order_service, "generate_demo_order_code", barrier_code_generator)

    token_b = _new_guest_token()
    key_b = _new_idem_key()

    def send_distinct_variant(variant_id: int, grind_code: str, qty: int) -> tuple[int, int]:
        with TestClient(app) as client:
            res = client.post(
                "/api/v1/orders",
                headers={"X-Guest-Token": token_b, "Idempotency-Key": key_b},
                json={
                    "items": [{"variantId": variant_id, "grindCode": grind_code, "quantity": qty}],
                    "paymentMethod": "cod_simulated",
                },
            )
            return variant_id, res.status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        f_1011 = pool.submit(send_distinct_variant, 1011, "phin", 3)
        f_1021 = pool.submit(send_distinct_variant, 1021, "whole_bean", 4)
        r_b = [
            f_1011.result(timeout=SYNC_TIMEOUT_SECONDS),
            f_1021.result(timeout=SYNC_TIMEOUT_SECONDS),
        ]

    assert sorted(code for _, code in r_b) == [201, 409]
    winner_vid = next(vid for vid, code in r_b if code == 201)

    with factory() as verify:
        v1011 = verify.get(ProductVariant, 1011)
        v1021 = verify.get(ProductVariant, 1021)
        assert v1011 is not None and v1021 is not None
        if winner_vid == 1011:
            assert v1011.stock_quantity == 15  # 18 - 3
            assert v1021.stock_quantity == 14  # Bên thua 1021 rollback 100%!
        else:
            assert v1011.stock_quantity == 18  # Bên thua 1011 rollback 100%!
            assert v1021.stock_quantity == 10  # 14 - 4
        assert verify.scalar(select(func.count(Order.id))) == 1
        assert verify.scalar(select(func.count(OrderItem.id))) == 1


def test_concurrency_5_multi_variant_opposite_order_no_deadlock(
    isolated_app_and_factory,
) -> None:
    """Tình huống 5: Hai request đặt nhiều variant theo thứ tự ngược nhau [1011,1021] vs [1021,1011]."""
    app, _engine, factory = isolated_app_and_factory

    for _round in range(3):
        barrier = threading.Barrier(2, timeout=SYNC_TIMEOUT_SECONDS)

        def send_multi(items: list[dict[str, Any]]) -> int:
            with TestClient(app) as client:
                barrier.wait()
                res = client.post(
                    "/api/v1/orders",
                    headers={
                        "X-Guest-Token": _new_guest_token(),
                        "Idempotency-Key": _new_idem_key(),
                    },
                    json={"items": items, "paymentMethod": "cod_simulated"},
                )
                return res.status_code

        items_asc = [
            {"variantId": 1011, "grindCode": "phin", "quantity": 1},
            {"variantId": 1021, "grindCode": "whole_bean", "quantity": 1},
            {"variantId": 1031, "grindCode": "espresso", "quantity": 1},
        ]
        items_desc = list(reversed(items_asc))

        with ThreadPoolExecutor(max_workers=2) as pool:
            f1 = pool.submit(send_multi, items_asc)
            f2 = pool.submit(send_multi, items_desc)
            statuses = [
                f1.result(timeout=SYNC_TIMEOUT_SECONDS),
                f2.result(timeout=SYNC_TIMEOUT_SECONDS),
            ]
        assert statuses == [201, 201]

    # 3 vòng x 2 đơn = 6 đơn; mỗi variant (1011, 1021, 1031) bị trừ đúng 6 gói
    with factory() as verify:
        assert verify.get(ProductVariant, 1011).stock_quantity == 12  # type: ignore[union-attr]  # 18 - 6
        assert verify.get(ProductVariant, 1021).stock_quantity == 8  # type: ignore[union-attr]  # 14 - 6
        assert verify.get(ProductVariant, 1031).stock_quantity == 16  # type: ignore[union-attr]  # 22 - 6
        assert verify.scalar(select(func.count(Order.id))) == 6
        assert verify.scalar(select(func.count(OrderItem.id))) == 18


def test_concurrency_6_cross_grind_stock_aggregation_under_contention(
    isolated_app_and_factory,
) -> None:
    """Tình huống 6: Hai khách đồng thời đặt chéo độ xay (2 phin + 2 espresso = 4) trên variant 1013 (stock=4)."""
    app, _engine, factory = isolated_app_and_factory
    barrier = threading.Barrier(2, timeout=SYNC_TIMEOUT_SECONDS)

    def send_cross_grind() -> int:
        with TestClient(app) as client:
            barrier.wait()
            res = client.post(
                "/api/v1/orders",
                headers={
                    "X-Guest-Token": _new_guest_token(),
                    "Idempotency-Key": _new_idem_key(),
                },
                json={
                    "items": [
                        {"variantId": 1013, "grindCode": "phin", "quantity": 2},
                        {"variantId": 1013, "grindCode": "espresso", "quantity": 2},
                    ],
                    "paymentMethod": "cod_simulated",
                },
            )
            return res.status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(send_cross_grind)
        f2 = pool.submit(send_cross_grind)
        statuses = sorted(
            [f1.result(timeout=SYNC_TIMEOUT_SECONDS), f2.result(timeout=SYNC_TIMEOUT_SECONDS)]
        )

    assert statuses == [201, 409]
    with factory() as verify:
        v1013 = verify.get(ProductVariant, 1013)
        assert v1013 is not None and v1013.stock_quantity == 0
        assert verify.scalar(select(func.count(Order.id))) == 1
        assert verify.scalar(select(func.count(OrderItem.id))) == 2


# ===========================================================================
# PHẦN B — TRANSACTION & ROLLBACK FAULT INJECTION
# ===========================================================================


@pytest.mark.parametrize(
    "fault_stage",
    [
        "after_stock_update",
        "after_orders_flush",
        "during_order_items_insert",
        "before_commit",
    ],
)
def test_transaction_fault_injection_rolls_back_completely_and_allows_retry(
    isolated_app_and_factory,
    fault_stage: str,
) -> None:
    """Tiêm lỗi có chủ đích tại 4 thời điểm khác nhau trước commit -> rollback 100%, không mồ côi, retry PASS."""
    app, engine, factory = isolated_app_and_factory
    token = _new_guest_token()
    idem_key = _new_idem_key()

    payload = OrderCreateIn.model_validate(
        {
            "items": [
                {"variantId": 1011, "grindCode": "phin", "quantity": 2},
                {"variantId": 1011, "grindCode": "espresso", "quantity": 3},
            ],
            "paymentMethod": "cod_simulated",
        }
    )

    def on_before_cursor_execute(_conn, _cursor, statement: str, *_args) -> None:
        upper = statement.lstrip().upper()
        if fault_stage == "during_order_items_insert" and upper.startswith("INSERT INTO ORDER_ITEMS"):
            raise RuntimeError("Injected fault during order_items insert")

    def on_after_cursor_execute(_conn, _cursor, statement: str, *_args) -> None:
        upper = statement.lstrip().upper()
        if fault_stage == "after_stock_update" and upper.startswith("UPDATE PRODUCT_VARIANTS"):
            raise RuntimeError("Injected fault right after stock deduction")
        if fault_stage == "after_orders_flush" and upper.startswith("INSERT INTO ORDERS"):
            raise RuntimeError("Injected fault right after orders insert/flush")

    def on_before_commit(_session: Session) -> None:
        raise RuntimeError("Injected fault right before commit")

    with factory() as session:
        if fault_stage == "before_commit":
            event.listen(session, "before_commit", on_before_commit)
        elif fault_stage == "during_order_items_insert":
            event.listen(engine, "before_cursor_execute", on_before_cursor_execute)
        else:
            event.listen(engine, "after_cursor_execute", on_after_cursor_execute)

        try:
            with pytest.raises(RuntimeError, match="Injected fault"):
                order_service.create_order(
                    session,
                    payload=payload,
                    guest_session_hash=hash_guest_token(token),
                    idempotency_key=idem_key,
                )
            # Đảm bảo session đã rollback sạch, không còn transaction treo
            assert session.in_transaction() is False
        finally:
            if fault_stage == "before_commit":
                event.remove(session, "before_commit", on_before_commit)
            elif fault_stage == "during_order_items_insert":
                event.remove(engine, "before_cursor_execute", on_before_cursor_execute)
            else:
                event.remove(engine, "after_cursor_execute", on_after_cursor_execute)

    # Kiểm chứng dữ liệu sạch 100%: không mất tồn kho, không có đơn mồ côi thiếu order_items
    with factory() as verify:
        v1011 = verify.get(ProductVariant, 1011)
        assert v1011 is not None and v1011.stock_quantity == 18
        assert verify.scalar(select(func.count(Order.id))) == 0
        assert verify.scalar(select(func.count(OrderItem.id))) == 0

    # Khóa dòng đã giải phóng hoàn toàn -> request thử lại cùng Idempotency-Key thành công bình thường (201)
    with TestClient(app) as client:
        retry_res = client.post(
            "/api/v1/orders",
            headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
            json={
                "items": [
                    {"variantId": 1011, "grindCode": "phin", "quantity": 2},
                    {"variantId": 1011, "grindCode": "espresso", "quantity": 3},
                ],
                "paymentMethod": "cod_simulated",
            },
        )
        assert retry_res.status_code == 201
        assert retry_res.json()["replayed"] is False
        assert retry_res.json()["order"]["totalItems"] == 5

    with factory() as verify_after:
        v1011 = verify_after.get(ProductVariant, 1011)
        assert v1011 is not None and v1011.stock_quantity == 13  # 18 - 5
        assert verify_after.scalar(select(func.count(Order.id))) == 1
        assert verify_after.scalar(select(func.count(OrderItem.id))) == 2


def test_lost_response_after_commit_replays_exact_committed_order(
    isolated_app_and_factory,
) -> None:
    """Đơn đã commit thành công trên DB (kể cả đưa stock về 0) nhưng client mất phản hồi -> retry replay 200."""
    app, _engine, factory = isolated_app_and_factory
    token = _new_guest_token()
    idem_key = _new_idem_key()

    # Giả lập request 1 đã chạy thành công ở tầng service & commit vào DB nhưng kết nối HTTP bị rớt trước khi trả về client
    payload = OrderCreateIn.model_validate(
        {
            "items": [{"variantId": 1013, "grindCode": "phin", "quantity": 4}],
            "paymentMethod": "cod_simulated",
        }
    )
    with factory() as db_server:
        committed = order_service.create_order(
            db_server,
            payload=payload,
            guest_session_hash=hash_guest_token(token),
            idempotency_key=idem_key,
        )
        assert committed.replayed is False
        committed_order_json = committed.order.model_dump(mode="json")

    # Client gửi lại cùng X-Guest-Token, Idempotency-Key và payload qua HTTP
    with TestClient(app) as client:
        retry_res = client.post(
            "/api/v1/orders",
            headers={"X-Guest-Token": token, "Idempotency-Key": idem_key},
            json={
                "items": [{"variantId": 1013, "grindCode": "phin", "quantity": 4}],
                "paymentMethod": "cod_simulated",
            },
        )

    assert retry_res.status_code == 200
    assert retry_res.headers.get("Idempotent-Replayed") == "true"
    assert retry_res.json()["replayed"] is True
    assert retry_res.json()["order"] == committed_order_json

    with factory() as verify:
        assert verify.get(ProductVariant, 1013).stock_quantity == 0  # type: ignore[union-attr]
        assert verify.scalar(select(func.count(Order.id))) == 1


def test_order_code_collision_retry_exhaustion_returns_503_and_rolls_back(
    isolated_app_and_factory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Trùng `order_code` vượt quá MAX_ORDER_CODE_RETRIES phải trả 503, rollback sạch và KHÔNG báo nhầm 409 Idempotency."""
    app, _engine, factory = isolated_app_and_factory
    fixed_code = "TNX-DEMO-20261228-FIXED999"

    # Tạo sẵn 1 đơn giữ mã `fixed_code`
    with factory() as db_seed:
        order_service.create_order(
            db_seed,
            payload=OrderCreateIn.model_validate(
                {
                    "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
                    "paymentMethod": "cod_simulated",
                }
            ),
            guest_session_hash=hash_guest_token(_new_guest_token()),
            idempotency_key=_new_idem_key(),
            code_generator=lambda: fixed_code,
        )

    # Ép mọi lần thử của đơn thứ 2 đều sinh trùng `fixed_code` -> cạn 5 lần retry -> HTTP 503
    attempts = 0

    def always_colliding_code() -> str:
        nonlocal attempts
        attempts += 1
        return fixed_code

    monkeypatch.setattr(order_service, "generate_demo_order_code", always_colliding_code)

    with TestClient(app) as client:
        res = client.post(
            "/api/v1/orders",
            headers={"X-Guest-Token": _new_guest_token(), "Idempotency-Key": _new_idem_key()},
            json={
                "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 2}],
                "paymentMethod": "cod_simulated",
            },
        )

    assert res.status_code == 503
    assert attempts == order_service.MAX_ORDER_CODE_RETRIES
    with factory() as verify:
        # Chỉ trừ 1 gói của đơn đầu tiên; cả 5 lần thử của đơn 2 đều rollback sạch
        assert verify.get(ProductVariant, 1011).stock_quantity == 17  # type: ignore[union-attr]
        assert verify.scalar(select(func.count(Order.id))) == 1


def test_unrelated_integrity_error_is_not_misclassified_as_idempotency_conflict(
    isolated_app_and_factory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """IntegrityError ngoài `uq_orders_guest_idempotency` không bao giờ bị đánh đồng thành IdempotencyConflictError."""
    _app, _engine, factory = isolated_app_and_factory
    payload = OrderCreateIn.model_validate(
        {
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        }
    )

    class _FakeDiag:
        constraint_name = "ck_orders_total_vnd_formula"

    class _FakeOrig(Exception):
        diag = _FakeDiag()

    with factory() as session:
        original_flush = session.flush

        def failing_flush(*args, **kwargs):
            raise IntegrityError(
                statement="INSERT INTO orders ...",
                params={},
                orig=_FakeOrig("new row for relation violates check constraint"),
            )

        monkeypatch.setattr(session, "flush", failing_flush)
        try:
            with pytest.raises(OrderPersistenceError) as exc_info:
                order_service.create_order(
                    session,
                    payload=payload,
                    guest_session_hash=hash_guest_token(_new_guest_token()),
                    idempotency_key=_new_idem_key(),
                )
            assert not isinstance(exc_info.value, IdempotencyConflictError)
            assert session.in_transaction() is False
        finally:
            monkeypatch.setattr(session, "flush", original_flush)

    with factory() as verify:
        assert verify.get(ProductVariant, 1011).stock_quantity == 18  # type: ignore[union-attr]
        assert verify.scalar(select(func.count(Order.id))) == 0


def test_session_has_no_open_transaction_after_create_replay_and_conflict(
    isolated_app_and_factory,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Xác minh Session KHÔNG còn transaction mở sau tạo đơn, Idempotency Replay và Conflict (Lớp 1, 2, 3)."""
    _app, _engine, factory = isolated_app_and_factory
    guest_hash = hash_guest_token(_new_guest_token())
    idem_key = _new_idem_key()

    payload_a = OrderCreateIn.model_validate(
        {
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 1}],
            "paymentMethod": "cod_simulated",
        }
    )
    payload_b = OrderCreateIn.model_validate(
        {
            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 2}],
            "paymentMethod": "cod_simulated",
        }
    )

    with factory() as session:
        # 1. Tạo đơn mới -> sau khi dựng OrderCreatedOut, Session không còn transaction mở
        created = order_service.create_order(
            session,
            payload=payload_a,
            guest_session_hash=guest_hash,
            idempotency_key=idem_key,
        )
        assert created.replayed is False
        assert session.in_transaction() is False

        # 2. Lớp 1 Fast-path Replay -> Session sạch
        replayed_l1 = order_service.create_order(
            session,
            payload=payload_a,
            guest_session_hash=guest_hash,
            idempotency_key=idem_key,
        )
        assert replayed_l1.replayed is True
        assert replayed_l1.order == created.order
        assert session.in_transaction() is False

        # 3. Lớp 1 Fast-path Conflict -> Session sạch
        with pytest.raises(IdempotencyConflictError):
            order_service.create_order(
                session,
                payload=payload_b,
                guest_session_hash=guest_hash,
                idempotency_key=idem_key,
            )
        assert session.in_transaction() is False

        # 4. Lớp 2 Post-lock Replay & Conflict (bỏ qua fast-path để ép đi qua FOR UPDATE -> Lớp 2)
        original_loader = order_service._load_order_by_idempotency
        call_counter = {"n": 0}

        def skip_first_loader(db: Session, *, guest_session_hash: str, idempotency_key: str):
            call_counter["n"] += 1
            if call_counter["n"] % 2 == 1:
                return None
            return original_loader(
                db,
                guest_session_hash=guest_session_hash,
                idempotency_key=idempotency_key,
            )

        monkeypatch.setattr(order_service, "_load_order_by_idempotency", skip_first_loader)
        try:
            replayed_l2 = order_service.create_order(
                session,
                payload=payload_a,
                guest_session_hash=guest_hash,
                idempotency_key=idem_key,
            )
            assert replayed_l2.replayed is True
            assert session.in_transaction() is False

            with pytest.raises(IdempotencyConflictError):
                order_service.create_order(
                    session,
                    payload=payload_b,
                    guest_session_hash=guest_hash,
                    idempotency_key=idem_key,
                )
            assert session.in_transaction() is False
        finally:
            monkeypatch.setattr(order_service, "_load_order_by_idempotency", original_loader)

        # 5. Lớp 3 IntegrityError `uq_orders_guest_idempotency` (bỏ qua cả Lớp 1 & Lớp 2 -> kích hoạt UNIQUE)
        l3_calls = {"n": 0}

        def skip_first_two_loaders(db: Session, *, guest_session_hash: str, idempotency_key: str):
            l3_calls["n"] += 1
            if l3_calls["n"] <= 2:
                return None
            return original_loader(
                db,
                guest_session_hash=guest_session_hash,
                idempotency_key=idempotency_key,
            )

        monkeypatch.setattr(order_service, "_load_order_by_idempotency", skip_first_two_loaders)
        try:
            with pytest.raises(IdempotencyConflictError):
                order_service.create_order(
                    session,
                    payload=payload_b,
                    guest_session_hash=guest_hash,
                    idempotency_key=idem_key,
                )
            assert session.in_transaction() is False
        finally:
            monkeypatch.setattr(order_service, "_load_order_by_idempotency", original_loader)


def test_cleanup_restores_database_even_when_assertion_fails(
    concurrent_pg_env,
) -> None:
    """Chứng minh cơ chế dọn dẹp `finally` khôi phục nguyên trạng Testing DB kể cả khi assertion thất bại."""
    _engine, factory = concurrent_pg_env
    _restore_test_database_baseline(factory)

    with pytest.raises(AssertionError, match="Simulated mid-test assertion failure"):
        try:
            with factory() as session:
                order_service.create_order(
                    session,
                    payload=OrderCreateIn.model_validate(
                        {
                            "items": [{"variantId": 1011, "grindCode": "phin", "quantity": 3}],
                            "paymentMethod": "cod_simulated",
                        }
                    ),
                    guest_session_hash=hash_guest_token(_new_guest_token()),
                    idempotency_key=_new_idem_key(),
                )
            # Giả lập bài kiểm thử nổ assertion ngay sau khi đã commit thật vào tiem_ngay_xua_test
            raise AssertionError("Simulated mid-test assertion failure")
        finally:
            _restore_test_database_baseline(factory)

    with factory() as verify:
        assert verify.get(ProductVariant, 1011).stock_quantity == 18  # type: ignore[union-attr]
        assert verify.scalar(select(func.count(Order.id))) == 0
        assert verify.scalar(select(func.count(OrderItem.id))) == 0
        assert verify.scalar(select(func.coalesce(func.sum(ProductVariant.stock_quantity), 0))) == 213
