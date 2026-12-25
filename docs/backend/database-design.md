# Thiết kế Cơ sở Dữ liệu PostgreSQL — TIỆM NGÀY XƯA (Giai đoạn 4A · Bản Tinh chỉnh Cuối)

> **Dự án:** TIỆM NGÀY XƯA (*Tiem Ngay Xua Coffee* — `DESIGN WEB COFFEE`)  
> **Giai đoạn:** 4A — Database Analysis, Refinement & Final Approval (Mini Full-stack MVP)  
> **Nhánh Git:** `feat/phase-4a-database-design` (tách từ `main` `512f70f` sau **Frontend Freeze**)  
> **Trạng thái:** **Đã được chủ dự án nghiệm thu chính thức (Approved)** — Hoàn thành thiết kế Giai đoạn 4A trên nhánh `feat/phase-4a-database-design`, sẵn sàng tạo Pull Request vào `main` trước khi bắt đầu Giai đoạn 4B *(Chưa cài thư viện, chưa tạo Database thật, chưa viết mã Backend, chưa chỉnh sửa `frontend/`)*.  
> **Nguồn đối chiếu mã nguồn thực tế:** `frontend/src/types/{coffee,cart,order}.ts`, `frontend/src/data/mockProducts.ts`, `frontend/src/services/{product,cart,order}Service.ts`, `frontend/src/context/CartContext.tsx`, `frontend/src/utils/catalogQuery.ts`, `frontend/src/pages/{Products,ProductDetail,Checkout,Account,OrderConfirmation}Page.tsx`.

---

## 1. Phân tích Nghiệp vụ & Các Quyết định Kiến trúc Đã Chốt

### 1.1. Tóm tắt 4 Quyết định Kiến trúc chính thức (Đã chốt từ chủ dự án)

| # | Hạng mục | Quyết định chính thức | Ảnh hưởng trực tiếp đến Database & API |
| :---: | :--- | :--- | :--- |
| **1** | **Quyền riêng tư (Zero PII)** | Không lưu bất kỳ dữ liệu cá nhân hay văn bản tự do của người kiểm thử xuống PostgreSQL. | Loại bỏ `shipping_province_demo` và `demo_note` khỏi `orders`. Checkout vẫn giữ trải nghiệm điền dữ liệu mẫu và validate trên Frontend; `POST /api/v1/orders` **chỉ nhận** `items` (`variantId`, `grindCode`, `quantity`) + `paymentMethod`, không gửi thông tin cá nhân lên Backend. |
| **2** | **Bảo vệ đơn hàng không đăng nhập** | Đơn giản hóa còn **1 Guest Token 256-bit** mỗi phiên trình duyệt do **Frontend tự sinh và lưu cục bộ trước khi gửi đơn đầu tiên**, chỉ lưu **SHA-256 hash** trong DB, gửi qua header `X-Guest-Token`. | Loại bỏ `access_token_hash` và `X-Order-Token`. **`X-Guest-Token` bắt buộc đối với mọi API đơn hàng (`POST`, `GET`, `DELETE`)**; chống IDOR, bảo đảm retry đơn đầu tiên không bị mất khớp phiên, không truyền token qua URL, không log token/hash, không trả hash trong response. Không làm JWT hay bảng `users`. |
| **3** | **Xóa lịch sử đơn hàng** | Chọn **Phương án B** — xóa thật các đơn demo thuộc đúng `X-Guest-Token` đã xác minh. | Bổ sung `DELETE /api/v1/orders` (có xác nhận trước khi xóa). Không ảnh hưởng đơn khách khác, không xóa giỏ hàng `tnx_cart_v1`, **không tự hoàn tồn kho** (phân biệt rõ *xóa lịch sử* vs *hủy đơn hàng*). |
| **4** | **Tiền tố REST API** | Thống nhất dùng **`/api/v1`**. | Toàn bộ 9 endpoint công khai dùng chuẩn `/api/v1/...` đồng bộ xuyên suốt tài liệu. |

### 1.2. Thực tế dữ liệu & Quy tắc nghiệp vụ đối chiếu từ mã nguồn Frontend
* **Danh mục & Sản phẩm hiện có (`mockProducts.ts`):** `4` danh mục (`id=1..4`), `4` sản phẩm (`id=101..104`), chính xác **`10` biến thể khối lượng** (`3 + 2 + 3 + 2`, `id=1011..1042`, gồm 2 biến thể *Arabica Khe Sanh* có `stockQuantity=0`), `5` lựa chọn độ xay chuẩn (`whole_bean`, `phin`, `espresso`, `pour_over`, `cold_brew`) và `9` liên kết sản phẩm–độ xay.
* **Sản phẩm phối trộn nhiều vùng trồng:** *Phối Trộn Ngày Xưa (70/30)* (`id=103`) có `origin: 'Đắk Lắk & Sơn La'` — gồm **2 vùng địa lý** (`Đắk Lắk` và `Sơn La`). Việc lưu một cột đơn trị `origin_region_code` trên `products` không đủ để phản ánh trung thực cà phê phối trộn; do đó tách thành bảng liên kết **`product_origins(product_id, origin_code)`**.
* **Tồn kho chéo độ xay:** Tồn kho chỉ nằm trên `product_variants.stock_quantity`. Cùng một `variant_id` nhưng khác độ xay (`grind_option_id`) nằm ở 2 dòng `order_items` riêng biệt, nhưng khi đặt hàng Backend phải **cộng dồn số lượng theo `variant_id`** và trừ kho trong cùng một Transaction.
* **Chống đặt hàng trùng (Idempotency):** Bổ sung `idempotency_key` + `request_fingerprint` với khóa duy nhất ghép `(guest_session_hash, idempotency_key)` trên `orders` để xử lý an toàn trường hợp double-click, mất kết nối hoặc trình duyệt tự retry.

---

## 2. Danh sách 8 Bảng Cuối cùng & Chức năng

| STT | Tên bảng | Loại bảng | Chức năng & Lý do tồn tại trong MVP |
| :---: | :--- | :--- | :--- |
| **1** | **`categories`** | Danh mục gốc | Lưu 4 nhóm cà phê hiển thị (`Nguyên hạt`, `Rang xay pha phin`, `Rang xay pha máy`, `Rang xay pha giấy lọc & ủ lạnh`). |
| **2** | **`products`** | Thực thể chính | Lưu thông tin cốt lõi của từng dòng cà phê (tên, `slug`, `format`, `origin_label` hiển thị, `bean_category`, `bean_type_label`, sơ chế, mức rang, 3 điểm cảm quan `1–5`, `flavor_notes`, thông tin ảnh WebP). |
| **3** | **`product_variants`** | Thực thể con (`1-N`) | Lưu từng gói khối lượng (`250g / 500g / 1000g`), `sku` duy nhất, đơn giá `price_vnd` (`BIGINT`) và `stock_quantity` (`>= 0`). Nguồn chân lý duy nhất cho giá và tồn kho. |
| **4** | **`grind_options`** | Bảng tham chiếu | Lưu 5 cỡ xay/dạng hạt chuẩn (`whole_bean`, `phin`, `espresso`, `pour_over`, `cold_brew`) kèm ánh xạ `brew_method`. Không chứa tồn kho. |
| **5** | **`product_grind_options`** | Liên kết (`N-N`) | Gắn từng sản phẩm với đúng các độ xay/kiểu pha hỗ trợ (`is_default`, `sort_order`). Vừa phục vụ chọn độ xay, vừa phục vụ lọc `/products?brew=...`. |
| **6** | **`product_origins`** | Liên kết đa trị (`1-N`) | Lưu các mã vùng trồng chuẩn hóa gắn với từng sản phẩm, hỗ trợ chính xác cả cà phê đơn nguồn (1 vùng) lẫn cà phê phối trộn (nhiều vùng như *Đắk Lắk & Sơn La*). |
| **7** | **`orders`** | Giao dịch (Header) | Lưu đầu mục đơn hàng COD mô phỏng: `order_code`, `guest_session_hash` (SHA-256), `idempotency_key`, `request_fingerprint`, trạng thái, tổng số lượng và tổng tiền VND. **0 cột PII.** |
| **8** | **`order_items`** | Giao dịch (Detail) | Lưu chi tiết dòng đơn hàng qua `variant_id` + `grind_option_id` (đã loại bỏ `product_id` dư thừa vì suy ra qua `product_variants.product_id`) kèm 7 cột snapshot bất biến và thành tiền dòng. |

