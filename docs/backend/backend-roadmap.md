# Kiến trúc & Lộ trình Backend — TIỆM NGÀY XƯA (Mini Full-stack MVP · Bản Cuối)

> **Dự án:** TIỆM NGÀY XƯA (*Tiem Ngay Xua Coffee* — `DESIGN WEB COFFEE`)  
> **Giai đoạn:** 4A — Database Design Refinement & Final Approval (định hướng cho GĐ 4B → 6)  
> **Nhánh Git:** `feat/phase-4a-database-design`  
> **Trạng thái:** **Đã được chủ dự án nghiệm thu chính thức (Approved)** — Hoàn thành Giai đoạn 4A trên nhánh `feat/phase-4a-database-design`, sẵn sàng tạo Pull Request vào `main` trước khi bắt đầu GĐ 4B *(Chưa cài thư viện Python/PostgreSQL, chưa tạo thư mục `backend/`, chưa chỉnh sửa `frontend/`)*.  
> **Tham chiếu đồng bộ:** [docs/backend/database-design.md](database-design.md), [docs/progress.md](../progress.md), [AGENTS.md](../../AGENTS.md).

---

## 1. Phạm vi Mini Full-stack MVP vs Future Roadmap

Dự án được định hướng là **dự án học tập Full-stack Web, Khoa học dữ liệu và portfolio cá nhân** chỉ dành cho bạn bè trải nghiệm, **không kinh doanh thực tế**. Kiến trúc giữ tối giản, dễ đọc, bảo mật chặt và không xây dựng thành phần thừa:

| Hạng mục | Trong Mini Full-stack MVP (4A → 6) | Tạm hoãn sang Future Roadmap (Sau V1.0) |
| :--- | :--- | :--- |
| **Cơ sở dữ liệu** | PostgreSQL **8 bảng** (`categories`, `products`, `product_variants`, `grind_options`, `product_grind_options`, `product_origins`, `orders`, `order_items`) | Bảng `users`, `origin_regions` CMS, `contact_messages`, `carts` máy chủ |
| **Product REST API** | Đọc danh mục, lọc đa tiêu chí (bao gồm nhiều vùng trồng qua `product_origins`), tìm kiếm, sắp xếp giá, chi tiết theo `slug`, sản phẩm liên quan | CRUD quản trị sản phẩm |
| **Order API mô phỏng** | Đặt đơn COD mô phỏng (`POST`), xem danh sách & chi tiết đơn (`GET`), xóa lịch sử đơn của phiên (`DELETE`); tính tiền 100% từ DB, khóa dòng trừ tồn kho, Idempotency chống trùng, **0 PII gửi lên/lưu DB** | Hủy đơn có hoàn kho, cổng thanh toán thật, phí vận chuyển thật, Email/OTP |
| **Bảo vệ phiên khách** | 1 `X-Guest-Token` 256-bit lưu dạng SHA-256 hash trong DB, chống IDOR, Rate Limit & giới hạn kích thước request | Authentication JWT, Đăng nhập/Đăng ký thật, RBAC, Admin Dashboard `/admin` |
| **Khoa học dữ liệu / AI** | Giữ sạch dữ liệu cảm quan & snapshot đơn hàng để sẵn sàng mở rộng | Hệ gợi ý ML, dự báo nhu cầu (lưu ý: đơn demo MVP không phải dữ liệu kinh doanh/hành vi thật để huấn luyện ML) |

---

## 2. Kiến trúc Backend Tinh gọn (3 Lớp Chuẩn)

Tuân thủ `AGENTS.md`: **`routers/` → `services/` → `models/`**, bổ sung `schemas/`, `core/`, `db/`. Không dùng Microservices, Repository/Factory phức tạp hay thư viện ngoài phạm vi MVP.

