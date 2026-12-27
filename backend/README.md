# Backend — TIỆM NGÀY XƯA (Mini Full-stack MVP)

> **Ngăn xếp công nghệ:** Python `3.12.10` + FastAPI + PostgreSQL `16` + SQLAlchemy `2.0` + Psycopg `3` + Alembic + Pydantic `v2` + Pytest.  
> **Trạng thái hiện tại (Giai đoạn 4C.4.2 — Mở rộng danh mục 4 → 8 sản phẩm):** Đã hoàn thiện Backend Foundation (PR #5), Product REST API (PR #6) và mở rộng đồng bộ danh mục lên **8 sản phẩm / 18 biến thể / 64 bản ghi danh mục** (`0` thay đổi schema/migration, `0` đơn hàng), vượt qua **`80/80` pytest** trên `tiem_ngay_xua_test`, xác minh Seed idempotent & `alembic check` trên cả hai database và kiểm thử HTTP thực tế trên `127.0.0.1:8000`.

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

# Chạy toàn bộ bộ kiểm thử tự động (Constraints, Seed, Health, Product API) trên tiem_ngay_xua_test
.\backend\.venv\Scripts\python.exe -m pytest backend/tests -v

# Chạy riêng bộ kiểm thử Product REST API
.\backend\.venv\Scripts\python.exe -m pytest backend/tests/test_products_api.py -v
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

### Các Endpoint hiện có (Giai đoạn 4B–4C)

| Method & Path | Mô tả | Tham số Query / Path chính |
| :--- | :--- | :--- |
| `GET /api/v1/health` | Kiểm tra tình trạng API và kết nối PostgreSQL (`200` / `503`) | — |
| `GET /api/v1/categories` | Trả về 4 danh mục cà phê theo đúng thứ tự `sort_order` | — |
| `GET /api/v1/products` | Danh sách sản phẩm kèm biến thể, độ xay, đa vùng trồng & tổng `total` | `q`, `category` *(N9)*, `format`, `brew`, `origin`, `bean`, `roast`, `stock` (`all`/`in_stock`), `featured`, `sort` (`default`/`price_asc`/`price_desc`), `limit` (`1..50`), `offset` (`>=0`) |
| `GET /api/v1/products/{slug}` | Chi tiết 1 sản phẩm đang hoạt động kèm đủ biến thể active (`404` nếu không tồn tại/ẩn) | `slug` (`1–120` ký tự, khớp `^[a-z0-9-]+$`) |
| `GET /api/v1/products/{slug}/related` | Gợi ý sản phẩm liên quan theo điểm tương đồng vùng trồng/hạt/mức rang/kiểu pha (loại trừ chính nó) | `slug` (`1–120` ký tự), `limit` (`1–6`, mặc định `3`) |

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
│   ├── main.py                    # Khởi tạo FastAPI, lifespan shutdown, CORS & gắn router /api/v1
│   ├── core/
│   │   └── config.py              # Đọc .env qua pydantic-settings (SecretStr, URL.create, chặn postgres)
│   ├── db/
│   │   ├── base.py                # SQLAlchemy 2.0 DeclarativeBase + NAMING_CONVENTION
│   │   └── session.py             # SQLAlchemy Engine (psycopg 3), sessionmaker, get_db()
│   ├── models/                    # Lớp 3 (ORM): 8 bảng PostgreSQL (category.py, product.py, order.py)
│   ├── schemas/
│   │   ├── common.py              # Pydantic v2 HealthResponse
│   │   └── product.py             # CategoryOut, ProductOut, ProductVariantOut, GrindOptionOut, ProductListOut
│   ├── services/
│   │   └── product_service.py     # Lớp 2 (Nghiệp vụ): lọc/tìm kiếm/sắp xếp, EXISTS, selectinload, related scoring
│   └── routers/
│       ├── health.py              # Lớp 1 (HTTP): GET /api/v1/health (200/503, không lộ thông tin nhạy cảm)
│       └── products.py            # Lớp 1 (HTTP): 4 endpoint danh mục & sản phẩm /api/v1/categories, /api/v1/products*
├── scripts/
│   ├── seed_data.py               # 64 bản ghi danh mục (8 SP / 18 biến thể) đối chiếu 1:1 với mockProducts.ts (0 đơn hàng)
│   └── seed.py                    # Script Seed idempotent, 1 transaction, kiểm tra xung đột & đồng bộ sequence
└── tests/
    ├── test_database_constraints.py  # Kiểm thử PK, FK, UK, CHECK, Partial UK, Multi-origin & Idempotency
    ├── test_seed.py                  # Kiểm thử Seed 64 bản ghi, idempotent, giữ nguyên tồn kho, sequence & rollback
    ├── test_health.py                # Kiểm thử FastAPI, /api/v1/health (200 & 503), Swagger, ReDoc & CORS
    └── test_products_api.py          # Kiểm thử 4 endpoint Product API (62 cases: 8 SP, lọc, tìm kiếm, N9, inactive, 422, N+1)
```