### Các bảng chủ đích KHÔNG tạo trong MVP
* **`users`:** Tạm hoãn đăng nhập/đăng ký thật & JWT theo Roadmap Mini Full-stack MVP (`512f70f`).
* **`origin_regions` & `taste_guide_profiles`:** Nội dung biên tập tĩnh cố định 4 mục, chưa có Admin CMS để sửa.
* **`flavor_notes` tách bảng:** 4 sản phẩm có 12 cụm mô tả vị không trùng lặp hoàn toàn, lưu `JSONB` gọn nhẹ hơn.
* **`contact_messages` / `carts` / `idempotency_keys` tách riêng:** Chưa có nhu cầu nghiệp vụ trong phạm vi MVP; tránh tăng độ phức tạp không cần thiết.

---

## 3. Sơ đồ ERD Hoàn chỉnh (Ký pháp Crow's Foot & Mermaid)

### Quy ước ký pháp Crow's Foot
* **`||`** *(Chính xác 1 — bắt buộc)*: Mỗi bản ghi ở phía bên kia phải gắn với đúng 1 bản ghi ở phía này.
* **`o{`** *(0 hoặc nhiều — tùy chọn)*: Có thể chưa có bản ghi con nào (VD: biến thể hết hàng chưa có đơn nào).
* **`|{`** *(1 hoặc nhiều — bắt buộc)*: Bắt buộc có ít nhất 1 bản ghi con (VD: mỗi sản phẩm có ít nhất 1 biến thể, 1 độ xay, 1 vùng trồng; mỗi đơn hàng có ít nhất 1 dòng hàng).
* **Ký hiệu khóa:** `PK` (Primary Key), `FK` (Foreign Key), `UK` (Unique Key), và chú thích **`Composite PK`** / **`Composite UK`** / **`Partial UK`**.

---

### 3.1. Sơ đồ A — ERD Tổng quan (8 Bảng & Quan hệ Crow's Foot)

```mermaid
erDiagram
    categories ||--o{ products : "1-N · phan loai"
    products ||--|{ product_variants : "1-N · co quy cach"
    products ||--|{ product_grind_options : "1-N · ho tro do xay"
    grind_options ||--o{ product_grind_options : "1-N · ap dung cho"
    products ||--|{ product_origins : "1-N · thuoc vung trong"
    orders ||--|{ order_items : "1-N · gom cac dong"
    product_variants ||--o{ order_items : "1-N · ban theo bien the"
    grind_options ||--o{ order_items : "1-N · chon co xay"
```

---

### 3.2. Sơ đồ B — ERD Chi tiết (Thuộc tính, Kiểu dữ liệu PostgreSQL, PK, FK, UK, Composite Key)

```mermaid
erDiagram
    categories ||--o{ products : "1-N · category_id"
    products ||--|{ product_variants : "1-N · product_id"
    products ||--|{ product_grind_options : "1-N · product_id"
    grind_options ||--o{ product_grind_options : "1-N · grind_option_id"
    products ||--|{ product_origins : "1-N · product_id"
    orders ||--|{ order_items : "1-N · order_id"
    product_variants ||--o{ order_items : "1-N · variant_id"
    grind_options ||--o{ order_items : "1-N · grind_option_id"

    categories {
        SMALLINT id PK "IDENTITY · NOT NULL"
        VARCHAR slug UK "VARCHAR(60) · NOT NULL"
        VARCHAR name "VARCHAR(120) · NOT NULL"
        VARCHAR format_label "VARCHAR(60) · NOT NULL"
        TEXT short_description "NOT NULL"
        VARCHAR recommended_for "VARCHAR(120) · NOT NULL"
        SMALLINT sort_order "NOT NULL · DEFAULT 0"
        TIMESTAMPTZ created_at "NOT NULL · DEFAULT NOW"
        TIMESTAMPTZ updated_at "NOT NULL · DEFAULT NOW"
    }

    products {
        INTEGER id PK "IDENTITY · NOT NULL"
        SMALLINT category_id FK "NOT NULL · -> categories.id"
        VARCHAR slug UK "VARCHAR(120) · NOT NULL"
        VARCHAR name "VARCHAR(160) · NOT NULL"
        VARCHAR format "VARCHAR(20) · whole_bean|ground"
        VARCHAR origin_label "VARCHAR(120) · Hien thi vung trong"
        VARCHAR bean_category "VARCHAR(20) · robusta|arabica|blend"
        VARCHAR bean_type_label "VARCHAR(160) · NOT NULL"
        VARCHAR process_method "VARCHAR(120) · NOT NULL"
        VARCHAR roast_level "VARCHAR(20) · light|medium|dark"
        VARCHAR roast_label "VARCHAR(60) · NOT NULL"
        SMALLINT acidity_score "NOT NULL · CHECK 1..5"
        SMALLINT bitterness_score "NOT NULL · CHECK 1..5"
        SMALLINT body_score "NOT NULL · CHECK 1..5"
        JSONB flavor_notes "NOT NULL · JSON array"
        TEXT short_description "NOT NULL"
        VARCHAR image_url "VARCHAR(255) · NOT NULL"
        VARCHAR image_alt "VARCHAR(255) · NOT NULL"
        VARCHAR image_caption "VARCHAR(255) · NOT NULL"
        SMALLINT image_width "NOT NULL · DEFAULT 800"
        SMALLINT image_height "NOT NULL · DEFAULT 1000"
        BOOLEAN is_featured "NOT NULL · DEFAULT FALSE"
        BOOLEAN is_active "NOT NULL · DEFAULT TRUE"
        VARCHAR badge_text "VARCHAR(60) · NULL"
        TIMESTAMPTZ created_at "NOT NULL · DEFAULT NOW"
        TIMESTAMPTZ updated_at "NOT NULL · DEFAULT NOW"
    }

    product_variants {
        INTEGER id PK "IDENTITY · NOT NULL"
        INTEGER product_id FK,UK "NOT NULL · -> products.id · Composite UK"
        VARCHAR sku UK "VARCHAR(40) · NOT NULL"
        SMALLINT weight_grams UK "250|500|1000 · Composite UK"
        BIGINT price_vnd "NOT NULL · VND > 0"
        INTEGER stock_quantity "NOT NULL · >= 0 · Nguon ton kho duy nhat"
        BOOLEAN is_active "NOT NULL · DEFAULT TRUE"
        TIMESTAMPTZ created_at "NOT NULL · DEFAULT NOW"
        TIMESTAMPTZ updated_at "NOT NULL · DEFAULT NOW"
    }

    grind_options {
        SMALLINT id PK "IDENTITY · NOT NULL"
        VARCHAR code UK "VARCHAR(30) · NOT NULL"
        VARCHAR label "VARCHAR(100) · NOT NULL"
        TEXT hint "NOT NULL"
        VARCHAR brew_method UK "VARCHAR(30) · NULL neu whole_bean"
        BOOLEAN is_whole_bean "NOT NULL · DEFAULT FALSE"
        SMALLINT sort_order "NOT NULL · DEFAULT 0"
    }

    product_grind_options {
        INTEGER product_id PK,FK "Composite PK · -> products.id"
        SMALLINT grind_option_id PK,FK "Composite PK · -> grind_options.id"
        BOOLEAN is_default "NOT NULL · Partial UK toi da 1/product"
        SMALLINT sort_order "NOT NULL · DEFAULT 0"
    }

    product_origins {
        INTEGER product_id PK,FK "Composite PK · -> products.id"
        VARCHAR origin_code PK "VARCHAR(30) · Composite PK · CHECK hop le"
    }

    orders {
        BIGINT id PK "IDENTITY · NOT NULL"
        VARCHAR order_code UK "VARCHAR(36) · NOT NULL"
        CHAR guest_session_hash UK "CHAR(64) · SHA-256 · Composite UK"
        VARCHAR idempotency_key UK "VARCHAR(128) · Composite UK voi guest_session_hash"
        CHAR request_fingerprint "CHAR(64) · SHA-256 payload chuan hoa"
        BOOLEAN is_simulated "NOT NULL · CHECK = TRUE"
        VARCHAR status "VARCHAR(30) · cho_xac_nhan_demo"
        VARCHAR payment_method "VARCHAR(30) · cod_simulated"
        INTEGER total_items "NOT NULL · > 0"
        BIGINT subtotal_vnd "NOT NULL · VND > 0"
        BIGINT shipping_fee_vnd "NOT NULL · CHECK = 0"
        BIGINT total_vnd "NOT NULL · subtotal + shipping_fee"
        VARCHAR shipping_note "VARCHAR(200) · NOT NULL"
        TIMESTAMPTZ created_at "NOT NULL · DEFAULT NOW"
        TIMESTAMPTZ updated_at "NOT NULL · DEFAULT NOW"
    }

    order_items {
        BIGINT id PK "IDENTITY · NOT NULL"
        BIGINT order_id FK,UK "NOT NULL · -> orders.id · Composite UK"
        INTEGER variant_id FK,UK "NOT NULL · -> product_variants.id · Composite UK"
        SMALLINT grind_option_id FK,UK "NOT NULL · -> grind_options.id · Composite UK"
        VARCHAR product_slug_snapshot "VARCHAR(120) · NOT NULL"
        VARCHAR product_name_snapshot "VARCHAR(160) · NOT NULL"
        VARCHAR sku_snapshot "VARCHAR(40) · NOT NULL"
        SMALLINT weight_grams_snapshot "NOT NULL · 250|500|1000"
        VARCHAR grind_code_snapshot "VARCHAR(30) · NOT NULL"
        VARCHAR grind_label_snapshot "VARCHAR(100) · NOT NULL"
        BIGINT unit_price_snapshot_vnd "NOT NULL · VND > 0"
        INTEGER quantity "NOT NULL · > 0"
        BIGINT line_total_vnd "NOT NULL · unit_price * quantity"
        TIMESTAMPTZ created_at "NOT NULL · DEFAULT NOW"
    }
```