```text
backend/                         # (Chỉ khởi tạo từ Giai đoạn 4B sau khi nghiệm thu 4A)
├── .env.example                 # Mẫu cấu hình môi trường (KHÔNG commit .env thật)
├── pyproject.toml               # Hoặc requirements.txt tối giản, ghim phiên bản rõ
├── alembic.ini                  # Cấu hình Alembic migration
├── alembic/
│   ├── env.py                   # Nạp Base.metadata từ app/models
│   └── versions/
│       └── 0001_initial_8_tables.py
├── scripts/
│   └── seed.py                  # Seed idempotent (không ghi đè tồn kho; hỗ trợ --reset-stock cho CLI dev)
├── tests/
│   ├── conftest.py              # Fixture PostgreSQL kiểm thử cô lập
│   ├── test_health.py           # Kiểm thử /api/v1/health
│   ├── test_products_api.py     # Kiểm thử lọc 6 tiêu chí, multi-origin, sort, 404 slug
│   └── test_orders_api.py       # Kiểm thử Transaction, tồn kho chéo độ xay, Idempotency, Guest Token, DELETE
└── app/
    ├── main.py                  # Khởi tạo FastAPI, CORS, Rate Limit & giới hạn body size, đăng ký /api/v1
    ├── core/
    │   ├── config.py            # Đọc .env qua pydantic-settings (DATABASE_URL, CORS_ORIGINS, LIMITS)
    │   └── security.py          # Xác thực định dạng Guest Token 256-bit, SHA-256 hash, request_fingerprint, compare_digest
    ├── db/
    │   ├── base.py              # SQLAlchemy 2.0 DeclarativeBase
    │   └── session.py           # Engine, SessionLocal, dependency get_db()
    ├── models/                  # Lớp 3: SQLAlchemy 2.0 ORM (khớp 1:1 với 8 bảng trong database-design.md)
    │   ├── category.py          # Category
    │   ├── product.py           # Product, ProductVariant, GrindOption, ProductGrindOption, ProductOrigin
    │   └── order.py             # Order, OrderItem
    ├── schemas/                 # Hợp đồng Pydantic v2 (strict validation, không trả trường nhạy cảm)
    │   ├── common.py            # ErrorResponse chuẩn { detail, code, fieldErrors? }
    │   ├── product.py           # CategoryOut, ProductVariantOut, GrindOptionOut, ProductOut, ProductListOut
    │   └── order.py             # OrderCreateItemIn, OrderCreateIn, OrderItemOut, OrderOut, OrderCreatedOut
    ├── services/                # Lớp 2: Nghiệp vụ thuần túy & quản lý Transaction
    │   ├── product_service.py   # Truy vấn catalog, lọc product_origins & product_grind_options, sản phẩm liên quan
    │   └── order_service.py     # Idempotency, kiểm tra độ xay theo sản phẩm, FOR UPDATE trừ kho, xóa lịch sử phiên
    └── routers/                 # Lớp 1: HTTP endpoints dưới tiền tố /api/v1
        ├── health.py            # GET /api/v1/health
        ├── products.py          # GET /api/v1/categories, /api/v1/products*
        └── orders.py            # POST/GET/DELETE /api/v1/orders*
```

### Công nghệ Dự kiến

| Thành phần | Công nghệ | Lý do chọn |
| :--- | :--- | :--- |
| **Runtime** | Python `3.11+` / `3.12` | Thân thuộc với sinh viên Khoa học dữ liệu, hỗ trợ type hints hiện đại. |
| **API Framework** | `fastapi` + `uvicorn[standard]` | Hiệu năng tốt, tự sinh OpenAPI/Swagger (`/docs`), kết hợp mượt với Pydantic v2. |
| **ORM & Driver** | `sqlalchemy` `2.0+` + `psycopg[binary]` (v3) | Parameterized queries chống SQL Injection, hỗ trợ `SELECT ... FOR UPDATE`, cài gọn trên Windows. |
| **Migration** | `alembic` | Quản lý phiên bản lược đồ DB bài bản, có thể `upgrade` / `downgrade`. |
| **Cấu hình** | `pydantic-settings` | Quản lý `.env` an toàn, xác thực biến môi trường khi khởi động. |
| **Kiểm thử** | `pytest` + `httpx` | Kiểm thử API, Transaction, Idempotency và Anti-IDOR tự động. |
| **Database** | PostgreSQL `16` | Đúng công nghệ mục tiêu của dự án, mạnh về ràng buộc toàn vẹn & `JSONB`. |

---

## 3. API Contract Thống nhất (Tiền tố `/api/v1`)

