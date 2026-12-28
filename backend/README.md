# Backend — TIỆM NGÀY XƯA (Mini Full-stack MVP)

> **Ngăn xếp công nghệ:** Python `3.12.10` + FastAPI + PostgreSQL `16` + SQLAlchemy `2.0` + Psycopg `3` + Alembic + Pydantic `v2` + Pytest.  
> **Trạng thái hiện tại (Giai đoạn 4D.3 — Order API Concurrency, Atomicity & Security Testing):** Đã hoàn thiện Backend Foundation (PR #5), Product REST API (PR #6), mở rộng danh mục **8 sản phẩm / 18 biến thể / 64 bản ghi danh mục** (PR #7) và hoàn tất nhóm **Order REST API mô phỏng** (`4D.1–4D.3`: Security `X-Guest-Token` 256-bit, Sliding-window Rate Limiting in-memory, Pydantic v2 `camelCase`, Transaction nguyên tử + `SELECT FOR UPDATE`, Idempotency 3 lớp, kiểm thử Concurrency đa kết nối & Rollback Fault Injection). Toàn bộ **`215/215` pytest PASS** trên `tiem_ngay_xua_test`; cả hai database giữ nguyên `64` bản ghi danh mục, tổng tồn kho `213` gói, `orders = 0`, `order_items = 0`, Alembic `0001`.

---

## 1. Sử dụng Môi trường Ảo Python (`backend/.venv`)

Môi trường ảo được tạo riêng từ **Python 3.12.10 độc lập** (`py -3.12 -m venv backend/.venv`), **tách biệt hoàn toàn** với Miniconda `base` và môi trường Machine Learning (`omnih2o`).

### Cách dùng khuyến nghị: Gọi trực tiếp interpreter trong `.venv`

Không cần thay đổi PowerShell `ExecutionPolicy` và tránh nhầm sang Python của Miniconda:

```powershell
.\backend\.venv\Scripts\python.exe --version
.\backend\.venv\Scripts\python.exe -m pip check
```

### Tái tạo môi trường từ `requirements.txt`

```powershell
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

---

## 2. Cấu hình Biến Môi trường An toàn (`backend/.env`)

1. Tệp mẫu [`.env.example`](.env.example) chỉ chứa placeholder mật khẩu và được theo dõi trên Git.
2. Sao chép tệp mẫu thành `backend/.env` trên máy cá nhân (đã được `.gitignore` loại trừ):
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
3. Tự điền mật khẩu cục bộ của role ứng dụng **`tnx_app`** (tuyệt đối **không** dùng tài khoản quản trị `postgres`).
4. **Nếu mật khẩu chứa ký tự đặc biệt (`@`, `#`, `:`, `/`, `%`, `?`, `&`):**
   * *Cách A:* URL-encode các ký tự đặc biệt trong `DATABASE_URL` và `TEST_DATABASE_URL`.
   * *Cách B (khuyến nghị):* Dùng khối `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `TEST_DB_NAME` để `app/core/config.py` tự ghép an toàn bằng `sqlalchemy.engine.URL.create` (bọc mật khẩu bằng dấu nháy đơn `'...'` nếu có `#` hoặc `$`).
5. **Quy tắc bảo mật:** Không commit `backend/.env`, không chia sẻ mật khẩu trong chat và không in `DATABASE_URL` ra terminal/log.

---

## 3. Chạy Alembic Migration & Kiểm thử Ràng buộc

Mọi lệnh Alembic chạy từ thư mục gốc dự án (`D:\DESIGN WEB COFFEE`) và phải chỉ định rõ database đích (`-x db=dev` hoặc `-x db=test`):

```powershell
# Kiểm tra trạng thái & độ khớp ORM <-> PostgreSQL
.\backend\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini -x db=dev current
.\backend\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini -x db=dev check

# Nâng cấp lược đồ lên phiên bản mới nhất
.\backend\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini -x db=test upgrade head
.\backend\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini -x db=dev upgrade head

# Chỉ được phép kiểm thử downgrade trên database kiểm thử riêng biệt (DB chính bị env.py chặn cứng)
.\backend\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini -x db=test downgrade base
.\backend\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini -x db=test upgrade head

# Chạy toàn bộ bộ kiểm thử tự động (215 tests) trên tiem_ngay_xua_test
.\backend\.venv\Scripts\python.exe -m pytest backend/tests -v

# Chạy riêng bộ kiểm thử Product REST API hoặc Order API / Concurrency
.\backend\.venv\Scripts\python.exe -m pytest backend/tests/test_products_api.py -v
.\backend\.venv\Scripts\python.exe -m pytest backend/tests/test_orders_api.py backend/tests/test_order_concurrency.py -v
```

---

## 4. Chạy Seed Dữ liệu & Kiểm tra Toàn vẹn (`backend/scripts/seed.py`)

Script Seed nạp chính xác **64 bản ghi danh mục cà phê** (`4` categories, `5` grind_options, `8` products, `18` product_variants, `19` product_grind_options, `10` product_origins) đối chiếu 1:1 với `frontend/src/data/mockProducts.ts`, chạy trong **1 transaction duy nhất**, có tính **idempotent** (chạy nhiều lần không tạo trùng, không tự ghi đè tồn kho đã thay đổi), báo lỗi và rollback khi gặp xung đột, đồng bộ Identity Sequence không làm lùi sequence, và **không tạo đơn hàng giả** (`orders = 0`, `order_items = 0`).

Bắt buộc chỉ định rõ database đích (`--db test` hoặc `--db dev`, không tự fallback):

```powershell
# Seed vào database kiểm thử (tiem_ngay_xua_test)
.\backend\.venv\Scripts\python.exe backend/scripts/seed.py --db test

# Seed vào database phát triển (tiem_ngay_xua)
.\backend\.venv\Scripts\python.exe backend/scripts/seed.py --db dev
```

---

## 5. Khởi chạy Máy chủ FastAPI & Danh sách Endpoint (`/api/v1`)

Chạy trực tiếp từ thư mục gốc dự án (`D:\DESIGN WEB COFFEE`) bằng interpreter trong `backend/.venv`:

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

Sau khi máy chủ chạy thành công, mở trình duyệt hoặc PowerShell để kiểm tra:

* **Swagger UI (tương tác trực tiếp):** `http://127.0.0.1:8000/docs`
* **ReDoc (tài liệu đọc):** `http://127.0.0.1:8000/redoc`
* **OpenAPI Schema JSON:** `http://127.0.0.1:8000/openapi.json`

### Các Endpoint hiện có (Giai đoạn 4B–4D)

| Method & Path | Mô tả | Tham số / Headers / Mã HTTP chính |
| :--- | :--- | :--- |
| `GET /api/v1/health` | Kiểm tra tình trạng API và kết nối PostgreSQL (`200` / `503`) | — |
| `GET /api/v1/categories` | Trả về 4 danh mục cà phê theo đúng thứ tự `sort_order` | — |
| `GET /api/v1/products` | Danh sách sản phẩm kèm biến thể, độ xay, đa vùng trồng & tổng `total` | `q`, `category` *(N9)*, `format`, `brew`, `origin`, `bean`, `roast`, `stock` (`all`/`in_stock`), `featured`, `sort` (`default`/`price_asc`/`price_desc`), `limit` (`1..50`), `offset` (`>=0`) |
| `GET /api/v1/products/{slug}` | Chi tiết 1 sản phẩm đang hoạt động kèm đủ biến thể active (`404` nếu không tồn tại/ẩn) | `slug` (`1–120` ký tự, khớp `^[a-z0-9-]+$`) |
| `GET /api/v1/products/{slug}/related` | Gợi ý sản phẩm liên quan theo điểm tương đồng vùng trồng/hạt/mức rang/kiểu pha (loại trừ chính nó) | `slug` (`1–120` ký tự), `limit` (`1–6`, mặc định `3`) |
| `POST /api/v1/orders` | Tạo đơn hàng COD mô phỏng (Zero PII, tính giá từ DB, trừ tồn kho nguyên tử trong `FOR UPDATE`, Idempotency 3 lớp) | Headers: `X-Guest-Token`, `Idempotency-Key`; Body `<= 16.384` byte; Rate Limit `10 req/60s`; HTTP `201`, `200` (`Idempotent-Replayed: true`), `401`, `409`, `413`, `422`, `429` (`Retry-After`), `503` |
| `GET /api/v1/orders` | Xem danh sách lịch sử đơn hàng mô phỏng thuộc đúng phiên khách hiện tại | Header `X-Guest-Token`; Query `q`, `status` (`cho_xac_nhan_demo`), `sort` (`newest`/`oldest`); HTTP `200`, `401`, `422` |
| `GET /api/v1/orders/{order_code}` | Xem chi tiết đơn hàng của đúng phiên khách (`404` đồng nhất cho đơn lạ hoặc thuộc khách khác — Anti-IDOR) | Header `X-Guest-Token`; Path `order_code`; HTTP `200`, `401`, `404` |
| `DELETE /api/v1/orders` | Xóa lịch sử đơn hàng của phiên khách (CASCADE `order_items`, không hoàn tồn kho, xóa luôn `idempotency_key` gắn kèm) | Header `X-Guest-Token`; Rate Limit `5 req/60s`; HTTP `200` (`{ deletedCount }`), `401`, `429` (`Retry-After`) |

Nhấn `Ctrl + C` trong PowerShell để dừng máy chủ Uvicorn khi xong.

---

## 6. Cấu trúc Thư mục (Kiến trúc 3 Lớp Tinh gọn)

```text
backend/
├── .venv/                         # Môi trường ảo Python 3.12.10 cục bộ (bị .gitignore ẩn)
├── .env.example                   # Mẫu biến môi trường an toàn (chỉ placeholder)
├── requirements.txt               # 9 thư viện cốt lõi đã ghim phiên bản
├── alembic.ini                    # Cấu hình Alembic (không hardcode URL/mật khẩu)
├── README.md                      # Hướng dẫn môi trường, Alembic và cấu trúc Backend
├── alembic/
│   ├── env.py                     # Nạp Base.metadata từ 8 models, chọn dev/test, chặn downgrade DB chính
│   ├── script.py.mako             # Template sinh tệp migration
│   └── versions/
│       └── 0001_initial_8_tables.py  # Initial Migration tạo 8 bảng nghiệp vụ + đầy đủ ràng buộc & Index
├── app/
│   ├── main.py                    # Khởi tạo FastAPI, lifespan, CORS (expose Idempotent-Replayed/Retry-After), handler 422 an toàn & router /api/v1
│   ├── core/
│   │   ├── config.py              # Đọc .env qua pydantic-settings (SecretStr, URL.create, chặn postgres)
│   │   ├── security.py            # Xác thực X-Guest-Token 256-bit + SHA-256, Idempotency-Key, chuẩn hóa đơn & fingerprint, sinh mã đơn, làm sạch lỗi
│   │   └── rate_limit.py          # Sliding-window in-memory thread-safe (POST 10/phút, DELETE 5/phút) & giới hạn đọc luồng body 16.384 byte
│   ├── db/
│   │   ├── base.py                # SQLAlchemy 2.0 DeclarativeBase + NAMING_CONVENTION
│   │   └── session.py             # SQLAlchemy Engine (psycopg 3), sessionmaker, get_db()
│   ├── models/                    # Lớp 3 (ORM): 8 bảng PostgreSQL (category.py, product.py, order.py)
│   ├── schemas/
│   │   ├── common.py              # Pydantic v2 HealthResponse
│   │   ├── product.py             # CategoryOut, ProductOut, ProductVariantOut, GrindOptionOut, ProductListOut
│   │   └── order.py               # OrderCreateIn/ItemIn (extra=forbid, StrictInt), OrderOut/ItemOut/CreatedOut/ListOut/DeleteOut (camelCase)
│   ├── services/
│   │   ├── product_service.py     # Lớp 2 (Nghiệp vụ): lọc/tìm kiếm/sắp xếp, EXISTS, selectinload, related scoring
│   │   └── order_service.py       # Lớp 2 (Nghiệp vụ): Transaction nguyên tử, SELECT FOR UPDATE, trừ kho chéo độ xay, Idempotency 3 lớp
│   └── routers/
│       ├── health.py              # Lớp 1 (HTTP): GET /api/v1/health (200/503, không lộ thông tin nhạy cảm)
│       ├── products.py            # Lớp 1 (HTTP): 4 endpoint danh mục & sản phẩm /api/v1/categories, /api/v1/products*
│       └── orders.py              # Lớp 1 (HTTP): 4 endpoint đơn hàng mô phỏng /api/v1/orders*
├── scripts/
│   ├── seed_data.py               # 64 bản ghi danh mục (8 SP / 18 biến thể) đối chiếu 1:1 với mockProducts.ts (0 đơn hàng)
│   └── seed.py                    # Script Seed idempotent, 1 transaction, kiểm tra xung đột & đồng bộ sequence
└── tests/
    ├── test_database_constraints.py  # Kiểm thử PK, FK, UK, CHECK, Partial UK, Multi-origin & Idempotency
    ├── test_seed.py                  # Kiểm thử Seed 64 bản ghi, idempotent, giữ nguyên tồn kho, sequence & rollback
    ├── test_health.py                # Kiểm thử FastAPI, /api/v1/health (200 & 503), Swagger, ReDoc & CORS
    ├── test_products_api.py          # Kiểm thử 4 endpoint Product API (62 cases: 8 SP, lọc, tìm kiếm, N9, inactive, 422, N+1)
    ├── test_order_security.py        # Kiểm thử Guest Token 256-bit, SHA-256, Idempotency-Key, fingerprint & mã đơn (36 cases)
    ├── test_order_rate_limit.py      # Kiểm thử Sliding-window POST/DELETE, đa luồng, dọn bộ nhớ & giới hạn 16.384 byte (10 cases)
    ├── test_order_schemas.py         # Kiểm thử Pydantic v2 strict validation, chống PII/giá client & camelCase (57 cases)
    ├── test_orders_api.py            # Kiểm thử chức năng & bảo mật 4 Order REST API, chunked ASGI 413, N+1, CORS/OpenAPI (17 cases)
    └── test_order_concurrency.py     # Kiểm thử Concurrency đa kết nối PostgreSQL, Rollback Fault Injection, Session & IntegrityError (15 cases)
```

---

## 7. Known Limitations (Giới hạn Kỹ thuật Hiện tại — Phạm vi Mini Full-stack MVP)

Các giới hạn dưới đây được ghi nhận minh bạch đúng phạm vi học tập & portfolio (không mở rộng ngoài MVP ở Giai đoạn 4D):

1. **Rate Limiting in-memory (`app/core/rate_limit.py`):** Trạng thái cửa sổ trượt lưu trong bộ nhớ của một tiến trình đơn, không chia sẻ giữa nhiều worker process và sẽ đặt lại khi khởi động lại server. Cần cân nhắc chuyển sang **Redis** khi triển khai nhiều worker hoặc phân tán.
2. **Sinh `X-Guest-Token` phía client:** Backend kiểm tra chặt cấu trúc 256-bit (64 ký tự hex hoặc base64url 32 byte), nhưng không thể tự bảo đảm nguồn ngẫu nhiên phía trình duyệt. Ở **Giai đoạn 5A**, Frontend bắt buộc sinh token bằng **`crypto.getRandomValues`**.
3. **Giới hạn của `DELETE /api/v1/orders`:** Endpoint này chỉ phục vụ xóa lịch sử đơn mô phỏng của phiên khách (xóa thật bảng `orders` + CASCADE `order_items`, đồng thời xóa các `idempotency_key` gắn trên đơn và **không hoàn tồn kho**). Khi phát triển sang hệ thống thương mại thật, cần nghiên cứu **Soft Delete**, tách bảng lưu **Idempotency** riêng và xây dựng **nghiệp vụ hủy đơn** có hoàn kho tường minh.
4. **Phòng tránh Deadlock (`SELECT ... FOR UPDATE`):** Khóa dòng `product_variants` theo thứ tự toàn cục `variant_id ASC` giúp giảm mạnh nguy cơ deadlock giữa các yêu cầu đặt hàng, nhưng không loại trừ tuyệt đối mọi khả năng deadlock trong hệ thống mở rộng. Cần cân nhắc bổ sung **`lock_timeout`** và **bounded retry** khi mở rộng quy mô.
5. **Cảnh báo `StarletteDeprecationWarning` (`httpx` vs `httpx2`):** Xuất phát từ `fastapi/testclient.py` trong dependency hiện tại khi chạy `pytest`; sẽ được xử lý trong đợt bảo trì dependencies riêng (không nâng cấp ngoài phạm vi MVP hiện tại).