### 3.3. Tổng hợp Toàn bộ Khóa ghép (Composite Keys) & Khóa đặc biệt

| Bảng | Loại khóa | Tổ hợp cột | Vai trò toàn vẹn nghiệp vụ |
| :--- | :--- | :--- | :--- |
| **`product_grind_options`** | **Composite PK** | `(product_id, grind_option_id)` | Mỗi cặp sản phẩm–độ xay liên kết duy nhất 1 lần; vừa là khóa chính ghép, vừa gồm 2 khóa ngoại. |
| **`product_origins`** | **Composite PK** | `(product_id, origin_code)` | Một sản phẩm có thể gắn nhiều vùng trồng nhưng không được gắn trùng cùng một mã vùng 2 lần. |
| **`product_variants`** | **Composite UK** | `(product_id, weight_grams)` | Một dòng cà phê không thể có 2 biến thể trùng mốc khối lượng (`250g/500g/1000g`). |
| **`orders`** | **Composite UK** | `(guest_session_hash, idempotency_key)` | Bảo đảm trong cùng một phiên khách, một `Idempotency-Key` không bao giờ tạo ra 2 đơn hàng trùng lặp. |
| **`order_items`** | **Composite UK** | `(order_id, variant_id, grind_option_id)` | Trong cùng một đơn, cùng biến thể và cùng độ xay phải gộp thành 1 dòng; khác độ xay trên cùng biến thể vẫn tách thành 2 dòng riêng. |
| **`product_grind_options`** | **Partial UK** | `(product_id) WHERE is_default = TRUE` | Bảo đảm **tối đa 1** độ xay mặc định cho mỗi sản phẩm *(xem lưu ý ở Mục 6.3 về việc bảo đảm **đúng 1** ở seed & service)*. |

---

## 4. Giải thích Quan hệ giữa 8 Bảng & Quy tắc `ON DELETE` / `ON UPDATE`

### 4.1. Ý nghĩa từng đường quan hệ
1. **`categories ||--o{ products` (`1 - N`, tùy chọn phía con):** Mỗi sản phẩm thuộc đúng 1 danh mục chính (`category_id`). Một danh mục có thể chứa 0 hoặc nhiều sản phẩm.
2. **`products ||--|{ product_variants` (`1 - N`, bắt buộc phía con):** Mỗi biến thể khối lượng thuộc đúng 1 sản phẩm; mỗi sản phẩm bắt buộc có ít nhất 1 biến thể vì giá bán và tồn kho gắn tại đây.
3. **`products ||--|{ product_grind_options` & `grind_options ||--o{ product_grind_options` (Tách quan hệ `N - N`):** Một sản phẩm hỗ trợ ít nhất 1 độ xay (`|{`), và một độ xay áp dụng cho 0 hoặc nhiều sản phẩm (`o{`). Bảng trung gian `product_grind_options` bảo đảm chuẩn 3NF và kiểm soát độ xay hợp lệ khi đặt hàng.
4. **`products ||--|{ product_origins` (`1 - N`, bắt buộc phía con):** Mỗi sản phẩm gắn với ít nhất 1 mã vùng trồng (`|{`). Cà phê đơn nguồn có 1 dòng; cà phê phối trộn như *Phối Trộn Ngày Xưa (70/30)* có 2 dòng (`son-la`, `dak-lak`).
5. **`orders ||--|{ order_items` (`1 - N`, bắt buộc phía con):** Một đơn hàng phải gồm ít nhất 1 dòng hàng (`|{`, không tồn tại đơn rỗng); mỗi dòng hàng thuộc đúng 1 đơn hàng.
6. **`product_variants ||--o{ order_items` (`1 - N`, tùy chọn phía con):** Một biến thể có thể xuất hiện trong 0 hoặc nhiều dòng đơn hàng (`o{`). Từ `order_items.variant_id` nối qua `product_variants.product_id` sẽ luôn truy ra chính xác `products.id` mà **không cần lưu cột `product_id` dư thừa** trong `order_items` (tránh mâu thuẫn dữ liệu nếu `product_id` và `variant_id` lệch nhau).
7. **`grind_options ||--o{ order_items` (`1 - N`, tùy chọn phía con):** Một độ xay xuất hiện trong 0 hoặc nhiều dòng đơn hàng (`o{`). Khi tạo đơn, Backend **bắt buộc kiểm tra** cặp `(product_variants.product_id, grind_option_id)` có tồn tại trong `product_grind_options` hay không trước khi cho phép `INSERT`.

### 4.2. Bảng tổng hợp Khóa ngoại & Quy tắc Toàn vẹn Tham chiếu

| Quan hệ | Crow's Foot | Bản số | Khóa ngoại (FK) | `ON DELETE` | `ON UPDATE` | Lý do nghiệp vụ |
| :--- | :---: | :---: | :--- | :---: | :---: | :--- |
| `categories` → `products` | `\|\|--o{` | **1 - N** | `products.category_id → categories.id` | `RESTRICT` | `RESTRICT` | Chống xóa danh mục đang chứa sản phẩm. |
| `products` → `product_variants` | `\|\|--\|{` | **1 - N** | `product_variants.product_id → products.id` | `RESTRICT` | `RESTRICT` | Không xóa cứng sản phẩm; ngừng bán bằng `is_active = FALSE`. |
| `products` → `product_grind_options` | `\|\|--\|{` | **1 - N** *(N-N)* | `product_grind_options.product_id → products.id` | `CASCADE` | `RESTRICT` | Bản ghi liên kết thuộc về sản phẩm; dọn cùng khi xóa sản phẩm thử nghiệm chưa có đơn. |
| `grind_options` → `product_grind_options` | `\|\|--o{` | **1 - N** *(N-N)* | `product_grind_options.grind_option_id → grind_options.id` | `RESTRICT` | `RESTRICT` | Không xóa độ xay đang được gán cho sản phẩm. |
| `products` → `product_origins` | `\|\|--\|{` | **1 - N** | `product_origins.product_id → products.id` | `CASCADE` | `RESTRICT` | Bản ghi vùng trồng thuộc về sản phẩm; dọn cùng khi xóa sản phẩm thử nghiệm chưa có đơn. |
| `orders` → `order_items` | `\|\|--\|{` | **1 - N** | `order_items.order_id → orders.id` | `CASCADE` | `RESTRICT` | Khi khách thực hiện `DELETE /api/v1/orders` (Phương án B), các dòng `order_items` thuộc đơn đó tự động xóa sạch. |
| `product_variants` → `order_items` | `\|\|--o{` | **1 - N** | `order_items.variant_id → product_variants.id` | `RESTRICT` | `RESTRICT` | Không cho xóa cứng biến thể đã từng xuất hiện trong lịch sử đơn hàng; bảo toàn truy xuất sang `products`. |
| `grind_options` → `order_items` | `\|\|--o{` | **1 - N** | `order_items.grind_option_id → grind_options.id` | `RESTRICT` | `RESTRICT` | Bảo toàn tham chiếu độ xay của dòng đơn hàng. |