Toàn bộ API dùng thống nhất tiền tố **`/api/v1`**, trao đổi JSON UTF-8, khóa JSON ở tầng response chuẩn hóa khớp với TypeScript interfaces hiện tại của Frontend (`camelCase` qua Pydantic alias) để Giai đoạn 5A nối API mà **không phải sửa giao diện UI**.

### 3.1. Nhóm Hệ thống & Sản phẩm (`Giai đoạn 4B – 4C`)

| Method | Endpoint | Tham số / Query | Response & Mã trạng thái |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | — | `200 OK`: `{ "status": "ok", "database": "connected" }` (hoặc `503` nếu DB lỗi). |
| `GET` | `/api/v1/categories` | — | `200 OK`: Mảng 4 `CategoryOut` sắp xếp theo `sort_order`. |
| `GET` | `/api/v1/products` | `q`, `origin` (`cau-dat`\|`buon-ma-thuot`\|`son-la`\|`khe-sanh`), `bean` (`robusta`\|`arabica`\|`blend`), `format` (`whole_bean`\|`ground`), `roast` (`light`\|`medium`\|`dark`), `brew` (`phin`\|`espresso`\|`pour_over`\|`cold_brew`), `stock` (`all`\|`in_stock`), `sort` (`default`\|`price_asc`\|`price_desc`), `featured` (`true`\|`false`), `category` | `200 OK`: `{ "items": ProductOut[], "total": int }`. Mỗi `ProductOut` chứa `variants[]`, `grindOptions[]`, `recommendedBrews[]`, `originCodes[]` (kết hợp `originLabel`). Lọc `origin` truy vấn qua `product_origins`; lọc `brew` truy vấn qua `product_grind_options` + `grind_options.brew_method`. |
| `GET` | `/api/v1/products/{slug}` | `slug` | `200 OK`: `ProductOut` đầy đủ; `404 Not Found` nếu `slug` không tồn tại hoặc `is_active = FALSE`. |
| `GET` | `/api/v1/products/{slug}/related` | `limit` (mặc định `3`, tối đa `6`) | `200 OK`: Mảng `ProductOut[]` ưu tiên cùng `brew_method`, cùng vùng `product_origins`, cùng `roast_level` và còn hàng. |

### 3.2. Nhóm Đơn hàng Mô phỏng (`Giai đoạn 4D`)

#### Quy tắc bảo mật chung cho mọi API `/api/v1/orders*`
* **Frontend tự sinh & lưu `X-Guest-Token` 256-bit trước đơn đầu tiên:** `X-Guest-Token` là header **bắt buộc** đối với **tất cả** API đơn hàng (`POST`, `GET`, `DELETE`); thiếu hoặc sai định dạng trả `401 Unauthorized`.
* **Không bao giờ truyền `X-Guest-Token` qua URL** (chỉ qua HTTP Header).
* **Không bao giờ log raw token hoặc `guest_session_hash`**.
* **Không bao giờ trả `guest_session_hash` hoặc `request_fingerprint` trong `OrderOut`**.
* **Không nhận thông tin cá nhân nhận hàng** (`fullName`, `phone`, `email`, `province`, `address`, `note`) trong request body — Frontend validate trải nghiệm cục bộ bằng dữ liệu mẫu rồi chỉ gửi dữ liệu nghiệp vụ đơn hàng lên Backend.
* **Giới hạn Idempotency sau khi xóa lịch sử:** Khi chạy `DELETE /api/v1/orders`, các `idempotency_key` cũ bị xóa theo đơn; Frontend không được tự động retry yêu cầu đặt hàng cũ sau khi đã xóa lịch sử.