---

## 5. Data Dictionary Đầy đủ (PostgreSQL 16+)

### 5.1. Bảng `categories`

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `id` | `SMALLINT` | 2B | `PK` | Yes | `IDENTITY` | — | Khóa chính (`GENERATED BY DEFAULT AS IDENTITY`, bảo toàn `1..4`). |
| `slug` | `VARCHAR` | `60` | `UK` | Yes | — | `slug ~ '^[a-z0-9-]+$'` | Mã định danh URL danh mục. |
| `name` | `VARCHAR` | `120` | — | Yes | — | `length(btrim(name)) > 0` | Tên hiển thị tiếng Việt. |
| `format_label` | `VARCHAR` | `60` | — | Yes | — | `length(btrim(format_label)) > 0` | Nhãn dạng ngắn (`Nguyên hạt`, `Xay pha phin`...). |
| `short_description` | `TEXT` | — | — | Yes | — | `length(btrim(short_description)) > 0` | Mô tả ngắn nhóm danh mục. |
| `recommended_for` | `VARCHAR` | `120` | — | Yes | — | `length(btrim(recommended_for)) > 0` | Dụng cụ pha khuyến nghị. |
| `sort_order` | `SMALLINT` | 2B | — | Yes | `0` | `sort_order >= 0` | Thứ tự hiển thị cố định. |
| `created_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm tạo (UTC). |
| `updated_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm cập nhật (UTC). |

### 5.2. Bảng `products`

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `id` | `INTEGER` | 4B | `PK` | Yes | `IDENTITY` | — | Khóa chính (`GENERATED BY DEFAULT AS IDENTITY`, bảo toàn `101..104`). |
| `category_id` | `SMALLINT` | 2B | `FK` | Yes | — | `-> categories(id)` | Danh mục chính của sản phẩm. |
| `slug` | `VARCHAR` | `120` | `UK` | Yes | — | `slug ~ '^[a-z0-9-]+$'` | Đường dẫn URL `/products/:slug`. |
| `name` | `VARCHAR` | `160` | — | Yes | — | `length(btrim(name)) > 0` | Tên dòng cà phê. |
| `format` | `VARCHAR` | `20` | — | Yes | — | `format IN ('whole_bean', 'ground')` | Dạng cà phê gốc (`Nguyên hạt` / `Rang xay sẵn`). |
| `origin_label` | `VARCHAR` | `120` | — | Yes | — | `length(btrim(origin_label)) > 0` | Chuỗi hiển thị vùng trồng trung thực (VD: `Đắk Lắk & Sơn La`). |
| `bean_category` | `VARCHAR` | `20` | — | Yes | — | `bean_category IN ('robusta', 'arabica', 'blend')` | Nhóm giống hạt chuẩn hóa dùng cho bộ lọc `bean`. |
| `bean_type_label` | `VARCHAR` | `160` | — | Yes | — | `length(btrim(bean_type_label)) > 0` | Mô tả giống hạt trung thực (VD: `Công thức dự kiến: 70% Robusta · 30% Arabica`). |
| `process_method` | `VARCHAR` | `120` | — | Yes | — | `length(btrim(process_method)) > 0` | Phương pháp sơ chế (`Sơ chế khô tự nhiên`, `Sơ chế ướt`, `Sơ chế mật ong`...). |
| `roast_level` | `VARCHAR` | `20` | — | Yes | — | `roast_level IN ('light', 'medium', 'dark')` | Mã mức rang dùng cho bộ lọc `roast`. |
| `roast_label` | `VARCHAR` | `60` | — | Yes | — | `length(btrim(roast_label)) > 0` | Nhãn mức rang hiển thị tiếng Việt. |
| `acidity_score` | `SMALLINT` | 2B | — | Yes | — | `acidity_score BETWEEN 1 AND 5` | Điểm độ chua (`1–5`). |
| `bitterness_score` | `SMALLINT` | 2B | — | Yes | — | `bitterness_score BETWEEN 1 AND 5` | Điểm độ đắng (`1–5`). |
| `body_score` | `SMALLINT` | 2B | — | Yes | — | `body_score BETWEEN 1 AND 5` | Điểm thể chất / độ đậm (`1–5`). |
| `flavor_notes` | `JSONB` | — | — | Yes | `'[]'::jsonb` | `jsonb_typeof(flavor_notes) = 'array'` | Mảng chuỗi nốt hương hiển thị & tìm kiếm. |
| `short_description` | `TEXT` | — | — | Yes | — | `length(btrim(short_description)) > 0` | Mô tả biên tập sản phẩm. |
| `image_url` | `VARCHAR` | `255` | — | Yes | — | `image_url LIKE '/images/%'` | Đường dẫn ảnh WebP đã tối ưu. |
| `image_alt` | `VARCHAR` | `255` | — | Yes | — | `length(btrim(image_alt)) > 0` | Văn bản thay thế Accessibility. |
| `image_caption` | `VARCHAR` | `255` | — | Yes | — | `length(btrim(image_caption)) > 0` | Chú thích ảnh minh họa trung thực. |
| `image_width` | `SMALLINT` | 2B | — | Yes | `800` | `image_width > 0` | Chiều rộng ảnh gốc (tránh CLS). |
| `image_height` | `SMALLINT` | 2B | — | Yes | `1000` | `image_height > 0` | Chiều cao ảnh gốc (tỷ lệ `4:5`). |
| `is_featured` | `BOOLEAN` | 1B | — | Yes | `FALSE` | — | Hiển thị tại Sản phẩm nổi bật trên `/`. |
| `is_active` | `BOOLEAN` | 1B | — | Yes | `TRUE` | — | Cờ kích hoạt hiển thị (Soft Deactivate). |
| `badge_text` | `VARCHAR` | `60` | — | No | `NULL` | `badge_text IS NULL OR length(btrim(badge_text)) > 0` | Nhãn tùy chọn (hiện để `NULL`, không gán nhãn vô căn cứ). |
| `created_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm tạo (UTC). |
| `updated_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm cập nhật (UTC). |

### 5.3. Bảng `product_variants`

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `id` | `INTEGER` | 4B | `PK` | Yes | `IDENTITY` | — | Khóa chính (bảo toàn `1011..1042`). |
| `product_id` | `INTEGER` | 4B | `FK`, `Composite UK` | Yes | — | `-> products(id)` | Sản phẩm sở hữu biến thể; ghép `UK(product_id, weight_grams)`. |
| `sku` | `VARCHAR` | `40` | `UK` | Yes | — | `sku ~ '^[A-Z0-9-]+$'` | Mã lưu kho duy nhất (`TNX-BMT-250`...). |
| `weight_grams` | `SMALLINT` | 2B | `Composite UK` | Yes | — | `weight_grams IN (250, 500, 1000)` | Khối lượng gói (`g`); ghép `UK(product_id, weight_grams)`. |
| `price_vnd` | `BIGINT` | 8B | — | Yes | — | `price_vnd > 0` | Đơn giá tham khảo bằng số nguyên VND (không dùng `FLOAT`). |
| `stock_quantity` | `INTEGER` | 4B | — | Yes | `0` | `stock_quantity >= 0` | Tồn kho mẫu theo biến thể khối lượng; chặn tồn kho âm ở tầng DB. |
| `is_active` | `BOOLEAN` | 1B | — | Yes | `TRUE` | — | Cờ mở bán biến thể. |
| `created_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm tạo (UTC). |
| `updated_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm cập nhật (UTC). |

### 5.4. Bảng `grind_options`

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `id` | `SMALLINT` | 2B | `PK` | Yes | `IDENTITY` | — | Khóa chính (`1..5`). |
| `code` | `VARCHAR` | `30` | `UK` | Yes | — | `code IN ('whole_bean', 'phin', 'espresso', 'pour_over', 'cold_brew')` | Mã độ xay khớp 1:1 với `GrindOptionId` Frontend. |
| `label` | `VARCHAR` | `100` | — | Yes | — | `length(btrim(label)) > 0` | Nhãn hiển thị tiếng Việt. |
| `hint` | `TEXT` | — | — | Yes | — | `length(btrim(hint)) > 0` | Giải thích cỡ xay và dụng cụ pha. |
| `brew_method` | `VARCHAR` | `30` | `UK` | No | `NULL` | `brew_method IN ('phin', 'espresso', 'pour_over', 'cold_brew')` | Ánh xạ kiểu pha tương ứng (`NULL` chỉ với `whole_bean`). |
| `is_whole_bean` | `BOOLEAN` | 1B | — | Yes | `FALSE` | `(is_whole_bean AND brew_method IS NULL) OR (NOT is_whole_bean AND brew_method IS NOT NULL)` | Phân biệt dạng nguyên hạt với các cỡ đã xay. |
| `sort_order` | `SMALLINT` | 2B | — | Yes | `0` | `sort_order >= 0` | Thứ tự sắp xếp chuẩn. |

### 5.5. Bảng `product_grind_options`

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `product_id` | `INTEGER` | 4B | `Composite PK`, `FK` | Yes | — | `-> products(id)` | Sản phẩm cà phê. |
| `grind_option_id` | `SMALLINT` | 2B | `Composite PK`, `FK` | Yes | — | `-> grind_options(id)` | Độ xay hợp lệ cho sản phẩm đó. |
| `is_default` | `BOOLEAN` | 1B | `Partial UK` | Yes | `FALSE` | — | Lựa chọn mặc định khi mở `/products/:slug` (Partial Unique Index giới hạn tối đa 1 `TRUE`/sản phẩm). |
| `sort_order` | `SMALLINT` | 2B | — | Yes | `0` | `sort_order >= 0` | Thứ tự hiển thị nút độ xay riêng theo sản phẩm. |

### 5.6. Bảng `product_origins` *(Bổ sung mới ở bản tinh chỉnh)*

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `product_id` | `INTEGER` | 4B | `Composite PK`, `FK` | Yes | — | `-> products(id)` | Sản phẩm cà phê. |
| `origin_code` | `VARCHAR` | `30` | `Composite PK` | Yes | — | `origin_code IN ('cau-dat', 'buon-ma-thuot', 'son-la', 'khe-sanh', 'dak-lak')` | Mã vùng trồng chuẩn hóa (hỗ trợ cả 4 mã lọc Frontend và `dak-lak` trung thực cho dòng phối trộn *Đắk Lắk & Sơn La*). |

### 5.7. Bảng `orders` *(Đã loại bỏ PII & đơn giản hóa xác thực khách)*

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `id` | `BIGINT` | 8B | `PK` | Yes | `IDENTITY` | — | Khóa chính nội bộ (không lộ qua URL). |
| `order_code` | `VARCHAR` | `36` | `UK` | Yes | — | `order_code ~ '^TNX-DEMO-[0-9]{8}-[A-Z0-9]{8}$'` | Mã đơn thân thiện, hậu tố ngẫu nhiên 8 ký tự chống đoán. |
| `guest_session_hash` | `CHAR` | `64` | `Composite UK` | Yes | — | `guest_session_hash ~ '^[0-9a-f]{64}$'` | Mã băm **SHA-256** của `X-Guest-Token` 256-bit; ghép `UK(guest_session_hash, idempotency_key)`. |
| `idempotency_key` | `VARCHAR` | `128` | `Composite UK` | Yes | — | `length(btrim(idempotency_key)) BETWEEN 16 AND 128` | Khóa chống đặt hàng trùng từ header `Idempotency-Key`. |
| `request_fingerprint` | `CHAR` | `64` | — | Yes | — | `request_fingerprint ~ '^[0-9a-f]{64}$'` | Mã băm **SHA-256** của payload đặt hàng đã chuẩn hóa để phát hiện dùng lại key với nội dung khác. |
| `is_simulated` | `BOOLEAN` | 1B | — | Yes | `TRUE` | `is_simulated = TRUE` | Khóa cứng xác nhận mọi bản ghi trong MVP đều là đơn mô phỏng. |
| `status` | `VARCHAR` | `30` | — | Yes | `'cho_xac_nhan_demo'` | `status IN ('cho_xac_nhan_demo')` | Trạng thái đơn demo. |
| `payment_method` | `VARCHAR` | `30` | — | Yes | `'cod_simulated'` | `payment_method IN ('cod_simulated')` | Chỉ hỗ trợ COD mô phỏng. |
| `total_items` | `INTEGER` | 4B | — | Yes | — | `total_items > 0 AND total_items <= 50` | Tổng số gói trong đơn (dẫn xuất từ `order_items`, giới hạn chống spam demo). |
| `subtotal_vnd` | `BIGINT` | 8B | — | Yes | — | `subtotal_vnd > 0` | Tổng tiền hàng VND (do Backend tự tính từ DB). |
| `shipping_fee_vnd` | `BIGINT` | 8B | — | Yes | `0` | `shipping_fee_vnd = 0` | Phí vận chuyển bản mô phỏng luôn bằng `0`. |
| `total_vnd` | `BIGINT` | 8B | — | Yes | — | `total_vnd = subtotal_vnd + shipping_fee_vnd` | Tổng thanh toán mô phỏng (VND). |
| `shipping_note` | `VARCHAR` | `200` | — | Yes | `'Chưa tính phí giao hàng trong bản mô phỏng.'` | `length(btrim(shipping_note)) > 0` | Thông báo minh bạch khớp giao diện hiện tại. |
| `created_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm tạo đơn (UTC). |
| `updated_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm cập nhật (UTC). |

### 5.8. Bảng `order_items` *(Đã tinh gọn loại bỏ `product_id` dư thừa)*

| Thuộc tính | Kiểu dữ liệu | Độ dài | PK/FK/UK | NOT NULL | DEFAULT | CHECK | Ý nghĩa nghiệp vụ |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| `id` | `BIGINT` | 8B | `PK` | Yes | `IDENTITY` | — | Khóa chính dòng chi tiết đơn. |
| `order_id` | `BIGINT` | 8B | `FK`, `Composite UK` | Yes | — | `-> orders(id)` | Đơn hàng cha; ghép `UK(order_id, variant_id, grind_option_id)`. |
| `variant_id` | `INTEGER` | 4B | `FK`, `Composite UK` | Yes | — | `-> product_variants(id)` | Biến thể trọng lượng đã bán & trừ kho (truy về `products` qua `product_variants.product_id`). |
| `grind_option_id` | `SMALLINT` | 2B | `FK`, `Composite UK` | Yes | — | `-> grind_options(id)` | Độ xay khách chọn (đã xác minh thuộc `product_grind_options` của sản phẩm tương ứng). |
| `product_slug_snapshot` | `VARCHAR` | `120` | — | Yes | — | `length(btrim(product_slug_snapshot)) > 0` | Snapshot `slug` tại thời điểm đặt để điều hướng xem lại sản phẩm. |
| `product_name_snapshot` | `VARCHAR` | `160` | — | Yes | — | `length(btrim(product_name_snapshot)) > 0` | Snapshot tên sản phẩm tại thời điểm đặt. |
| `sku_snapshot` | `VARCHAR` | `40` | — | Yes | — | `length(btrim(sku_snapshot)) > 0` | Snapshot mã SKU tại thời điểm đặt. |
| `weight_grams_snapshot` | `SMALLINT` | 2B | — | Yes | — | `weight_grams_snapshot IN (250, 500, 1000)` | Snapshot trọng lượng gói (`g`). |
| `grind_code_snapshot` | `VARCHAR` | `30` | — | Yes | — | `length(btrim(grind_code_snapshot)) > 0` | Snapshot mã độ xay (`phin`, `whole_bean`...). |
| `grind_label_snapshot` | `VARCHAR` | `100` | — | Yes | — | `length(btrim(grind_label_snapshot)) > 0` | Snapshot nhãn độ xay tiếng Việt. |
| `unit_price_snapshot_vnd` | `BIGINT` | 8B | — | Yes | — | `unit_price_snapshot_vnd > 0` | Snapshot đơn giá VND lấy từ `product_variants.price_vnd` lúc đặt. |
| `quantity` | `INTEGER` | 4B | — | Yes | — | `quantity > 0 AND quantity <= 20` | Số lượng gói đặt cho dòng này (giới hạn `<= 20` / dòng demo). |
| `line_total_vnd` | `BIGINT` | 8B | — | Yes | — | `line_total_vnd = unit_price_snapshot_vnd * quantity` | Thành tiền dòng (kiểm chứng đại số ngay tại DB). |
| `created_at` | `TIMESTAMPTZ` | 8B | — | Yes | `NOW()` | — | Thời điểm ghi nhận dòng đơn hàng (UTC). |