| Method | Endpoint | Headers | Request / Response & Mã trạng thái |
| :---: | :--- | :--- | :--- |
| `POST` | `/api/v1/orders` | `X-Guest-Token` *(bắt buộc — 256-bit do Frontend sinh & lưu trước khi gửi đơn đầu tiên)*<br>`Idempotency-Key` *(bắt buộc, 16–128 ký tự — tái sử dụng cho double-click/retry của cùng lượt đặt hàng)* | **Body (Pydantic `extra="forbid"`):**<br>`{ "items": [{ "variantId": 1011, "grindCode": "phin", "quantity": 2 }], "paymentMethod": "cod_simulated" }`<br>**Validation & Transaction Backend:** `1..20` dòng, `1..20` gói/dòng, tổng `<= 50` gói, kiểm tra Idempotency sớm → khóa dòng `product_variants FOR UPDATE` → **kiểm tra lại Idempotency ngay sau khi khóa tồn kho, trước khi trả lỗi hết hàng** → xác minh biến thể/sản phẩm active & `(product_id, grindCode)` hợp lệ → kiểm tra & trừ tồn kho cộng dồn chéo độ xay → lưu đơn.<br>**Response:**<br>• `201 Created`: `{ "order": OrderOut, "replayed": false }`<br>• `200 OK` (header `Idempotent-Replayed: true`): `{ "order": OrderOut, "replayed": true }` nếu trùng `(guest_session_hash, idempotency_key)` + trùng `request_fingerprint`.<br>• `401 Unauthorized`: Thiếu hoặc sai định dạng `X-Guest-Token`.<br>• `409 Conflict`: Hết hàng / vượt tồn kho, hoặc dùng lại `Idempotency-Key` với nội dung đơn khác.<br>• `422 Unprocessable Entity`: Sai schema hoặc vượt giới hạn số lượng.<br>• `429 Too Many Requests`: Vượt ngưỡng Rate Limit. |
| `GET` | `/api/v1/orders` | `X-Guest-Token` *(bắt buộc)* | **Query:** `q` (tìm theo `orderCode`), `status`, `sort` (`newest`\|`oldest`).<br>**Response:**<br>• `200 OK`: `{ "items": OrderOut[], "total": int }` — chỉ trả các đơn có `guest_session_hash == sha256(X-Guest-Token)`.<br>• `401 Unauthorized`: Thiếu hoặc sai định dạng `X-Guest-Token`. |
| `GET` | `/api/v1/orders/{order_code}` | `X-Guest-Token` *(bắt buộc)* | **Response:**<br>• `200 OK`: `OrderOut` kèm `items[]` snapshot nếu `order_code` thuộc đúng `guest_session_hash`.<br>• `404 Not Found`: Không tồn tại **hoặc** thuộc phiên khách khác (không trả `403` để chống dò mã đơn).<br>• `401 Unauthorized`: Thiếu hoặc sai định dạng `X-Guest-Token`. |
| `DELETE` | `/api/v1/orders` | `X-Guest-Token` *(bắt buộc)* | **Hành vi (Phương án B — Xóa lịch sử phiên):** Xóa thật toàn bộ bản ghi `orders` (và `order_items` qua `ON DELETE CASCADE`) thuộc đúng `guest_session_hash` này.<br>• **Không** ảnh hưởng đơn khách khác.<br>• **Không** chạm vào giỏ hàng `tnx_cart_v1`.<br>• **Không** tự động hoàn `stock_quantity` *(xóa lịch sử khác với hủy đơn hàng)*.<br>**Response:** `200 OK`: `{ "deletedCount": int }`; `401 Unauthorized` nếu thiếu token hợp lệ; `429` nếu vượt Rate Limit. |

---

## 4. Kế hoạch Migration & Seed Dữ liệu (`Giai đoạn 4B`)

1. **Migration đầu tiên (`alembic/versions/0001_initial_8_tables.py`):**
   * Tạo đủ 8 bảng (`categories`, `products`, `product_variants`, `grind_options`, `product_grind_options`, `product_origins`, `orders`, `order_items`) với toàn bộ `PK`, `FK` (`ON DELETE` / `ON UPDATE`), `UNIQUE`, `CHECK`, `Index` và `Partial Unique Index` `uq_product_default_grind`.
   * **Kiểm thử Alembic an toàn:** Chỉ thực hiện kiểm thử `alembic downgrade base` → `alembic upgrade head` trên **database kiểm thử riêng biệt**, tuyệt đối **không** chạy `downgrade` phá hủy trên database đang chứa dữ liệu cần giữ.