---

## 6. Chiến lược Index, Chuẩn hóa & Các Ngoại lệ Có Chủ đích

### 6.1. Chiến lược Đánh chỉ mục (Index)

| Tên Index | Bảng & Cột | Mục đích truy vấn thực tế |
| :--- | :--- | :--- |
| *(Tự sinh từ `UNIQUE`)* | `categories(slug)`, `products(slug)`, `product_variants(sku)`, `grind_options(code)`, `orders(order_code)`, `orders(guest_session_hash, idempotency_key)` | Tra cứu trực tiếp theo `slug`, `sku`, `order_code` và kiểm tra Idempotency O(log n). |
| `idx_products_catalog_filter` | `products(is_active, bean_category, format, roast_level)` | Tăng tốc bộ lọc kết hợp trên `/products`. |
| `idx_products_category_featured` | `products(category_id, is_featured)` | Truy vấn sản phẩm nổi bật trên `/` và theo danh mục. |
| `idx_variants_product_price` | `product_variants(product_id, price_vnd, stock_quantity)` | Hỗ trợ lọc `stock=in_stock`, tính `MIN(price_vnd)` và sắp xếp `price_asc` / `price_desc`. |
| `idx_pgo_grind_product` | `product_grind_options(grind_option_id, product_id)` | Phủ chiều ngược cho bộ lọc phương pháp pha `/products?brew=...`. |
| `uq_product_default_grind` | `product_grind_options(product_id) WHERE is_default = TRUE` | Partial Unique Index chặn tình trạng 1 sản phẩm có ≥ 2 độ xay mặc định. |
| `idx_product_origins_code_product` | `product_origins(origin_code, product_id)` | Phủ chiều ngược cho bộ lọc vùng trồng `/products?origin=...`. |
| `idx_orders_guest_created` | `orders(guest_session_hash, created_at DESC)` | Truy vấn danh sách lịch sử đơn hàng của một phiên khách ở `/account` sắp xếp mới nhất trước. |
| `idx_order_items_order_id` | `order_items(order_id)` | Nạp nhanh toàn bộ dòng chi tiết của đơn hàng. |
| `idx_order_items_variant_id` | `order_items(variant_id)` | Hỗ trợ `ON DELETE RESTRICT` và truy vấn thống kê theo biến thể. |

### 6.2. Đánh giá Chuẩn hóa 1NF → 2NF → 3NF (Trung thực về các ngoại lệ)

Không phải mọi bảng trong một hệ thống thực tế đều đạt 3NF tuyệt đối — điều quan trọng là **chuẩn hóa chặt ở dữ liệu danh mục** và **giải thích rõ từng ngoại lệ có chủ đích**:

* **Các bảng đạt 3NF sạch:** `categories`, `product_variants`, `grind_options`, `product_grind_options`, `product_origins` — mọi cột đều nguyên tử (1NF), không phụ thuộc bộ phận vào khóa ghép (2NF), không có phụ thuộc bắc cầu (3NF). Việc bỏ `product_id` khỏi `order_items` cũng loại bỏ một phụ thuộc bắc cầu dư thừa (`order_items.variant_id → product_variants.product_id → products.id`).
* **3 ngoại lệ phi chuẩn hóa / dẫn xuất có chủ đích (không che giấu):**
  1. **7 cột `*_snapshot` trong `order_items`:** Về mặt lý thuyết lặp lại thông tin có thể `JOIN` từ `product_variants`/`products`/`grind_options`. Tuy nhiên trong thương mại điện tử, snapshot là **bắt buộc** để đảm bảo tính bất biến lịch sử (khi giá hoặc tên sản phẩm thay đổi sau này, hóa đơn cũ không bị biến dạng).
  2. **Các cột tổng tiền & số lượng dẫn xuất (`order_items.line_total_vnd`, `orders.total_items`, `orders.subtotal_vnd`, `orders.total_vnd`):** Về mặt 3NF đây là giá trị suy ra được từ `unit_price_snapshot_vnd * quantity` và phép `SUM(...)`. Ta chủ động lưu kèm ràng buộc `CHECK` (`line_total_vnd = unit_price_snapshot_vnd * quantity`, `total_vnd = subtotal_vnd + shipping_fee_vnd`) để giữ bản ghi kế toán tường minh, truy vấn lịch sử đơn nhanh không cần gom nhóm lại, và tránh sai lệch công thức giữa các dịch vụ.
  3. **`products.flavor_notes` (`JSONB` mảng chuỗi) và các nhãn hiển thị (`origin_label`, `bean_type_label`, `roast_label`):** Phá nhẹ 1NF/3NF có kiểm soát để tránh đẻ thêm 3–4 bảng tra cứu cho một danh mục chỉ có 4 dòng cà phê; đồng thời vẫn giữ các cột mã chuẩn hóa có `CHECK` (`bean_category`, `roast_level`, bảng `product_origins`) phục vụ lọc chính xác và đánh index.

### 6.3. Lưu ý quan trọng về ràng buộc "Đúng 1 độ xay mặc định"
* Partial Unique Index `uq_product_default_grind ON product_grind_options (product_id) WHERE is_default = TRUE` trong PostgreSQL **chỉ bảo đảm tối đa 1** lựa chọn mặc định (`0` hoặc `1`), **không thể tự ép "ít nhất 1"** (tránh được 2 mặc định nhưng không chặn được 0 mặc định hoặc 0 độ xay).
* Do đó, **kịch bản Seed (`scripts/seed.py`) và tầng Service/Validation ở Backend** sẽ chịu trách nhiệm kiểm tra điều kiện bất biến: *mỗi sản phẩm `is_active = TRUE` luôn có ≥ 1 dòng `product_grind_options`, ≥ 1 dòng `product_origins`, ≥ 1 dòng `product_variants` và đúng 1 dòng `is_default = TRUE`*.

---

## 7. Thiết kế Transaction, Idempotency & Kiểm soát Tồn kho

### 7.1. Luồng Transaction Đặt hàng + Chống trùng (Idempotency)
Mỗi request `POST /api/v1/orders` **bắt buộc** gửi cả hai header:
* **`X-Guest-Token` (bắt buộc):** Chuỗi ngẫu nhiên mật mã 256-bit do Frontend sinh và lưu cục bộ (`tnx_guest_token_v1`) **trước khi gửi đơn hàng đầu tiên** (thiếu hoặc sai định dạng → `401 Unauthorized`).
* **`Idempotency-Key` (bắt buộc, UUIDv4, 16–128 ký tự):** Frontend **tái sử dụng cùng một `Idempotency-Key`** cho mọi lần double-click hoặc retry của **cùng một lượt đặt hàng** (chỉ sinh key mới sau khi đơn hoàn tất hoặc khi giỏ hàng thay đổi).