2. **Script Seed Idempotent (`backend/scripts/seed.py`):**
   * Chèn chính xác `4` danh mục (`1..4`), `5` độ xay (`1..5`), `4` sản phẩm (`101..104`), `10` biến thể (`1011..1042`), `9` liên kết `product_grind_options`, `5` liên kết `product_origins` (`101→buon-ma-thuot`, `102→cau-dat`, `103→son-la` + `103→dak-lak`, `104→khe-sanh`).
   * **Bảo vệ tồn kho khi chạy lại seed:** Mặc định `python scripts/seed.py` dùng `ON CONFLICT DO UPDATE` chỉ cập nhật thông tin mô tả, **không ghi đè `stock_quantity`** của các biến thể đã có.
   * **Kiểm tra điều kiện bất biến sau khi seed:** Tự động assert mỗi sản phẩm active có `>= 1` biến thể, `>= 1` vùng trồng, `>= 1` độ xay và **đúng 1** `is_default = TRUE`.
   * **Đồng bộ Identity Sequence:** Gọi `setval(pg_get_serial_sequence(...), COALESCE(MAX(id), 1))` cho `categories`, `grind_options`, `products`, `product_variants`.
   * **Khôi phục tồn kho cho kiểm thử cục bộ:** Chỉ hỗ trợ qua cờ CLI `python scripts/seed.py --reset-stock` (không bao giờ mở thành API HTTP công khai).

---

## 5. Kế hoạch Kiểm thử Backend & Toàn Hệ thống (`Giai đoạn 4C – 5B`)

| Nhóm kiểm thử | Kịch bản bắt buộc phải PASS (`pytest`) |
| :--- | :--- |
| **Product API (4C)** | Đủ 4 danh mục, 4 sản phẩm, 10 biến thể; lọc kết hợp 6 tiêu chí; lọc `origin=son-la` trả `[103]` và `origin=buon-ma-thuot` trả `[101]` (không lẫn); lọc `brew=phin` trả `[101, 103]`; sort giá `asc/desc`; `slug` lạ trả `404`. |
| **Order Transaction & Tồn kho (4D)** | Tạo đơn hợp lệ trừ đúng `stock_quantity`; đặt 2 độ xay khác nhau trên cùng `variant_id` cộng dồn trừ kho đúng tổng; vượt tồn kho trả `409` và **rollback 100%** (tồn kho không đổi); độ xay không hợp lệ với sản phẩm trả `422/400`; giá gửi từ client bị từ chối (`extra="forbid"`) và giá đơn luôn tính từ DB. |
| **Idempotency & Concurrency (4D)** | (1) Gửi lặp cùng `(X-Guest-Token, Idempotency-Key)` + cùng payload trả lại đúng đơn cũ (`replayed=true`), tồn kho chỉ trừ **1 lần**; (2) Gửi cùng key nhưng khác payload trả `409 Conflict`; (3) **Mất phản hồi của đơn đầu tiên:** đơn đầu thành công trên server (kể cả khi tồn kho về `0`), client retry bằng đúng `X-Guest-Token` & `Idempotency-Key` ban đầu → server replay đúng đơn đã tạo, không báo nhầm hết hàng và không trừ kho lần hai; (4) **Hai request đồng thời đặt hết lượng tồn kho cuối cùng:** nếu cùng `(X-Guest-Token, Idempotency-Key)` (double-click), request thứ hai kiểm tra lại Idempotency sau `FOR UPDATE` và replay đơn thành công (không báo nhầm `409` hết hàng); nếu khác phiên/key, đúng 1 request thành công (`201`), request còn lại bị chặn `409 Conflict`, tồn kho dừng đúng ở `0` (không âm). |
| **Guest Token & Zero PII (4D)** | Thiếu `X-Guest-Token` ở bất kỳ `POST`/`GET`/`DELETE` nào trả `401`; dùng `X-Guest-Token` của khách B đọc `order_code` của khách A trả `404`; `DELETE /api/v1/orders` của khách A chỉ xóa đơn của A (và các `idempotency_key` gắn kèm), giữ nguyên đơn của B và giữ nguyên `stock_quantity`; xác nhận DB không chứa cột PII và `OrderOut` không lộ `guest_session_hash`. |
| **Tích hợp E2E (5B)** | Luồng trình duyệt đầy đủ `/ → /products → /products/:slug → /cart → /checkout → /order-confirmation/:code → /account` (tìm mã đơn, xem chi tiết, tải lại trang, xóa lịch sử có xác nhận, kiểm tra giỏ hàng không bị ảnh hưởng), kiểm tra CORS, lỗi tắt Backend hiện nút *"Thử lại"*, và chạy hồi quy `npm --prefix frontend run test:qa`. |