1. **Chuẩn hóa & Kiểm tra đầu vào (Pydantic):**
   * Yêu cầu `1 <= len(items) <= 20`, mỗi dòng `1 <= quantity <= 20`, tổng số gói `<= 50`, `paymentMethod == "cod_simulated"`.
   * **Gộp các dòng trùng `(variantId, grindCode)`** nếu client gửi rời, sắp xếp mảng theo `(variantId ASC, grindCode ASC)`, tạo chuỗi JSON chuẩn và băm SHA-256 → **`request_fingerprint`**.
   * Tính `guest_session_hash = sha256(X-Guest-Token)` (không sinh token ngẫu nhiên ở `POST` để bảo đảm nếu phản hồi của đơn đầu tiên bị mất giữa đường, lần retry vẫn mang đúng `guest_session_hash` đã lưu).
2. **Kiểm tra Idempotency sớm (Fast-path trước khi khóa kho):**
   * Truy vấn `SELECT * FROM orders WHERE guest_session_hash = :hash AND idempotency_key = :key`.
   * Nếu **đã tồn tại** và `request_fingerprint` **khớp** → trả lại đúng đơn đã tạo (`200 OK` kèm header `Idempotent-Replayed: true`), **không tạo thêm đơn, không trừ tồn kho lần hai**.
   * Nếu **đã tồn tại** nhưng `request_fingerprint` **khác** → từ chối an toàn với **`409 Conflict`** (*"Khóa chống trùng đã được sử dụng cho một nội dung đơn hàng khác"*).
3. **Thực thi Transaction nguyên tử (kèm kiểm tra lại Idempotency SAU khi khóa tồn kho):**
   ```sql
   BEGIN;
   -- 1. Tổng hợp tổng số lượng đặt theo từng variant_id (cộng dồn chéo mọi độ xay).
   -- 2. Khóa biến thể theo thứ tự id TĂNG DẦN để chống Deadlock:
   SELECT pv.id, pv.product_id, pv.sku, pv.weight_grams, pv.price_vnd, pv.stock_quantity,
          pv.is_active AS variant_active, p.slug, p.name, p.is_active AS product_active
   FROM product_variants pv
   JOIN products p ON p.id = pv.product_id
   WHERE pv.id = ANY(:sorted_variant_ids)
   ORDER BY pv.id ASC
   FOR UPDATE OF pv;

   -- 3. KIỂM TRA LẠI IDEMPOTENCY SAU KHI KHÓA TỒN KHO (TRƯỚC KHI KIỂM TRA HẾT HÀNG):
   --    Tránh trường hợp 2 request double-click cùng đặt hết lượng tồn kho cuối cùng:
   --    request 1 vừa trừ stock về 0 và COMMIT -> request 2 lấy được khóa FOR UPDATE,
   --    nếu kiểm tra stock trước sẽ báo nhầm 409 Hết hàng thay vì replay đơn đã tạo!
   SELECT id, order_code, request_fingerprint
   FROM orders
   WHERE guest_session_hash = :guest_session_hash
     AND idempotency_key = :idempotency_key;
   --    • Nếu tồn tại & request_fingerprint khớp -> ROLLBACK (không ghi gì) và replay đơn cũ (200 OK).
   --    • Nếu tồn tại & request_fingerprint khác -> ROLLBACK và trả 409 Conflict.

   -- 4. Kiểm tra 3 điều kiện bắt buộc:
   --    (a) Biến thể và sản phẩm đều tồn tại & is_active = TRUE.
   --    (b) Với mỗi dòng hàng, cặp (pv.product_id, grind_option_id) PHẢI tồn tại trong product_grind_options.
   --    (c) pv.stock_quantity >= total_requested_qty_for_variant (nếu thiếu -> ROLLBACK, trả 409 Conflict).

   -- 5. Trừ tồn kho nguyên tử (bảo vệ kép cùng CHECK stock_quantity >= 0):
   UPDATE product_variants
   SET stock_quantity = stock_quantity - :requested_qty,
       updated_at = NOW()
   WHERE id = :variant_id
     AND stock_quantity >= :requested_qty;

   -- 6. Tự tính unit_price_snapshot_vnd, line_total_vnd, total_items, subtotal_vnd, total_vnd từ DB.
   -- 7. INSERT orders (với guest_session_hash, idempotency_key, request_fingerprint) và order_items.
   COMMIT;
   ```
4. **Lớp bảo vệ kép Race Condition bằng ràng buộc `UNIQUE`:**
   * Ngay cả trong trường hợp biên hiếm gặp khi hai request cùng `(guest_session_hash, idempotency_key)` vượt qua bước kiểm tra song song, ràng buộc `UNIQUE (guest_session_hash, idempotency_key)` trong PostgreSQL sẽ khiến request thứ hai ném `IntegrityError` → `ROLLBACK` (tồn kho không bị trừ 2 lần) → truy vấn lại đơn thắng cuộc → đối chiếu `request_fingerprint` → replay nếu khớp hoặc báo `409 Conflict` nếu khác nội dung.

### 7.2. Phạm vi & Giới hạn Vòng đời của `idempotency_key` khi Xóa lịch sử
* **Phạm vi:** Cô lập theo từng phiên khách `(guest_session_hash, idempotency_key)` nên 2 trình duyệt khác nhau không bao giờ xung đột khóa.
* **Giới hạn sau khi chạy `DELETE /api/v1/orders`:** Vì `idempotency_key` được lưu trực tiếp trên bảng `orders` (tránh thêm bảng thứ 9), khi người dùng xóa lịch sử đơn hàng, **toàn bộ `idempotency_key` gắn với các đơn đó cũng bị xóa theo**. Do đó, sau thời điểm xóa lịch sử, Backend sẽ không còn lưu vết khóa cũ để chặn trùng nếu nhận lại yêu cầu cũ; Frontend **tuyệt đối không được tự động retry yêu cầu đặt hàng cũ sau khi người dùng đã thực hiện xóa lịch sử đơn hàng** (mọi tiến trình retry đang chờ phải bị hủy nếu thao tác xóa lịch sử diễn ra, và mỗi lượt đặt hàng mới phải sinh `Idempotency-Key` UUIDv4 mới).

### 7.3. Kế hoạch Seed Tồn kho & Khôi phục Tồn kho mẫu để Kiểm thử
* **Seed mặc định (`python scripts/seed.py`):** Lũy đẳng (idempotent) — thêm các bản ghi danh mục/sản phẩm/biến thể còn thiếu và đồng bộ thông tin mô tả, **tuyệt đối không tự ghi đè `stock_quantity`** của các biến thể đã tồn tại (tránh làm mất trạng thái tồn kho đang kiểm thử).
* **Khôi phục tồn kho kiểm thử (chỉ dùng qua CLI nội bộ):** Hỗ trợ cờ tường minh `python scripts/seed.py --reset-stock` (chỉ chạy từ terminal của lập trình viên trên môi trường dev/staging). **Tuyệt đối không mở API HTTP công khai để reset tồn kho** và không xây dựng Admin Dashboard trong MVP.

---

## 8. Cơ chế Guest Token, Quyền riêng tư & Hạn chế Lạm dụng

### 8.1. Cách vận hành `X-Guest-Token`
* **Tạo & lưu trữ (Bắt buộc trước đơn hàng đầu tiên):** Frontend phải chủ động sinh chuỗi ngẫu nhiên mật mã 256-bit bằng `crypto.getRandomValues` (32 bytes mã hóa base64url/hex) và lưu vào trình duyệt dưới khóa phi-PII `tnx_guest_token_v1` **trước khi gửi đơn hàng đầu tiên**, sau đó gửi qua HTTP header **`X-Guest-Token`** trên toàn bộ API đơn hàng (`POST`, `GET`, `DELETE`).
* **Xác thực bắt buộc tại Backend:** Mọi API đơn hàng (`POST`, `GET`, `DELETE`) đều yêu cầu header `X-Guest-Token` hợp lệ (thiếu hoặc sai định dạng → `401 Unauthorized`). Backend tính `SHA-256(X-Guest-Token)` (dạng hex 64 ký tự) và lọc/so khớp với `orders.guest_session_hash` (dùng `hmac.compare_digest` khi so sánh token/hash trong bộ nhớ):
  * `POST /api/v1/orders`: Gắn `guest_session_hash` vào đơn mới và dùng kết hợp với `Idempotency-Key` để chống trùng ngay cả khi phản hồi đơn đầu tiên bị mất mạng.
  * `GET /api/v1/orders`: Chỉ trả về các đơn thuộc `guest_session_hash` của request.
  * `GET /api/v1/orders/{order_code}`: Chỉ trả về nếu `order_code` thuộc đúng `guest_session_hash`; nếu sai mã hoặc sai phiên trả đồng nhất **`404 Not Found`** (không trả `403` để tránh lộ mã đơn người khác có tồn tại).
  * `DELETE /api/v1/orders`: Chỉ xóa các đơn thuộc đúng `guest_session_hash` (bắt buộc header hợp lệ, không ảnh hưởng đơn người khác, không xóa giỏ hàng và **không hoàn tồn kho**).
* **Kỷ luật bảo mật bắt buộc:**
  * Không bao giờ truyền `X-Guest-Token` qua URL (query string hay path) để tránh lộ trên lịch sử trình duyệt, proxy log hoặc `Referer`.
  * Không bao giờ ghi raw token hay `guest_session_hash` vào ứng dụng/access log.
  * Không bao giờ trả `guest_session_hash` hay `request_fingerprint` trong schema `OrderOut`.
  * Bắt buộc chạy qua **HTTPS** khi triển khai công khai ở Giai đoạn 6 để mã hóa header trên đường truyền.

### 8.2. Phân tích rủi ro khi lưu Guest Token trong `localStorage`
* **Rủi ro XSS:** Nếu website dính lỗ hổng Cross-Site Scripting, mã JS độc hại có thể đọc `localStorage`. *(Giảm thiểu: React tự escape nội dung, không dùng `dangerouslySetInnerHTML`, cấu hình CSP khi deploy.)*
* **Thiết bị dùng chung & xóa dữ liệu trình duyệt:** Ai dùng chung máy tính có thể xem lịch sử đơn demo trên trình duyệt đó; ngược lại xóa dữ liệu trình duyệt sẽ mất quyền xem lại các đơn demo cũ.
* **Vì sao chấp nhận trong Mini Full-stack MVP?** Vì bảng `orders` **không lưu bất kỳ PII hay tiền thật nào** — dữ liệu chỉ gồm mã đơn demo và danh sách gói cà phê mẫu. Với hệ thống thương mại thật có tài khoản & PII, ở Future Roadmap sẽ chuyển sang `HttpOnly; Secure; SameSite=Lax` Cookie kết hợp xác thực thật.

### 8.3. Phòng chống lạm dụng bản Demo công khai
Khi triển khai Backend (GĐ 4D–6), chuẩn bị sẵn 2 lớp bảo vệ gọn nhẹ:
* **Giới hạn tần suất (Rate Limiting theo IP/Token):** VD tối đa `10` yêu cầu `POST /api/v1/orders` và `5` yêu cầu `DELETE /api/v1/orders` mỗi phút, tránh bot tạo hàng nghìn đơn demo hoặc đốt cạn tồn kho mẫu.
* **Giới hạn kích thước Request & Đơn hàng:** Giới hạn body HTTP (`<= 16 KB` cho API đặt hàng) cùng trần `<= 20` dòng/đơn, `<= 20` gói/dòng, `<= 50` gói tổng/đơn.

---

## 9. Kế hoạch Mapping Dữ liệu Mock sang 8 Bảng PostgreSQL

### 9.1. Bảo toàn ID hiện tại & Đồng bộ Sequence
Dùng `GENERATED BY DEFAULT AS IDENTITY` để giữ đúng `categories.id = 1..4`, `products.id = 101..104`, `product_variants.id = 1011..1042`, `grind_options.id = 1..5` (bảo toàn tương thích 100% với giỏ hàng `tnx_cart_v1` đang lưu sẵn trong trình duyệt), sau đó gọi `setval(...)` để bản ghi thêm mới sau này tự tăng tiếp từ `5`, `105`, `1043`, `6`.

### 9.2. Xử lý Vùng trồng (`product_origins`) — Đối chiếu `mockProducts.ts` & `ORIGIN_MATCH_KEYWORDS`

| `product_id` | Sản phẩm (`origin_label` trong `mockProducts.ts`) | `origin_code` trong `product_origins` | Đối chiếu hành vi lọc hiện tại (`ORIGIN_MATCH_KEYWORDS`) |
| :---: | :--- | :--- | :--- |
| `101` | Robusta Buôn Ma Thuột (`Buôn Ma Thuột, Đắk Lắk`) | `buon-ma-thuot` | `?origin=buon-ma-thuot` → trả về `[101]` (khớp 100%). |
| `102` | Arabica Cầu Đất (`Cầu Đất, Đà Lạt`) | `cau-dat` | `?origin=cau-dat` → trả về `[102]` (khớp 100%). |
| `103` | Phối Trộn Ngày Xưa (70/30) (`Đắk Lắk & Sơn La`) | **`son-la`**, **`dak-lak`** *(2 dòng)* | `?origin=son-la` → trả về `[103]` (khớp 100%). **Không suy diễn gán `buon-ma-thuot`** vì dữ liệu chỉ ghi tỉnh *Đắk Lắk* (không khẳng định TP. Buôn Ma Thuột), đồng thời giữ nguyên kết quả `?origin=buon-ma-thuot` chỉ gồm `[101]`. |
| `104` | Arabica Khe Sanh sơ chế mật (`Khe Sanh, Quảng Trị`) | `khe-sanh` | `?origin=khe-sanh` → trả về `[104]` (khớp 100%). |

*(Tổng cộng **5 dòng** trong `product_origins`, hoàn toàn trung thực với dữ liệu hiện có, không bịa nguồn gốc và bảo toàn 100% kết quả của cả 4 bộ lọc vùng trồng trên `/products`.)*

### 9.3. Tóm tắt Số lượng Bản ghi Seed Ban đầu (Khớp 100% `mockProducts.ts`)
* **`categories`:** `4` dòng (`1: ca-phe-hat`, `2: rang-xay-pha-phin`, `3: rang-xay-pha-may`, `4: rang-xay-pour-over`).
* **`grind_options`:** `5` dòng (`1: whole_bean`, `2: phin`, `3: espresso`, `4: pour_over`, `5: cold_brew`).
* **`products`:** `4` dòng (`101`, `102`, `103`, `104` — giữ nguyên toàn bộ tên, slug, `origin_label`, `bean_type_label`, sơ chế, mức rang, 3 điểm cảm quan, `flavor_notes`, thông tin ảnh WebP).
* **`product_variants`:** `10` dòng (`1011..1013`, `1021..1022`, `1031..1033`, `1041..1042` — giữ nguyên SKU, trọng lượng, giá VND mẫu và tồn kho mẫu, bao gồm `stock_quantity = 0` ở `1041` & `1042`).
* **`product_grind_options`:** `9` dòng (`101`: `phin*`, `espresso`; `102`: `whole_bean*`, `pour_over`, `cold_brew`; `103`: `espresso*`, `phin`; `104`: `pour_over*`, `cold_brew` — dấu `*` đánh dấu `is_default = TRUE`).
* **`product_origins`:** `5` dòng như Mục 9.2.

---

## 10. Chuẩn bị Nền tảng Dữ liệu cho Data Science / AI (Hậu MVP)

Lược đồ 8 bảng lưu sạch các biến phân loại và biến số cảm quan (`acidity_score`, `bitterness_score`, `body_score`, `roast_level`, `bean_category`, `product_origins`, `product_grind_options`) cùng bảng giao dịch có snapshot (`orders`, `order_items`) để sẵn sàng mở rộng bài toán phân tích dữ liệu trong tương lai.

> **Tuyên bố trung thực về Khoa học dữ liệu:** Toàn bộ bản ghi trong `orders` và `order_items` ở giai đoạn MVP là **dữ liệu đơn hàng thử nghiệm (mô phỏng)** do chủ dự án và bạn bè thao tác trải nghiệm. Dữ liệu này **không phải doanh thu thật, không phản ánh hành vi mua hàng thương mại thật, và không đủ quy mô thống kê để huấn luyện hay đánh giá mô hình Machine Learning** — giá trị hiện tại nằm ở việc rèn luyện kỹ năng thiết kế kho dữ liệu sạch và quy trình kỹ thuật phần mềm chuẩn.