---

## 6. Lộ trình Chi tiết từ Giai đoạn 4B đến Portfolio Release V1.0

| Giai đoạn | Nhánh Git dự kiến | Trọng tâm triển khai | Tiêu chí Hoàn thành (DoD) |
| :--- | :--- | :--- | :--- |
| **GĐ 4A** *(Đã nghiệm thu)* | `feat/phase-4a-database-design` | Thiết kế 8 bảng, 2 sơ đồ ERD, Data Dictionary, API Contract `/api/v1`, cập nhật `progress.md`. | **Đã nghiệm thu** — tạo PR vào `main` và chờ chủ dự án xác nhận merge. |
| **GĐ 4B** | `feat/phase-4b-backend-setup` | Cài môi trường Python + PostgreSQL cục bộ, tạo `backend/` 3 lớp, SQLAlchemy models (8 bảng), Alembic migration `0001`, `scripts/seed.py`, `GET /api/v1/health`. | `alembic upgrade head` sạch (chỉ test `downgrade` trên DB kiểm thử riêng biệt), seed chuẩn 4/5/4/10/9/5 bản ghi, `/api/v1/health` trả `200 OK`, `.env` nằm trong `.gitignore`. |
| **GĐ 4C** | `feat/phase-4c-product-api` | Triển khai `/api/v1/categories`, `/api/v1/products`, `/api/v1/products/{slug}`, `/api/v1/products/{slug}/related` + `test_products_api.py`. | Swagger `/docs` & `pytest` PASS 100% các bộ lọc (bao gồm `product_origins` & `product_grind_options`). |
| **GĐ 4D** | `feat/phase-4d-order-api` | Triển khai `POST/GET/DELETE /api/v1/orders`, `GET /api/v1/orders/{order_code}`, Transaction `FOR UPDATE`, Idempotency, Guest Token SHA-256, Rate Limit + `test_orders_api.py`. | Toàn bộ kịch bản tồn kho chéo độ xay, Idempotency, Anti-IDOR, Zero PII và `DELETE` PASS trong `pytest`. |
| **GĐ 5A** | `feat/phase-5a-frontend-api-integration` | Thêm `apiClient.ts`, nối `productService`, `cartService`, `orderService` sang `/api/v1`, quản lý `tnx_guest_token_v1` & `Idempotency-Key`. **Không gửi PII lên Backend; giữ nguyên 100% UI Dark Cinematic Luxury đã Freeze.** | Website chạy dữ liệu thật từ PostgreSQL, đủ 4 trạng thái `Loading/Error/Empty/Out of Stock`, `npm run build` PASS. |
| **GĐ 5B** | `test/phase-5b-system-qa` | Kiểm thử toàn hệ thống Frontend ↔ FastAPI ↔ PostgreSQL, CORS, lỗi mạng, cập nhật tồn kho thật, bảo mật log/header & hồi quy `test:qa` + `pytest`. | Báo cáo kiểm thử toàn hệ thống PASS, 0 lỗi Console/Server. |
| **GĐ 6** | `release/v1.0-portfolio` | Rà soát bảo mật HTTPS/CORS/`.env`, cập nhật `README.md`, triển khai công khai (Frontend tĩnh + FastAPI + Managed PostgreSQL) & phát hành **Portfolio Release V1.0**. | Bạn bè trải nghiệm ổn định trên URL công khai, đặt đơn mô phỏng lưu thật vào PostgreSQL và xem/xóa lịch sử của chính mình. |

> **Ghi chú về Khoa học dữ liệu & AI:** Dự án chuẩn bị cấu trúc bảng sạch (điểm cảm quan, vùng trồng đa trị, độ xay, snapshot đơn hàng) để sinh viên thực hành SQL/Python phân tích cấu trúc dữ liệu. Tuy nhiên, dữ liệu đơn hàng thử nghiệm trong bản MVP **không phải doanh thu thật, không phải hành vi khách hàng thật và không đủ quy mô để huấn luyện hay đánh giá mô hình Machine Learning**.
