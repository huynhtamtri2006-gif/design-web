# Theo dõi Tiến độ Dự án — TIỆM NGÀY XƯA (DESIGN WEB COFFEE)

> **Cập nhật lần cuối:** 28/12/2026 *(Checkpoint tạm dừng dự án — Đã nghiệm thu Giai đoạn 5A.1 trên nhánh `feat/phase-5a-frontend-backend-integration`)*
> **Trạng thái hiện tại:** **ĐÃ HOÀN THÀNH & NGHIỆM THU GIAI ĐOẠN 5A.1 (`API Client, Guest Token CSPRNG & Type Synchronization`)** trên nhánh `feat/phase-5a-frontend-backend-integration`:
> * **Mốc Git đã lưu:**
>   * **PR #8 (Giai đoạn 4D)** đã merge vào `main` tại commit **`9c34d04`**.
>   * **Giai đoạn 5A.0** đã commit cục bộ tại **`5ce35f6`** (`docs(integration): audit frontend and plan backend API integration`).
>   * **Giai đoạn 5A.1** đã được chủ dự án nghiệm thu và lưu checkpoint cục bộ (`5` tệp mới: `frontend/.env.example`, `frontend/src/vite-env.d.ts`, `frontend/src/services/apiClient.ts`, `frontend/src/services/guestSessionService.ts`, `frontend/src/data/editorialContent.ts`; `6` tệp cập nhật: `.gitignore`, `coffee.ts`, `order.ts`, `mockProducts.ts`, `qa-verify.mjs`, `docs/progress.md`).
> * **Kết quả kiểm thử tổng hợp tại mốc tạm dừng:**
>   * Frontend Build (`npm --prefix frontend run build`): **PASS** (`3.05s`, `0` lỗi).
>   * Kiểm thử mới 5A.1 (`qa-verify.mjs`): **`7/7` nhóm PASS**.
>   * Frontend SSR: **`22/22` route PASS**.
>   * Manhattan Taste Recommendation: **`500/500` tổ hợp PASS**.
>   * Backend pytest: **`215/215` PASS** (`9.82s`, `1` cảnh báo upstream `StarletteDeprecationWarning`).
> * **Trạng thái hai PostgreSQL Database (`tiem_ngay_xua` & `tiem_ngay_xua_test`):** Nguyên vẹn **64 bản ghi danh mục**, **213 gói tồn kho**, **`orders = 0`**, **`order_items = 0`**, Alembic revision **`0001`**.
> * **5 Known Limitations của Giai đoạn 4D (giữ nguyên):**
>   1. **Rate Limiting in-memory:** Cân nhắc **Redis** khi triển khai nhiều worker.
>   2. **Guest Token (`X-Guest-Token`):** Sinh bằng **`crypto.getRandomValues`** phía Frontend (đã triển khai trong `guestSessionService.ts`, tích hợp vào Order API ở 5A.3).
>   3. **`DELETE /api/v1/orders`:** Giới hạn của bản demo (xóa thật + xóa `idempotency_key` gắn kèm + không hoàn tồn kho); nghiên cứu **Soft Delete**, tách lưu **Idempotency** và **nghiệp vụ hủy đơn** khi chuyển sang thương mại thật.
>   4. **Deadlock:** Cân nhắc **`lock_timeout`** và **bounded retry** khi mở rộng.
>   5. **`StarletteDeprecationWarning`:** Xử lý trong đợt bảo trì dependencies riêng.
> * **Lưu ý bắt buộc cho các bước tích hợp tiếp theo (`5A.2 – 5A.3`):**
>   * **Idempotency-Key:** Lưu bền vững `Idempotency-Key` gắn theo ý định đặt hàng (kèm chữ ký giỏ hàng) qua thao tác tải lại trang (reload) tại Checkout; xử lý trơn tru đơn đã commit trên Backend nhưng mất phản hồi HTTP (`200` replay + `Idempotent-Replayed: true`); xoay key mới sau khi đặt xong, đổi giỏ hoặc xóa lịch sử.
>   * **Guest Token:** Luôn khởi tạo/tái sử dụng `tnx_guest_token_v1` từ `guestSessionService.ts` trước khi gọi Order API, không truyền qua URL hay log ra console.
>   * **Đồng bộ giá & tồn kho:** Hydrate giỏ hàng `tnx_cart_v1` theo dữ liệu thật từ Backend, hiển thị thông báo rõ ràng khi giá hoặc tồn kho thay đổi, và gọi `refreshCatalog()` ngay sau khi đặt hàng thành công.
> * **Mốc tiếp tục khi quay lại:** **Giai đoạn 5A.2 — Product API, Taste Guide & Live Cart Hydration** (trên nhánh `feat/phase-5a-frontend-backend-integration`).

---

## 1. Tổng quan Lộ trình Dự án (Mini Full-stack MVP)

| Giai đoạn | Nội dung | Trạng thái |
| :--- | :--- | :--- |
| **Giai đoạn 1** | Nhận diện thương hiệu & Design System (`brand-guidelines.md`, `DESIGN_SYSTEM.md`, `assets/design-tokens.*`, `assets/brand/*`, `AGENTS.md`, `PRODUCT.md`) | **Hoàn thành** |
| **Giai đoạn 2.1** | Khởi tạo Frontend & Xây dựng Trang chủ (Mock Data chuẩn TypeScript) + 7 bước tinh chỉnh + Đánh giá lại `/impeccable critique` + Foundation Lock (`N1–N7`) | **Hoàn thành (mã nguồn & build)** |
| **Giai đoạn 2.2A** | Trang Cửa hàng (`/products`) với bộ lọc tách biệt & đồng bộ URL query + Trang Chi tiết sản phẩm (`/products/:slug`) kèm biến thể/độ xay/số lượng/404 | **Hoàn thành (mã nguồn & build)** |
| **Giai đoạn 2.2B** | Hệ thống Giỏ hàng thực tế trên Frontend (`CartContext`, `cartService`, `localStorage`, đồng bộ giá/tồn kho từ `productService`, trang `/cart` & bộ đếm Header) | **Hoàn thành (mã nguồn & build)** |
| **Giai đoạn 2.2C** | Hệ thống Đặt hàng mô phỏng (`/checkout` COD mô phỏng, validation + focus lỗi, `orderService` không lưu PII, trang `/order-confirmation/:orderCode`) | **Hoàn thành (mã nguồn & build)** |
| **Giai đoạn 2.2D** | Tài khoản khách hàng (`/account` lịch sử đơn mô phỏng đọc `tnx_demo_orders_v1`) và giao diện chuẩn bị `/login`, `/register` (khóa gửi, không fake auth) | **Hoàn thành (mã nguồn & build)** |
| **Giai đoạn 2.2E** | Các trang thông tin thương hiệu & hỗ trợ (`/about`, `/contact`, `/policies/shipping`, `/policies/returns`) | **Hoàn thành (mã nguồn & build)** |
| **Giai đoạn 3A** | Luxury Coffee Editorial Redesign Concept (Comp-first): Khóa **Phương án A — Dark Cinematic Luxury**, hoàn thiện bản mẫu Desktop `1440px` & Mobile `375px` + Final Visual Refinement | **Hoàn thành** |
| **Giai đoạn 3B** | Triển khai Phương án A lên Trang chủ, thành phần dùng chung (`SiteHeader`, `SiteFooter`, `SiteLayout`, `Button`, `ProductCard`, `FlavorProfileBar`), Design Tokens v2.0 & 8 ảnh WebP | **Hoàn thành** |
| **Giai đoạn 3C** | Đồng bộ Dark Cinematic Luxury cho trang Cửa hàng (`/products`), trang Chi tiết sản phẩm (`/products/:slug`) và `Breadcrumb` nền tối | **Hoàn thành** |
| **Giai đoạn 3D** | Đồng bộ toàn bộ trang Giỏ hàng, Checkout, Xác nhận đơn, Tài khoản/Auth, Giới thiệu, Liên hệ, Chính sách, Nguồn ảnh, `404`, tách mã route (`N16`) & Hotfix Duplicate Router | **Hoàn thành & đã merge vào `main` (PR #1 — `a465d2a`)** |
| **Giai đoạn 3E.1** | Phòng thử nghiệm Chuyển động 3D độc lập (`docs/concepts/phase-3e-1/motion-lab-3d.html`, Comp-first A–F) trên nhánh `experiment/phase-3e-3d-motion` (`faf97a3`) | **Hoàn thành** |
| **Giai đoạn 3E.2** | Triển khai chính thức 3 hiệu ứng CSS+React ổn định (**A: 3D Tilt**, **B: Multi-layer Parallax**, **C: Luxury 3D Button**); đã thử nghiệm & gỡ bỏ mô hình WebGL/Three.js (F) vì lý do hiệu suất trên laptop | **Hoàn thành & đã merge vào `main` (PR #2 — `6113f68`)** |
| **Giai đoạn 3E.3** | Kiểm thử toàn diện Responsive (`320–1920px`), Accessibility, hiệu suất, câu chuyện thương hiệu mới, tạo `npm run test:qa`, `docs/frontend-qa-report.md` & `docs/frontend-handover.md` | **Hoàn thành & đã merge vào `main` (PR #3 — `6a28a4d` · FRONTEND FREEZE)** |
| **Giai đoạn 4A** | **Phân tích và thiết kế PostgreSQL:** Mô hình **8 bảng** (`categories`, `products`, `product_variants`, `grind_options`, `product_grind_options`, `product_origins`, `orders`, `order_items`), 2 sơ đồ ERD Crow's Foot, Data Dictionary, Idempotency + khóa dòng, `X-Guest-Token` bắt buộc (`POST`/`GET`/`DELETE`, 0 PII) & API Contract `/api/v1` (`docs/backend/*`) | **Hoàn thành & đã merge vào `main` (PR #4 — `23525ea`)** |
| **Giai đoạn 4B** | **Khởi tạo Python, FastAPI, PostgreSQL (`4B.1–4B.8`):** `backend/.venv` Python `3.12.10`, 8 SQLAlchemy 2.0 ORM models, Alembic `0001_initial_8_tables.py`, 37 bản ghi Seed idempotent, FastAPI `app/main.py` + CORS + `/docs` + `GET /api/v1/health` (`18/18` pytest PASS & nghiệm thu Swagger UI) | **Hoàn thành & đã merge vào `main` (PR #5 — `1acbc91`)** |
| **Giai đoạn 4C** | **Xây dựng Product REST API (`4C.1–4C.3`):** 4 endpoint `/api/v1/categories`, `/api/v1/products`, `/api/v1/products/{slug}`, `/api/v1/products/{slug}/related` (`limit` `1–6`), lọc/tìm kiếm tiếng Việt/sắp xếp/phân trang/N9/đa vùng trồng, `selectinload` loại bỏ N+1 trên tập thử nghiệm & `77/77` pytest PASS | **Hoàn thành & đã merge vào `main` (PR #6 — `4723073`)** |
| **Giai đoạn 4C.4** | **Frontend & Product Catalog Refinement (`4C.4.0–4C.4.5`):** Mở rộng danh mục `8` SP / `18` biến thể / `64` bản ghi mỗi DB / `213` tồn kho mẫu / `0` migration, tinh chỉnh Header/Hero/Card và nâng cấp Chọn gu Manhattan (`500/500` tổ hợp PASS) | **Hoàn thành & đã merge vào `main` (PR #7 — `4268411`)** |
| **Giai đoạn 4D** | **Xây dựng Order API mô phỏng (`4D.0–4D.4`):** 4 endpoint `/api/v1/orders*`, Transaction `FOR UPDATE`, Idempotency 3 lớp, Rate Limit, `215/215` pytest, `11/11` Live HTTP Smoke Test & nghiệm thu thủ công `10/10` | **Hoàn thành & đã merge vào `main` (PR #8 — `9c34d04`)** |
| **Giai đoạn 5A** | **Kết nối Frontend với Backend (`5A.0–5A.4`):** Đã commit `5A.0` (`5ce35f6`) & nghiệm thu `5A.1` (`apiClient.ts`, `guestSessionService.ts`, `editorialContent.ts`, đồng bộ DTO types, `7/7` nhóm kiểm thử mới, `22/22` SSR, `500/500` Manhattan, `215/215` pytest PASS) | **Tạm dừng tại checkpoint 5A.1 — Tiếp theo: 5A.2** |
| **Giai đoạn 5B** | **Kiểm thử toàn hệ thống:** Kiểm thử luồng End-to-End Frontend ↔ FastAPI ↔ PostgreSQL, xử lý lỗi mạng, CORS & tính toàn vẹn dữ liệu | Chưa bắt đầu |
| **Giai đoạn 6** | **Deployment và Portfolio Release V1.0:** Hoàn thiện `README.md`, cấu hình môi trường & triển khai bản Full-stack Portfolio cho bạn bè trải nghiệm | Chưa bắt đầu |
| **Future Roadmap** | **Tạm hoãn (ngoài phạm vi MVP hiện tại):** Authentication JWT, đăng nhập/đăng ký thật, bảng `users`, Admin Dashboard, RBAC, Email/OTP, thanh toán & vận chuyển thật | Tạm hoãn *(Sau V1.0)* |

---

## 2. Nhật ký Hoàn thành Các Bước Tinh chỉnh Trang chủ (Giai đoạn 2.1)

### Bước 1 — `/impeccable typeset` *(Đã hoàn thành mã nguồn)*
* Xử lý `F0`, `F4`, `F21`, `F22`: sửa lỗi Tailwind v4 biên dịch `font-[var(--tnx-font-*)]` sang `font-display` / `font-sans`; tạo `<BrandLogo />`; nâng Đồng Hun lên `#7A5628`; xóa 21 biến tự tham chiếu vòng bằng `@theme inline` và gỡ mã hex hardcode.

### Bước 2 — `/impeccable harden` *(Đã hoàn thành mã nguồn)*
* Xử lý `F1`, `F2`, `F12`, `F24`, `F25`: `ScrollManager` (`ScrollToHash`/`ScrollToTop`), `scroll-mt`, nút `Xóa tìm kiếm` + chấm chỉ báo, `Loading`/`Error`/`Empty` không độ trễ giả, `<CoffeeImage />` fallback.

### Bước 3 — `/impeccable audit` *(Đã hoàn thành mã nguồn)*
* Xử lý `F3`, `F6`, `F7`, `F8`, `F9`, `F23`, `F27` (A11y): Header `<Link>` + `aria-current`, `Escape` + mutex ngăn kéo + `aria-live`, WAI-ARIA Tabs + phím mũi tên, vùng chạm mobile `≥ 44px`, Skip-to-content, khôi phục `:focus-visible`, `--color-control-border` (`#8A7D70`), stretched link thẻ sản phẩm & chuẩn hóa heading Footer.

### Bước 4 — `/impeccable layout` *(Đã hoàn thành mã nguồn)*
* Xử lý `F10`, `F11`, `F13`, `F14`, `F15`, `F17`: mở rộng khung biên tập `1280px`, nâng cỡ logo Header, Hero mobile image-first, đưa Sản phẩm nổi bật lên ngay sau Hero với 1 bộ lọc duy nhất (xóa `CategorySection.tsx`), hiển thị nhất quán 4 sản phẩm kèm nhãn `Nguyên hạt`/`Rang xay sẵn` và `Hợp pha`, gỡ hộp KPI xanh ở Vùng trồng sang bố cục kể chuyện 4 vùng riêng biệt.

### Bước 5 — `/impeccable clarify` *(Đã hoàn thành mã nguồn)*
* Xác thực dữ liệu vùng trồng theo nguồn tin cậy (Cục Sở hữu trí tuệ GI `00004` Buôn Ma Thuột & GI `00058` Sơn La, Cầu Đất, Khe Sanh), đổi tên `Robusta Buôn Ma Thuột`, xóa nhãn `Mẻ rang mới`, tối ưu copy (`F16`, `F18`, `F19`, `F20`) và thay thế toàn bộ ảnh sản phẩm bằng ảnh chụp thật từ Wikimedia Commons.

### Bước 6 — `/impeccable optimize` *(Đã hoàn thành mã nguồn & tối ưu tài nguyên)*

#### 2.6.1. Rà soát hình ảnh & ghi công bản quyền
* **Phối Trộn Ngày Xưa (70/30):** Đổi chú thích thành **`Ảnh minh họa hạt cà phê rang`** (không khẳng định là hỗn hợp Robusta và Arabica do nguồn gốc `File:Roasted coffee beans.jpg` chỉ mô tả chung là hạt cà phê rang).
* **Arabica Khe Sanh sơ chế mật:** Thay bằng ảnh chụp thật đã xác minh giống Arabica từ Wikimedia Commons (**[File:Australian_arabica_roasted.jpg](https://commons.wikimedia.org/wiki/File:Australian_arabica_roasted.jpg)** — tác giả ZELSC, giấy phép **CC0 1.0**), cắt gọn vùng hạt trung tâm theo tỷ lệ `4:5` (`800×1000px`), điều chỉnh nhẹ sáng `+8%` / bão hòa `+6%`, chuyển WebP (`148.6 KB`) và giữ chú thích **`Ảnh minh họa hạt Arabica rang`**.
* **Trang ghi công bản quyền công khai:** Tạo [ImageSourcesPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ImageSourcesPage.tsx) tại đường dẫn `/image-sources` và gắn liên kết **`Nguồn ảnh & bản quyền`** trong Footer (`SiteFooter.tsx`), ghi đầy đủ nguồn, tác giả, giấy phép và các chỉnh sửa kỹ thuật.

#### 2.6.2. Tối ưu toàn bộ hình ảnh sang WebP (`F26`)
* Chuyển toàn bộ **6 ảnh** sang WebP (tỷ lệ chính xác `4:3` cho Hero/Story và `4:5` cho 4 sản phẩm), xóa sạch 6 tệp JPG/PNG cũ và 2 bản SVG logo trùng thừa trong `frontend/public/brand/` (giữ lại `favicon.svg` và lưu bản gốc ở `assets/brand/`):
  * **Tổng dung lượng trước tối ưu:** `4,976.5 KB` (~4.86 MB)
  * **Tổng dung lượng sau tối ưu:** **`660.9 KB`** (~0.65 MB) — **giảm `86.7%` (`-4,315.6 KB`)**.
* Chi tiết từng tệp và bảng so sánh trước/sau lưu tại [image-sources.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/image-sources.md).

#### 2.6.3. Tối ưu hiệu suất Frontend (CLS & LCP)
* Mở rộng `CoffeeImage.tsx` hỗ trợ `width`, `height`, `decoding`, `fetchPriority` và thêm `imageWidth`, `imageHeight` vào `CoffeeProduct`.
* Ảnh Hero (`hero-phin.webp`, `1080×810`): thêm `<link rel="preload" as="image" href="/images/hero-phin.webp" type="image/webp" fetchpriority="high" />` trong `frontend/index.html`, đặt `loading="eager"`, `decoding="sync"`, `fetchPriority="high"` (không lazy-load ảnh LCP).
* Ảnh ngoài màn hình đầu (`story-roast.webp`, 4 ảnh sản phẩm, thumbnail Chọn gu): đặt đầy đủ `width`/`height`, `loading="lazy"`, `decoding="async"`.
* Không cài thêm bất kỳ thư viện nào vào `frontend/package.json` (tối ưu ảnh chạy bằng script cục bộ ngoài thư mục dự án).

#### 2.6.4. Tệp tạo mới, chỉnh sửa & xóa ở Bước 6
* **Tạo mới:** `frontend/src/pages/ImageSourcesPage.tsx`, `frontend/public/images/hero-phin.webp`, `story-roast.webp`, `beans-robusta-bmt.webp`, `beans-arabica-caudat.webp`, `beans-blend-ngayxua.webp`, `beans-arabica-khesanh.webp`.
* **Đã xóa (tài nguyên cũ/dư thừa):** 6 tệp `.jpg`/`.png` cũ trong `frontend/public/images/` và 2 tệp `logo-wordmark-*.svg` không còn dùng trong `frontend/public/brand/`.
* **Chỉnh sửa:** `frontend/index.html`, `frontend/src/App.tsx`, `frontend/src/types/coffee.ts`, `frontend/src/data/mockProducts.ts`, `frontend/src/components/ui/CoffeeImage.tsx`, `frontend/src/components/layout/SiteFooter.tsx`, `frontend/src/components/home/HeroSection.tsx`, `frontend/src/components/home/BrandStorySection.tsx`, `frontend/src/components/home/FeaturedProductsSection.tsx`, `frontend/src/components/home/TasteGuideSection.tsx`, `frontend/src/pages/UpcomingPage.tsx`, `docs/image-sources.md`, `docs/progress.md`.

#### 2.6.5. Kết quả kiểm thử (Bước 6)
* **Build TypeScript & Vite (`npm --prefix frontend run build`):** **PASS** (`tsc -b && vite build`, `0` lỗi, `6.30s`; CSS `34.29 kB` / `7.38 kB` gzip; JS `339.18 kB` / `102.05 kB` gzip).
* **Kiểm tra đường dẫn & tham chiếu ảnh:** `0` tham chiếu `.jpg`/`.png` cũ; **6/6** đường dẫn `.webp` tồn tại đầy đủ trong cả `frontend/public/images/` và `frontend/dist/images/`.
* **Bảo toàn Bước 1–5:** `TSX hex/font-[: 0`, `BadFontWeight: 0`, `Circular: 0`, `ScrollMt: 2`, không cài thêm thư viện nào vào `frontend/package.json`.
* **Kiểm thử chưa thực hiện được:** Kiểm tra giao diện desktop/mobile trực tiếp trên Chrome và đo **Lighthouse (LCP/CLS/INP thực tế)** chưa thực hiện được do Chrome trên máy chưa bật *Remote Debugging* (`DevToolsActivePort` — `ENOENT`); **không tự ước lượng hay đưa ra điểm Lighthouse chưa đo thực tế**.

### Bước 7 — `/impeccable polish` — Motion & Polish *(Đã hoàn thành mã nguồn & kiểm tra build)*

#### 2.7.1. Hệ thống Motion Design System (không cài thêm thư viện)
* Bổ sung **Motion Tokens** đồng bộ vào `assets/design-tokens.json`, `assets/design-tokens.css` và `frontend/src/styles/design-tokens.css`: sắc xanh hover thương hiệu `--tnx-shutter-green-bright: #2B594A` (`7.47:1` trên `#FAF7F2`, `6.66:1` trên `#EFEAE0`), thời lượng (`press: 140ms`, `hover: 220ms`, `bounce: 300ms`, `ripple: 520ms`, `reveal: 480ms`), đường cong easing (`--tnx-ease-out-expo`, `--tnx-ease-bounce-soft`) và màu ánh sáng/gợn sóng nhẹ (`--tnx-glow-primary`, `--tnx-ripple-on-primary`, `--tnx-ripple-on-light`).
* Tạo [motion.css](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/styles/motion.css), hook dùng chung [useRipple.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/hooks/useRipple.ts) và component [ScrollReveal.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/ScrollReveal.tsx) (dùng `IntersectionObserver`, chỉ phát 1 lần, mặc định hiển thị nếu không có JS/Observer hoặc bật giảm chuyển động, ngắt observer sau khi hiện để không rò rỉ tài nguyên).
* Hỗ trợ đầy đủ `@media (prefers-reduced-motion: reduce)`: tắt dịch chuyển/phóng to/keyframe nhưng vẫn giữ phản hồi màu sắc và gạch chân trạng thái tĩnh rõ ràng.

#### 2.7.2. Các hiệu ứng & tương tác đã triển khai
* **Header — Hover Glow & Click Bounce (`SiteHeader.tsx`):** Áp dụng cho cả 5 mục (`Sản phẩm`, `Câu chuyện`, `Vùng trồng`, `Chọn gu`, `Liên hệ`). Hover chuyển `#2B594A` + `text-shadow` dịu + gạch chân quét trái → phải (`220ms`); click chạy bounce `scale(0.95) → scale(1.04) → scale(1)` kết hợp dịch dọc `2px` (`300ms`) chỉ tác động lên `<span class="tnx-nav-label">` bên trong (không xê dịch Header, không trễ điều hướng); phân biệt rõ `active` (`aria-current`), `hover` và `:focus-visible`.
* **CTA — Ripple Effect (`Button.tsx`, `useRipple.ts`):** Dùng chung trong cả `Button` và `ButtonLink` (áp dụng cho `Khám phá sản phẩm`, `Tìm gu cà phê`, `Xem sản phẩm`, `Xem chi tiết`, `Đọc thêm`, `Thử lại`, nút CTA trang con). Hover đổi sắc độ + nâng nhẹ `1px`; click chuột/cảm ứng bung sóng đúng vị trí chạm, bàn phím `Enter`/`Space` bung từ tâm nút (`520ms`), giới hạn trong khung `overflow-hidden`, tự dọn qua `onAnimationEnd` và không trì hoãn điều hướng.
* **Hero Animation (`HeroSection.tsx`):** Xuất hiện 1 lần theo trình tự fade-up ngắn (`0ms / 75ms / 145ms / 205ms`) cho tiêu đề, mô tả, 2 CTA và dòng chú thích; ảnh phin `hero-phin.webp` bắt đầu từ `opacity: 0.92` để không cản trở LCP.
* **Scroll Reveal (`FeaturedProductsSection`, `BrandStorySection`, `OriginRegionsSection`, `TasteGuideSection`):** Fade-up mượt khi cuộn đến, stagger `75ms` cho 4 thẻ sản phẩm và `65ms` cho 4 dòng vùng trồng, không scroll hijacking.
* **Product Card Interaction (`FeaturedProductsSection.tsx`):** Hover phóng nhẹ ảnh `scale-[1.045]` bên trong khung `4:5` (`overflow-hidden`), tăng nổi bật tên sản phẩm, đẩy nhẹ mũi tên `ChevronRight` luôn hiển thị sẵn; click phản hồi nhấn `active:scale-[0.985]` bảo toàn stretched `<Link>`.
* **Interactive Taste Guide (`TasteGuideSection.tsx`, `FlavorProfileBar.tsx`):** Chuyển tab mượt, giữ chiều cao ổn định (`min-h-[430px]`) tránh nhảy khung, thanh hương vị chuyển động `scaleX` có độ trễ bậc `35ms`, nội dung & sản phẩm gợi ý chuyển bằng fade ngắn, đồng bộ CTA `Xem chi tiết`, bảo toàn WAI-ARIA Tabs và phím mũi tên.
* **Micro-interactions toàn trang (`SiteHeader`, `FeaturedProductsSection`, `SiteFooter`, `App.tsx`):** Hover/press cho Tìm kiếm, Tài khoản, Giỏ hàng, Menu; drawer Search/Mobile Menu mở mượt (`.tnx-panel-enter`); chip lọc danh mục có ripple nhẹ; gạch chân editorial (`.tnx-inline-link`) trên liên kết Footer; fade chuyển trang theo `pathname` trong `App.tsx` không ảnh hưởng `ScrollManager` hay `#hash`.

#### 2.7.3. Tệp tạo mới & chỉnh sửa ở Bước 7
* **Tạo mới:** `frontend/src/styles/motion.css`, `frontend/src/hooks/useRipple.ts`, `frontend/src/components/ui/ScrollReveal.tsx`.
* **Chỉnh sửa:** `assets/design-tokens.json`, `assets/design-tokens.css`, `frontend/src/styles/design-tokens.css`, `frontend/src/styles/index.css`, `frontend/src/components/ui/Button.tsx`, `frontend/src/components/ui/FlavorProfileBar.tsx`, `frontend/src/components/layout/SiteHeader.tsx`, `frontend/src/components/layout/SiteFooter.tsx`, `frontend/src/components/home/HeroSection.tsx`, `frontend/src/components/home/FeaturedProductsSection.tsx`, `frontend/src/components/home/BrandStorySection.tsx`, `frontend/src/components/home/OriginRegionsSection.tsx`, `frontend/src/components/home/TasteGuideSection.tsx`, `frontend/src/App.tsx`, `docs/progress.md`.

#### 2.7.4. Kết quả kiểm thử (Bước 7)
* **Build TypeScript & Vite (`npm --prefix frontend run build`):** **PASS** (`tsc -b && vite build`, `0` lỗi, `7.49s`; CSS `41.97 kB` / `8.54 kB` gzip; JS `346.50 kB` / `103.81 kB` gzip).
* **Kiểm tra tĩnh & hồi quy Bước 1–6:** `design-tokens.json` hợp lệ; `BadFontWeight: 0`, `Circular: 0`, `ScrollMt: 2`; tồn tại đầy đủ `tnx-nav-bounce`, `tnx-ripple-expand`, `tnx-hero-text-enter`, `prefers-reduced-motion` trong CSS biên dịch; `TSX_BadFont: 0`, `TSX_Hex: 0`; `focus:outline-none` chỉ nằm trên `<main tabIndex={-1}>`; không cài thêm thư viện (`dependencies` giữ nguyên `lucide-react`, `react`, `react-dom`, `react-router-dom`); đủ `6/6` ảnh `.webp` trong `frontend/dist/images/`.
* **Tương phản WCAG 2.1 màu hover mới (`#2B594A`):** `7.47:1` trên nền Kem Giấy (`#FAF7F2`) và `6.66:1` trên nền Cát Ấm (`#EFEAE0`) — vượt ngưỡng AA (`4.5:1`).
* **Kiểm thử trình duyệt chưa thực hiện được:** Browser subagent không thể kết nối Google Chrome cục bộ do chưa bật *Remote Debugging* (`DevToolsActivePort` — `ENOENT`). Vì vậy các hạng mục kiểm tra trực tiếp hiệu ứng chuyển động (Hover Glow, Click Bounce, Ripple, Hero Animation, Scroll Reveal, Product Hover, Taste Guide, Responsive `375/768/1024/1440/1920px`, Reduced Motion, Keyboard Navigation và Console trình duyệt) **chưa được xác minh tự động trên trình duyệt thật**. Dev server đang chạy tại `http://127.0.0.1:5173/` để chủ dự án mở kiểm tra trực tiếp.

### Đánh giá lại `/impeccable critique` & Foundation Lock (`N1–N7`) *(Đã hoàn thành mã nguồn & build)*

* **Kết quả đánh giá lại sau 7 bước (dual-agent):** Điểm 8 hạng mục tăng **`5.4/10 → 7.2/10`** (`+1.8`); 10 Nielsen Heuristics tăng **`18/40 (Poor) → 28/40 (Good)`** (`+10`); `0` lỗi `P0`.
* **Đã khóa nền kỹ thuật 7 vấn đề (`N1–N7`) mà vẫn giữ nguyên toàn bộ hiệu ứng đã duyệt** (*Hover Glow, Click Bounce, Ripple, Hero Animation, Product Hover, Taste Guide Animation*):
  * **`N1`:** Tạo [SiteLayout.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/SiteLayout.tsx) dùng chung cho Skip link, Header, thông báo demo và Footer; chỉ dùng fade opacity `.tnx-route-fade` trên `<Outlet />` sau lần tải đầu (không che Hero LCP, không nháy Header hay cắt đứt Click Bounce khi đổi trang); đổi `animation-fill-mode: both → backwards` trong [motion.css](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/styles/motion.css) để không giữ `transform` cản trở `focus:fixed`.
  * **`N2`:** Khởi tạo `products` đồng bộ ngay lần render đầu trong [HomePage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/HomePage.tsx), loại bỏ lóe Empty state 1 frame và lệch tọa độ cuộn ban đầu.
  * **`N3`:** Bổ sung `translate,scale` vào toàn bộ lớp `transition-[...]` trong `Button.tsx`, `SiteHeader.tsx`, `FeaturedProductsSection.tsx`, `TasteGuideSection.tsx` để tương thích Tailwind v4 (`OldTransformOnlyTransition: 0`).
  * **`N4`:** Đổi `animate-pulse` sang `motion-safe:animate-pulse` trong `ProductCardSkeleton` và chặn `.animate-pulse` trong `@media (prefers-reduced-motion: reduce)` của `motion.css`.
  * **`N5`:** Chuyển kiểm tra viewport ban đầu của [ScrollReveal.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/ScrollReveal.tsx) sang `useLayoutEffect`, chỉ áp `transitionDelay` khi hiển thị, bổ sung dự phòng cuộn/hash/timeout an toàn và rút gọn từ 13 khối xuống còn **4 khối section lớn có chủ đích** (`FeaturedProducts`, `BrandStory`, `OriginRegions`, `TasteGuide`).
  * **`N6`:** Chặn phím `Space` kích ripple trên `<a>` (`ButtonLink`) trong [useRipple.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/hooks/useRipple.ts); chuyển click ngoài trong `SiteHeader.tsx` từ `mousedown` sang `pointerdown`; nâng vùng chạm `min-h-[44px]` đến `< lg` (`1024px`) cho `Button sm`, `FilterChip`, nút xóa tìm kiếm và link Footer để đạt chuẩn trên tablet (`640–1023px`).
  * **`N7`:** Bổ sung ghi rõ điều khoản chia sẻ bản phái sinh **CC BY-SA 4.0 / CC BY-SA 3.0**, đồng bộ nguồn gốc **ảnh biên tập demo tạo bằng AI** cho Hero/Story (khớp `docs/image-sources.md`) và `rel="noopener noreferrer"` trên [ImageSourcesPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ImageSourcesPage.tsx).
  * **Đồng bộ Design System:** Cập nhật [DESIGN_SYSTEM.md](file:///d:/DESIGN%20WEB%20COFFEE/DESIGN_SYSTEM.md) khớp thông số thực tế (`max-width: 1280px`, Header desktop `76px`, Hero H1 `44px–52px`, nguyên tắc chuyển động đã duyệt).
* **Kiểm thử build & hồi quy:** `npm --prefix frontend run build` **PASS** (`0` lỗi, `8.84s`; CSS `42.27 kB` / `8.59 kB` gzip; JS `346.61 kB` / `104.32 kB` gzip); `BadFontWeight: 0`, `Circular: 0`, `ResidualBothFill: 0`, `OldTransformOnlyTransition: 0`, `BadPulseTSX: 0`, `ScrollRevealCount: 4`, `OldMousedown: 0`, `TabletSmallTouch: 0`, `SiteHeaderMounts: 1`, `SiteFooterMounts: 1`, `TSX_BadFont: 0`, `TSX_Hex: 0`, `6/6` WebP. **Chưa kiểm thử trình duyệt trực tiếp** (Chrome chưa bật Remote Debugging — dev server đang chạy tại `http://127.0.0.1:5173/`).

### Giai đoạn 2.2A — Trang Cửa hàng (`/products`) & Chi tiết sản phẩm (`/products/:slug`) *(Đã hoàn thành mã nguồn, kiểm thử logic & build)*

* **Trang Cửa hàng ([ProductsPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ProductsPage.tsx)):**
  * Hiển thị đầy đủ danh mục từ `productService.ts`, đếm số kết quả (`aria-live="polite"`), tìm kiếm trực tiếp và sắp xếp giá (`Mặc định`, `Giá thấp đến cao`, `Giá cao đến thấp`).
  * Khắc phục **`N9`**: tách rõ 6 nhóm lọc độc lập (**Dạng cà phê**, **Phương pháp pha** khớp `recommendedBrews`, **Vùng trồng**, **Loại hạt**, **Mức rang**, **Chỉ hiện sản phẩm còn hàng**); đồng bộ cả bộ lọc Trang chủ để `"Rang xay pha phin"` hiển thị đủ *Robusta Buôn Ma Thuột* lẫn *Phối Trộn Ngày Xưa (70/30)*.
  * Khắc phục **`N10` & `N15`**: đồng bộ toàn bộ tìm kiếm/lọc/sắp xếp với URL query parameters qua [catalogQuery.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/utils/catalogQuery.ts), bảo toàn Back/Forward trình duyệt, phát hiện & thông báo khi đường dẫn có tham số query không hợp lệ kèm nút `"Làm sạch đường dẫn"`.
  * Bộ lọc thu gọn thành ngăn kéo có nút `"Bộ lọc (n)"` + `Escape` trên mobile/tablet, và thanh biên tập bên trái cố định nhẹ trên desktop; đủ 4 trạng thái `Loading`, `Error` (`Thử lại`), `Empty` (`Đặt lại tất cả bộ lọc`) và `Out of Stock`.
* **Trang Chi tiết sản phẩm ([ProductDetailPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ProductDetailPage.tsx)):**
  * Đầy đủ thông tin cà phê (ảnh 4:5 + link nguồn ảnh, tên, giá biến thể đang chọn + SKU, vùng trồng liên kết sang `/products?origin=...`, loại hạt, mức rang, sơ chế, kiểu pha liên kết sang `/products?brew=...`, mô tả, nốt hương, `FlavorProfileBar`, trạng thái tồn kho mẫu, sản phẩm liên quan dùng chung `ProductCard`).
  * Bộ chọn khối lượng (`250g / 500g / 1kg` chỉ theo biến thể thực tế trong `mockProducts.ts`, khóa biến thể hết hàng), bộ chọn dạng hạt & độ xay kèm diễn giải dễ hiểu, và bộ chọn số lượng chặn đúng mức tồn kho mẫu (`1..stockQuantity`) kèm tạm tính khi `SL > 1`.
  * **Chuẩn bị Giỏ hàng trung thực:** Nút `"Thêm vào giỏ hàng"` (hoặc `"Tạm hết hàng"` khi hết) hiển thị thông báo rõ ràng rằng Giỏ hàng sẽ triển khai đầy đủ ở **Giai đoạn 2.2B** — **không** tạo thông báo thêm giỏ thành công giả và **không** tăng bộ đếm `(0)`.
  * Xử lý 404 chuyên biệt cho `/products/:slug` không tồn tại (`ProductNotFound`).
* **Điều hướng, tái sử dụng & xử lý lỗi:**
  * Dùng chung `SiteLayout`, tạo [Breadcrumb.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/Breadcrumb.tsx) và [ProductCard.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/product/ProductCard.tsx) (dùng chung cho Trang chủ, Cửa hàng và Sản phẩm liên quan).
  * Liên kết từng vùng trồng trong [OriginRegionsSection.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/home/OriginRegionsSection.tsx) sang `/products?origin=...`; giữ trạng thái active `"Sản phẩm"` trên `SiteHeader` khi ở `/products*`; khắc phục **`N12`** (`try/catch` quanh `decodeURIComponent` trong `ScrollManager.tsx`).
* **Kiểm thử (Giai đoạn 2.2A):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `1.86s`; CSS `46.31 kB` / `9.29 kB` gzip; JS `387.34 kB` / `112.21 kB` gzip; `TS_Any: 0`, `TSX_Hex: 0`, `TSX_BadFont: 0`, `BadFontWeight: 0`, `Circular: 0`, `OldTransformOnly: 0`, `SiteHeaderMounts: 1`, `SiteFooterMounts: 1`).
  * Kiểm thử logic tự động qua Vite SSR loader: **PASS `26/26` assertions** (lọc đơn/kết hợp, tách format vs brew, tìm kiếm `N15`, sắp xếp giá tăng/giảm, biến thể/độ xay/hết hàng, slug 404, sản phẩm liên quan, parse/serialize & phát hiện URL query không hợp lệ).
  * **Chưa thực hiện:** Kiểm thử trực quan & tương tác trực tiếp trên trình duyệt Chrome (do Chrome chưa bật Remote Debugging — dev server đang mở tại `http://127.0.0.1:5173/`).

### Giai đoạn 2.2B — Hệ thống Giỏ hàng (`/cart` & `CartContext`) *(Đã hoàn thành mã nguồn, kiểm thử logic & build)*

* **Kiến trúc quản lý state & lưu trữ:**
  * Tạo [cart.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/types/cart.ts), [cartService.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/services/cartService.ts) và [CartContext.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/context/CartContext.tsx) bọc toàn bộ ứng dụng trong `App.tsx`, đồng bộ đa tab qua sự kiện `storage`.
  * Lưu `localStorage` tối giản (`productId`, `variantId`, `grindId`, `weightGrams`, `quantity` — không lưu giá, tồn kho hay thông tin cá nhân); luôn đồng bộ lại giá và tồn kho trực tiếp từ `productService.getProductAndVariantByIds`.
  * Tự động phát hiện và làm sạch dữ liệu `localStorage` lỗi JSON/sai cấu trúc, gỡ biến thể không còn tồn tại hoặc đã tạm hết hàng và kẹp số lượng theo tồn kho mẫu kèm thông báo rõ ràng (`CartSyncNotice`).
* **Thêm vào giỏ hàng & Đồng bộ Header:**
  * Kết nối nút `"Thêm vào giỏ hàng"` trong [ProductDetailPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ProductDetailPage.tsx): cộng dồn khi trùng biến thể + độ xay, tách dòng khi khác biến thể hoặc khác độ xay, chặn thêm sản phẩm hết hàng và kiểm tra tổng số lượng trên cùng `variantId` (kể cả khi chia nhiều độ xay) không vượt tồn kho mẫu; hiển thị thông báo kết quả thực tế kèm lối dẫn sang `/cart`.
  * Đồng bộ bộ đếm `Giỏ hàng (n)` trên [SiteHeader.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/SiteHeader.tsx) kèm hiệu ứng `.tnx-cart-badge-pop` (tôn trọng `prefers-reduced-motion`).
* **Trang Giỏ hàng ([CartPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/CartPage.tsx)):**
  * Hiển thị đầy đủ ảnh `4:5`, tên sản phẩm, khối lượng, độ xay, đơn giá, bộ tăng/giảm số lượng theo tồn kho mẫu, nút xóa từng dòng, xác nhận xóa toàn bộ 2 bước (không dùng popup trình duyệt), thành tiền từng dòng, tổng số lượng, tổng tiền (`tabular-nums`), nút `"Tiếp tục mua sắm"` (`/products`) và `"Tiến hành đặt hàng"` (`/checkout` — hiển thị trang chờ Giai đoạn 2.2C trung thực, không tạo phí vận chuyển/mã giảm giá/đơn hàng giả).
  * Xử lý đầy đủ trạng thái giỏ hàng trống và thông báo đồng bộ khi biến thể thay đổi.
* **Kiểm thử (Giai đoạn 2.2B):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `3.88s`; CSS `47.51 kB` / `9.45 kB` gzip; JS `410.63 kB` / `117.58 kB` gzip; `TS_Any: 0`, `TSX_Hex: 0`, `TSX_BadFont: 0`, `BadFontWeight: 0`, `Circular: 0`, `OldTransformOnly: 0`, `CartPop: True`, `ReducedCartPop: True`, `SiteHeaderMounts: 1`, `SiteFooterMounts: 1`).
  * Kiểm thử logic tự động qua Vite SSR loader: **PASS toàn bộ kịch bản** (thêm mới & cộng dồn, tách dòng khác độ xay/khối lượng, chống vượt tồn kho chéo độ xay trên cùng biến thể, từ chối sản phẩm hết hàng, cập nhật số lượng & xóa dòng, tính tổng tiền đồng bộ `productService`, lưu/tải lại `localStorage` không chứa dữ liệu nhạy cảm, xử lý JSON hỏng/sai cấu trúc/biến thể không tồn tại/vượt kho, giỏ hàng trống và hồi quy Giai đoạn 2.2A).
  * **Chưa xác minh được:** Kiểm thử trực quan & tương tác trực tiếp trên trình duyệt thật (responsive `375px–1920px`, hiệu ứng `.tnx-cart-badge-pop`, reload trình duyệt thực tế và đồng bộ giữa 2 tab Chrome) do chưa chạy Browser Agent.

### Giai đoạn 2.2C — Hệ thống Đặt hàng mô phỏng (`/checkout` & `/order-confirmation/:orderCode`) *(Đã hoàn thành mã nguồn, kiểm thử logic & build)*

* **Hệ thống đơn hàng & Bảo vệ riêng tư ([order.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/types/order.ts), [orderService.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/services/orderService.ts)):**
  * Định nghĩa `DemoOrderRecord` & `OrderItemSnapshot` khớp cấu trúc bảng `order_items` tương lai, sinh mã đơn duy nhất `TNX-DEMO-YYYYMMDD-XXXX`, trạng thái `Chờ xác nhận (mô phỏng)` và phương thức thanh toán duy nhất `COD — Thanh toán khi nhận hàng (mô phỏng)`.
  * Chuẩn hóa khoảng trắng và validate biểu mẫu (bắt buộc Họ tên, Số điện thoại Việt Nam, Tỉnh/Thành, Địa chỉ; Email không bắt buộc nhưng kiểm tra định dạng khi nhập; trả về đúng `firstErrorField` để đưa focus tới ô lỗi).
  * Trước khi tạo đơn, luôn kiểm tra lại giỏ hàng khác rỗng, đối chiếu toàn bộ biến thể/độ xay/tồn kho mẫu và tính tổng tiền hoàn toàn từ `productService` (không tin giá từ client).
  * Lưu lịch sử đơn hàng demo (`tnx_demo_orders_v1`) chuẩn bị cho Giai đoạn 2.2D **chỉ gồm dữ liệu không nhạy cảm** — **tuyệt đối không lưu** họ tên, số điện thoại, email, tỉnh/thành, địa chỉ hay ghi chú vào `localStorage`.
* **Trang Checkout ([CheckoutPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/CheckoutPage.tsx)):**
  * Dùng chung `SiteLayout`, gồm 2 khu vực rõ ràng (Khu vực 1: Thông tin nhận hàng + cảnh báo không nhập thông tin thật + nút `"Điền dữ liệu mẫu kiểm thử"` + COD mô phỏng; Khu vực 2: Tóm tắt đơn hàng đồng bộ `CartContext`, ghi rõ chưa tính phí giao hàng và không có mã giảm giá).
  * Chặn đặt hàng khi giỏ hàng trống, hiển thị lỗi ngay dưới từng ô, tự động focus ô lỗi đầu tiên, khóa chống gửi trùng bằng `useRef` đồng bộ + trạng thái loading, và **chỉ làm trống giỏ hàng sau khi tạo thành công bản ghi đơn hàng demo**.
* **Trang Xác nhận đơn hàng ([OrderConfirmationPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/OrderConfirmationPage.tsx)):**
  * Hiệu ứng **Success Checkmark** SVG nhẹ trong `motion.css` (tôn trọng `prefers-reduced-motion`).
  * Hiển thị rõ mã đơn, thời điểm tạo, trạng thái demo, phương thức COD mô phỏng, tóm tắt từng sản phẩm, tổng tiền hàng, cảnh báo trung thực đây là đơn hàng mô phỏng (chưa thanh toán/giao hàng thật) và nút `"Tiếp tục mua sắm"`. Hỗ trợ tải lại trang qua `getDemoOrderByCode` và xử lý mã đơn không tồn tại.
* **Kiểm thử (Giai đoạn 2.2C):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `3.48s`; CSS `49.47 kB` / `9.74 kB` gzip; JS `444.38 kB` / `124.95 kB` gzip; `Checkmark: True`, `ReducedCheckmark: True`, `TS_Any: 0`, `TSX_Hex: 0`, `TSX_BadFont: 0`, `BadFontWeight: 0`, `Circular: 0`, `OldTransformOnly: 0`, `SiteHeaderMounts: 1`, `SiteFooterMounts: 1`).
  * Kiểm thử logic tự động qua Vite SSR loader: **PASS toàn bộ kịch bản** (validation thiếu/sai SĐT/email + cắt khoảng trắng + `firstErrorField`, giỏ hàng trống, biến thể hết hàng/không tồn tại/vượt tồn kho chéo độ xay, tính tổng tiền `955.000₫` khớp `productService`, sinh mã đơn duy nhất, xác minh chuỗi JSON trong `localStorage` **không chứa bất kỳ PII nào**, tra cứu lại mã đơn khi reload, chịu lỗi JSON hỏng và hồi quy 2.2A–2.2B).
  * **Chưa xác minh được:** Kiểm thử trực tiếp trên trình duyệt thật (responsive `375px–1920px`, focus bàn phím thực tế vào ô lỗi, thao tác click nhanh liên tiếp trên nút đặt hàng và hiệu ứng Success Checkmark / `prefers-reduced-motion`).

### Giai đoạn 2.2D — Tài khoản khách hàng & Lịch sử đơn hàng mô phỏng (`/account`, `/login`, `/register`) *(Đã hoàn thành mã nguồn, kiểm thử logic & build)*

* **Mở rộng `orderService.ts` (không sao chép logic):**
  * Bổ sung `loadDemoOrdersWithStatus` (phát hiện & tự động làm sạch JSON hỏng hoặc bản ghi sai cấu trúc trên `tnx_demo_orders_v1`), `filterAndSortDemoOrders` (tìm theo mã đơn, lọc theo trạng thái hiện có, sắp xếp ngày đặt mới nhất/cũ nhất), `clearDemoOrderHistory` (**chỉ xóa** `tnx_demo_orders_v1`, giữ nguyên giỏ hàng `tnx_cart_v1` và các khóa `localStorage` khác) và `formatOrderDateTime` dùng chung với `OrderConfirmationPage.tsx`.
* **Trang Tài khoản ([AccountPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/AccountPage.tsx)):**
  * Thiết kế theo phong cách cửa hàng biên tập (không giống SaaS dashboard), dùng chung `SiteLayout`, hiển thị rõ thông báo lịch sử chỉ lưu trên trình duyệt này và chưa gắn với tài khoản đã xác thực.
  * Gồm khu vực trạng thái tài khoản (`Khách trải nghiệm`), khung hồ sơ khách hàng chuẩn bị cho Backend (không tạo tên/email giả), và danh sách lịch sử đơn hàng mô phỏng (mã đơn, ngày đặt, sản phẩm & tổng số lượng, tổng giá trị, phương thức COD mô phỏng, trạng thái hiện có, nút xem chi tiết mở rộng tại chỗ kèm link sang trang xác nhận).
  * Hỗ trợ tìm kiếm theo mã đơn, lọc trạng thái hiện có (không bịa trạng thái vận chuyển giả), sắp xếp theo ngày, trạng thái lịch sử trống, thông báo khi dữ liệu lưu trữ không hợp lệ, đồng bộ đa tab qua sự kiện `storage`, và chức năng xóa lịch sử đơn demo có hộp xác nhận 2 bước nêu rõ hậu quả.
* **Giao diện chuẩn bị `/login` & `/register` ([AuthPreviewPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/AuthPreviewPage.tsx)):**
  * Đồng nhất nhận diện TIỆM NGÀY XƯA, thông báo rõ chức năng xác thực sẽ tích hợp ở Giai đoạn 4–5 (FastAPI + JWT); toàn bộ ô nhập và nút gửi đều khóa (`disabled`, `preventDefault`), không tạo fake auth/fake JWT và không lưu mật khẩu hay dữ liệu cá nhân vào `localStorage`/`sessionStorage`.
* **Kiểm thử (Giai đoạn 2.2D):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `3.70s`; CSS `50.36 kB` / `9.83 kB` gzip; JS `471.97 kB` / `128.80 kB` gzip; `TS_Any: 0`, `TSX_Hex: 0`, `TSX_BadFont: 0`, `BadFontWeight: 0`, `Circular: 0`, `OldTransformOnly: 0`, `SiteHeaderMounts: 1`, `SiteFooterMounts: 1`).
  * Kiểm thử logic tự động qua Vite SSR loader: **PASS toàn bộ kịch bản** (lịch sử trống, nhiều đơn khác ngày + reload, tìm kiếm theo mã đơn không phân biệt hoa/thường, lọc trạng thái, sắp xếp mới nhất/cũ nhất, làm sạch dữ liệu trộn bản ghi hỏng và JSON lỗi, xóa lịch sử xác nhận **giữ nguyên giỏ hàng `tnx_cart_v1` và khóa `unrelated_pref`**, không lưu thông tin nhạy cảm, hồi quy Giỏ hàng/Checkout).
  * **Chưa xác minh được:** Kiểm thử trực quan & tương tác trực tiếp trên trình duyệt thật (responsive `375px–1920px`, mở/đóng chi tiết đơn, hộp xác nhận xóa, bàn phím và `prefers-reduced-motion`).

### Giai đoạn 2.2E — Thông tin Thương hiệu & Hỗ trợ Khách hàng (`/about`, `/contact`, `/policies/shipping`, `/policies/returns`) *(Đã hoàn thành mã nguồn, kiểm thử hồi quy & build)*

* **Trang Giới thiệu ([AboutPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/AboutPage.tsx)):** Phong cách kể chuyện biên tập, trình bày giới thiệu TIỆM NGÀY XƯA, ý nghĩa tên thương hiệu, slogan *"Một chút xưa, một chút thơm."*, tinh thần cà phê Việt Nam, định hướng phát triển, 4 giá trị cốt lõi (*Mộc mạc, Chậm rãi, Am hiểu, Chỉn chu*), 4 vùng trồng tham chiếu (tái sử dụng `getOriginRegions()`, liên kết sang `/products?origin=...`), tận dụng ảnh WebP hiện có (`story-roast.webp`, `hero-phin.webp`) và lối dẫn tới `/products` & `/#chon-gu`; nêu rõ đây là dự án đang xây dựng/mô phỏng và không bịa năm thành lập, lịch sử hay địa chỉ xưởng rang.
* **Trang Liên hệ ([ContactPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ContactPage.tsx)):** Ghi nhận trung thực chưa công bố SĐT/email/địa chỉ/giờ mở cửa (không chèn Google Maps giả), liên kết tới `/policies/shipping`, `/policies/returns`, `/account`, `/image-sources`, và bố cục biểu mẫu 4 trường (`Họ và tên`, `Email`, `Chủ đề`, `Nội dung liên hệ`) ở trạng thái **xem trước khóa gửi** (`disabled`, `preventDefault`, không lưu PII, không báo gửi thành công giả).
* **Trang Chính sách giao hàng ([ShippingPolicyPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ShippingPolicyPage.tsx)) & Chính sách đổi trả ([ReturnsPolicyPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ReturnsPolicyPage.tsx)):** Gắn nhãn rõ **`Chính sách dự thảo · Phục vụ dự án mô phỏng`**, trình bày đủ cấu trúc các mục theo yêu cầu, ghi rõ các điều khoản thương mại chưa xác nhận (*không tự đặt phí ship, không cam kết thời gian giao hàng, không tạo cam kết đổi trả 7 ngày hay hoàn tiền chưa xác nhận*).
* **Điều hướng hoàn chỉnh:** Toàn bộ 14 route Storefront trong [App.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/App.tsx) đã có trang thật (`UpcomingPage` chỉ còn dùng cho fallback `404`), `SiteHeader` đánh dấu active `"Câu chuyện"` trên `/about`, `SiteFooter` nối thẳng `"Câu chuyện tiệm"` sang `/about` và cập nhật dòng hộp thư liên hệ trỏ sang `/contact`.
* **Kiểm thử (Giai đoạn 2.2E):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `4.91s`; CSS `51.52 kB` / `9.99 kB` gzip; JS `506.13 kB` / `135.47 kB` gzip; `TS_Any: 0`, `TSX_Hex: 0`, `TSX_BadFont: 0`, `BadFontWeight: 0`, `Circular: 0`, `OldTransformOnly: 0`, `SiteHeaderMounts: 1`, `SiteFooterMounts: 1`, `UpcomingRoutesInApp: 1` chỉ cho `404`, `FakeClaimsIn22E: 0`).
  * Kiểm thử hồi quy tự động toàn bộ Giai đoạn 2.2A–2.2D qua Vite SSR loader: **PASS** (`ALL_PHASE_2_2_REGRESSION_TESTS_PASSED`).
  * **Ghi nhận tối ưu cho GĐ 3:** Chunk JS chính vừa chạm `506.13 kB` (`> 500 kB` cảnh báo của Vite) — ghi vào backlog Giai đoạn 3 để tách code theo route bằng `React.lazy`.

### Giai đoạn 3A — Hoàn thiện Phương án A: Dark Cinematic Luxury (Comp-first) *(Hoàn thành bản mẫu Desktop & Mobile — Chưa sửa mã nguồn `frontend/`)*

* **Quyết định thiết kế đã khóa:** Chủ dự án chính thức chọn **Phương án A — Dark Cinematic Luxury** làm phong cách thiết kế cho TIỆM NGÀY XƯA; dừng phát triển Phương án B (chỉ giữ [option-b-warm-editorial.html](file:///d:/DESIGN%20WEB%20COFFEE/docs/concepts/phase-3a/option-b-warm-editorial.html) và [phase-3a-luxury-editorial-concept.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/phase-3a-luxury-editorial-concept.md) làm tư liệu lịch sử).
* **Bộ bản mẫu tương tác chính thức Phương án A (mở trực tiếp bằng trình duyệt, dùng 6 ảnh WebP hiện có, `0` thay đổi trong `frontend/`):**
  * [index.html](file:///d:/DESIGN%20WEB%20COFFEE/docs/concepts/phase-3a/index.html) — Trang mở đầu chính thức giới thiệu Phương án A & đường dẫn nhanh.
  * [option-a-dark-cinematic.html](file:///d:/DESIGN%20WEB%20COFFEE/docs/concepts/phase-3a/option-a-dark-cinematic.html) — Bản mẫu hoàn chỉnh **Desktop (`1440px`) ↔ Mobile (`375px`)** gồm đủ 5 chế độ xem (*Trang chủ 6 chương*, *Cửa hàng `/products`*, *Chi tiết SP `/products/:slug`*, *Định hướng Giỏ hàng & Checkout*, *Moodboard / WCAG / Motion Lab*) và nút **Giả lập Reduced Motion**.
  * [comp-shared.js](file:///d:/DESIGN%20WEB%20COFFEE/docs/concepts/phase-3a/comp-shared.js) — Tương tác xem trước đầy đủ (Scroll Progress 2px, Header Morph, Search & Mobile Menu Drawer có `Escape` + mutex, Parallax nhẹ, Hover Glow, Click Bounce, Ripple, khung bo bảo tàng `#EFEAE0` + hòa sắc 4 ảnh hạt thật, lọc/sắp xếp Cửa hàng, chọn biến thể/độ xay + Cart Badge Pop, WAI-ARIA Arrow Tabs trên Atlas 4 vùng & Chọn gu, Success Checkmark phát lại trong Motion Lab).
* **Tài liệu đặc tả đo đạc chính thức:** [phase-3a-option-a-design-spec.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/phase-3a-option-a-design-spec.md) — khóa bảng màu kèm kiểm chứng WCAG 2.1 (`#C4A477` chỉ dùng cho chữ trên nền tối, `#7A5628` trên nền sáng), thông số đo đạc Desktop `1440px` / Mobile `375px`, hợp đồng giao diện cho toàn bộ 14 route trang con (*Dark Sub-Banner + Light Surface*), 9 hiệu ứng bảo toàn + 6 hiệu ứng mới, danh sách 4 ảnh cảnh quan vùng trồng nguồn mở cần bổ sung ở GĐ 3B và kế hoạch chi tiết Giai đoạn 3B–3E (tích hợp `N8`, `N11`, `N13`, `N14`, `N15`, `N16`).
* **Lượt Final Visual Refinement (GĐ 3A):**
  * **Hero:** Căn khối nội dung sát trái thẳng hàng container `1280px`, giữ phin lệch phải, giảm tối lớp phủ vùng ảnh + thêm ánh sáng vàng ấm nhẹ, nhấn *`một chút thơm.`* bằng chữ nghiêng `Lora Italic` sắc Đồng cổ (`#C4A477` — `7.93:1` AAA trên `#18110E`), rút gọn câu chữ dư thừa và tối ưu khoảng thở mobile `375px`.
  * **Header:** Khôi phục mục **Tài khoản** (`/account`) trên desktop & menu mobile, giảm bóng đổ khi cuộn xuống `0 2px 12px rgba(0,0,0,0.14)`, giữ nhãn `Bản demo` ngắn gọn minh bạch.
  * **Sản phẩm nổi bật:** Đồng bộ góc cắt `4:5` và tông màu tự nhiên cho 4 ảnh hạt thật (lưu bản xem trước tại `docs/concepts/phase-3a/assets/beans-*.webp`, không dùng ảnh AI hay biến dạng hạt), nhẹ hóa khung thẻ (bỏ khung hộp dày), dịu lớp phủ hết hàng (`opacity: 0.88`) và tinh giản chỉ còn Vùng/Dạng → Tên → Giá & Xem chi tiết.
  * **Câu chuyện & Vùng trồng:** Viết lại lời văn biên tập trầm ấm (không bịa lịch sử, không tự giải thích kỹ thuật); tích hợp **4 ảnh cảnh quan thật đúng từng vùng** từ Wikimedia Commons (`region-caudat.webp`, `region-bmt.webp`, `region-sonla.webp`, `region-khesanh.webp` — đã kiểm tra trực quan từng ảnh) kèm chuyển cảnh nhẹ khi đổi vùng và liên kết lọc sẵn sang Cửa hàng.
  * **Chọn gu & Nội dung:** Thêm 4 biểu tượng dụng cụ pha nét mảnh `1.5px` (*Phin, Espresso, Pour-over, Cold Brew*), gỡ hộp dashboard sang bố cục thực đơn thử nếm mở, và loại bỏ toàn bộ thuật ngữ kỹ thuật (`WCAG`, mã hex, `passe-partout`, tiến độ lập trình) khỏi giao diện người dùng (chuyển gọn sang tab `Moodboard & Motion Lab`).
* **Trạng thái kiểm thử:** Đã kiểm chứng toán học WCAG 2.1 (`#C4A477` trên `#18110E`: `7.93:1` AAA), kiểm tra trực quan 8/8 ảnh WebP đã cắt/tối ưu bằng công cụ đọc ảnh, kiểm tra cú pháp JS (`node --check`) và bảo toàn nguyên trạng 100% mã nguồn `frontend/`; **chưa kiểm thử hiển thị trực tiếp trên trình duyệt Chrome** (do Chrome trên máy chưa bật Remote Debugging).

### Giai đoạn 3B — Triển khai Trang chủ Phương án A (Dark Cinematic Luxury) *(Đã hoàn thành mã nguồn, build & kiểm thử hồi quy 2.2)*

* **Tài nguyên ảnh & bản quyền:** Tích hợp 4 ảnh hạt cà phê thật đã đồng bộ góc cắt/tông màu (`800×1000px` WebP) và 4 ảnh cảnh quan địa phương thật từ Wikimedia Commons (`960×600px` WebP: `region-caudat.webp`, `region-bmt.webp`, `region-sonla.webp`, `region-khesanh.webp`) vào `frontend/public/images/`; cập nhật đầy đủ tác giả, nguồn, giấy phép CC BY / CC BY-SA (kèm điều khoản ShareAlike) và phân biệt rõ ảnh cảnh quan địa phương với ảnh vườn cà phê thương mại trên cả [docs/image-sources.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/image-sources.md) lẫn trang công khai [ImageSourcesPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ImageSourcesPage.tsx).
* **Design Tokens v2.0 & Motion (`N14`):** Đồng bộ `#18110E`, `#973F32`, `#C4A477`, biến nền tối và 6 motion tokens vào `assets/design-tokens.json`, `assets/design-tokens.css`, `frontend/src/styles/design-tokens.css`, `index.css` (gỡ `.tabular-nums` trùng lặp) và `motion.css` (nâng cấp Hover Glow sắc Đồng cổ, Cinematic Hero Zoom, Image Reveal, Panel Crossfade, bảo toàn `prefers-reduced-motion`). Nạp thêm `Lora Italic 500` trong `frontend/index.html`.
* **Thành phần dùng chung (`N11`, `N13`, `N14`):**
  * [ScrollProgressBar.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/ScrollProgressBar.tsx) (`2px` Đồng cổ rAF `scaleX`), [BrewMethodIcon.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/BrewMethodIcon.tsx) (4 SVG dụng cụ pha `1.5px`).
  * [SiteLayout.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/SiteLayout.tsx) (gắn `ScrollProgressBar`, gỡ dải banner demo dày tách Hero), [SiteHeader.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/SiteHeader.tsx) (Dark Espresso glass + Scroll Morph bóng nhẹ, khôi phục **Tài khoản `/account`**, nhãn `Bản demo` gọn, `role="region"` cho Search panel, Click Bounce không remount `<span>`), [SiteFooter.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/SiteFooter.tsx) (Espresso Đậm `#18110E` + viền Đồng cổ thay `border-white/15`).
  * [Button.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/Button.tsx) (thêm biến thể `ivory` & `outline-dark` dùng chung `useRipple`, chuẩn hóa viền `secondary`), [FlavorProfileBar.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/FlavorProfileBar.tsx) (nâng lên `role="meter"` + hỗ trợ `surface="dark"` sắc Đồng cổ), [ProductCard.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/product/ProductCard.tsx) (khung mảnh nhẹ, dịu lớp phủ hết hàng `opacity-90`, tinh giản 3 tầng thông tin).
* **5 Khu vực Trang chủ Phương án A:** [HeroSection.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/home/HeroSection.tsx) (căn trái thẳng container `1280px`, phin lệch phải + Parallax nhẹ desktop + ánh vàng ấm + *`một chút thơm.`* nghiêng Đồng cổ), [FeaturedProductsSection.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/home/FeaturedProductsSection.tsx) (phòng trưng bày nền Kem, giữ nguyên bộ lọc/tìm kiếm/4 trạng thái), [BrandStorySection.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/home/BrandStorySection.tsx) (Xanh rừng bất đối xứng `7/5` + Image Reveal), [OriginRegionsSection.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/home/OriginRegionsSection.tsx) (Atlas 4 vùng tương tác bàn phím + 4 ảnh cảnh quan thật `16:10` + Origin Crossfade + liên kết `/products?origin=...`), [TasteGuideSection.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/home/TasteGuideSection.tsx) (Editorial Tasting Sheet nền Espresso + 4 icon dụng cụ pha + thanh hương vị Đồng cổ).
* **Kiểm thử (Giai đoạn 3B):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `5.91s`; CSS `68.07 kB` / `12.15 kB` gzip; JS `520.65 kB` / `139.57 kB` gzip).
  * Kiểm thử hồi quy Giai đoạn 2.2 + 3B qua Vite SSR loader: **PASS** (`ALL_PHASE_2_2_AND_3B_REGRESSION_TESTS_PASSED` — xác minh đủ 4 sản phẩm `800×1000`, 4 vùng `960×600`, 4 taste guides, lọc danh mục/vùng/URL query, giỏ hàng + chặn hết hàng + lưu `localStorage`, Checkout validation + tính giá từ `productService` + `0` PII + xóa lịch sử giữ nguyên giỏ).
  * Kiểm tra tĩnh: `DistWebpCount=10`, `TSX_Hex=0`, `TS_Any=0`, `TSX_BadFont=0`, `UI_Jargon=0`, `TokensJSON_Valid=True`, đầy đủ keyframes và `prefers-reduced-motion` trong CSS biên dịch.
  * **Chưa kiểm thử tự động trên trình duyệt thật:** Chưa chạy Browser Agent / đo Lighthouse hay kiểm chứng trực tiếp responsive `375/768/1024/1440/1920px` trên Chrome do môi trường Chrome cục bộ chưa bật *Remote Debugging*. Dev server đã được khởi chạy tại `http://localhost:5173/` để chủ dự án kiểm tra trực tiếp.

### Giai đoạn 3C — Đồng bộ Trang Cửa hàng (`/products`) & Chi tiết sản phẩm (`/products/:slug`) *(Đã hoàn thành mã nguồn, build & kiểm thử hồi quy)*

* **Mốc sao lưu an toàn trước khi sửa:** Đã sao lưu bản gốc trước GĐ 3C của `Breadcrumb.tsx`, `ProductsPage.tsx` và `ProductDetailPage.tsx` vào thư mục tạm (`scratch/backup-pre-3c/`); chưa tự khởi tạo `.git` (đã đề xuất quy trình chờ chủ dự án xác nhận).
* **Breadcrumb hỗ trợ hai bề mặt ([Breadcrumb.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/Breadcrumb.tsx)):** Bổ sung `surface?: 'light' | 'dark'` (mặc định `'light'` giữ nguyên toàn bộ các trang 2.2 khác; `'dark'` dùng chữ Cát Khói và mục hiện tại sắc Đồng cổ trên banner Espresso Đậm).
* **Trang Cửa hàng ([ProductsPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ProductsPage.tsx)):**
  * Banner mở đầu nền Espresso Đậm `#18110E` có đường chỉ Đồng cổ, ánh tỏa nhẹ, `Lora` H1 và bộ đếm kết quả `aria-live="polite"` nổi bật; nối xuống thanh tìm kiếm/sắp xếp trên nền Be ấm và danh sách sản phẩm trên nền Kem cổ điển đồng bộ `<ProductCard />` với Trang chủ.
  * Cải tiến ngăn kéo bộ lọc trên mobile/tablet thành ngăn kéo trượt có nền mờ backdrop, thanh đầu Espresso, vùng tiêu chí cuộn độc lập, chân nút cố định, đóng bằng `Escape` hoặc click ngoài và trả focus về nút mở.
  * Thêm hiệu ứng chuyển đổi nhẹ `.tnx-panel-swap` khi thay đổi bộ lọc/sắp xếp (tôn trọng `prefers-reduced-motion`), giữ nguyên toàn bộ 6 bộ lọc tách biệt, đồng bộ URL query + Back/Forward + thông báo tham số sai, và đủ 4 trạng thái `Loading / Error / Empty / Out of Stock`.
* **Trang Chi tiết sản phẩm ([ProductDetailPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ProductDetailPage.tsx)):**
  * Dải Breadcrumb nền Espresso Đậm (đồng bộ cả trang 404 `ProductNotFound`), bố cục Luxury Editorial `5/7` với khung ảnh lớn `4:5` mảnh nhẹ, dịu lớp phủ hết hàng (`opacity-90`), chú thích ảnh minh họa kèm liên kết `/image-sources`, làm nổi bật vùng trồng, tên sản phẩm `Lora` và giá động theo biến thể.
  * Thiết kế lại bộ chọn khối lượng (`250g/500g/1kg`), độ xay và bộ tăng/giảm số lượng (Ripple Effect, chặn hết hàng và kiểm soát giới hạn tồn kho mẫu trừ phần đã có trong giỏ); giữ nguyên nút `Thêm vào giỏ hàng` Ripple nối `CartContext` và thông báo kết quả thực tế.
  * Đặt khối **Hồ sơ hương vị đặc trưng** trên thẻ Nâu Espresso `#231A15` dùng `<FlavorProfileBar surface="dark" />` thanh màu **Đồng cổ `#C4A477`** (`7.25:1` AAA); nâng cấp phần **Sản phẩm liên quan** trên nền Be ấm dùng chung `<ProductCard />`.
* **Kiểm thử (Giai đoạn 3C):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `9.93s`; CSS `69.35 kB` / `12.31 kB` gzip; JS `524.67 kB` / `140.57 kB` gzip).
  * Kiểm thử hồi quy (Vite SSR loader): **PASS** (`ALL_PHASE_3C_REGRESSION_TESTS_PASSED` — bộ lọc kết hợp, sắp xếp giá, parse/serialize URL query & `invalidParams`, biến thể/độ xay/hết hàng/404/sản phẩm liên quan, giới hạn tồn kho chéo độ xay trong giỏ, tính tổng đơn hàng mô phỏng & `0` PII trong `localStorage`).
  * Kiểm tra tĩnh & phạm vi: `TSX_Hex=0`, `TS_Any=0`, `UI_Jargon=0`; xác nhận Trang chủ (GĐ 3B) và các trang Giỏ hàng/Checkout/Tài khoản/Giới thiệu/Liên hệ/Chính sách không bị chỉnh sửa.
  * **Chưa xác minh được:** Chưa kiểm thử trực quan và responsive (`375/768/1024/1440/1920px`) tự động trên trình duyệt Chrome do Chrome cục bộ chưa bật *Remote Debugging*.

### Mốc Quản lý Mã nguồn — Git Checkpoint sau Giai đoạn 3C *(Đã hoàn thành & đồng bộ GitHub)*

* **Repository GitHub:** [https://github.com/huynhtamtri2006-gif/design-web](https://github.com/huynhtamtri2006-gif/design-web) (`origin` → `https://github.com/huynhtamtri2006-gif/design-web.git`).
* **Nhánh chính & Đồng bộ:** `main` theo dõi `origin/main` (không force push, không ghi đè lịch sử).
* **Commit mốc Giai đoạn 1–3C:** `625bab5` — `feat: complete storefront phase 1-3c dark cinematic luxury` (`332` tệp hợp lệ, gồm mã nguồn `frontend/`, `assets/`, `docs/`, bản mẫu GĐ 3A, `README.md` chuẩn portfolio và `.gitignore` hoàn thiện).
* **Kiểm tra bảo mật & sạch mã nguồn:** `ZERO_SECRET_TOKENS_FOUND`, đã loại trừ `node_modules/`, `frontend/dist/`, `.env*`, tệp cache/log và runtime cục bộ (`.impeccable/hook.cache.json`, `.impeccable/config.local.json`, `.impeccable/live/`, `.claude/`).

### Giai đoạn 3D — Đồng bộ Các trang Thương mại, Tài khoản, Hỗ trợ, Tối ưu Tách mã Route (`N16`) & Hotfix Duplicate Router *(Đã hoàn thành & merge vào `main` qua PR #1)*

* **Quy trình Git & Merge PR #1:** Triển khai toàn bộ Giai đoạn 3D trên nhánh `feat/phase-3d-commerce-pages-and-splitting` (`5d44955`), xử lý bổ sung **Hotfix Duplicate Router** (`037b8ed`), sau đó chủ dự án kiểm thử thủ công trên trình duyệt và merge thành công **Pull Request #1** vào `main` (`a465d2a`, `merge: complete Phase 3D and verify storefront functionality`), đồng bộ cục bộ bằng `git pull --ff-only`.
* **Thành phần dùng chung & Tách mã theo route (`N16`):**
  * Tạo [PageBanner.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/PageBanner.tsx): Banner mở đầu nền Espresso Đậm `#18110E` (`data-surface="dark"`, ánh tỏa Đồng cổ dịu, đường chỉ `36px`, `Breadcrumb surface="dark"`, `Lora` H1) dùng chung cho 11 trang phụ & thương mại.
  * Tạo [RouteLoadingFallback.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/RouteLoadingFallback.tsx) (khung chờ khớp bố cục Banner Espresso + Nền Kem, `min-h-[65vh]`, tôn trọng `prefers-reduced-motion`) và [RouteErrorBoundary.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/RouteErrorBoundary.tsx) (xử lý lỗi tải chunk bằng thông báo tiếng Việt + nút `Tải lại trang` / `Về Trang chủ`).
  * Cập nhật [SiteLayout.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/SiteLayout.tsx) bọc `<Outlet />` bên trong `<RouteErrorBoundary key={...}><Suspense fallback={<RouteLoadingFallback />}>` để **không bao giờ làm remount `SiteHeader`, `SiteFooter`, `ScrollProgressBar` hay `CartContext`** khi chuyển trang.
  * Cập nhật [App.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/App.tsx): giữ `HomePage` tải trực tiếp ở gói chính (tối ưu LCP Trang chủ) và chuyển toàn bộ **13 trang còn lại** sang `React.lazy`.
* **Hotfix Duplicate Router (`037b8ed`):**
  * Phát hiện qua Chrome DevTools Console lỗi runtime `You cannot render a <Router> inside another <Router>` do [main.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/main.tsx) đã có `<BrowserRouter>` gốc và [App.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/App.tsx) vô tình bọc thêm `<BrowserRouter>` thứ hai khi tách `React.lazy`.
  * Đã gỡ `<BrowserRouter>` trùng lặp trong `App.tsx`, giữ duy nhất `1` `<BrowserRouter>` gốc tại `main.tsx`, bảo toàn toàn bộ `13` lazy route, `CartProvider`, `ScrollManager` và `SiteLayout`.
* **Đồng bộ 11 trang theo phong cách Dark Cinematic Luxury × Vietnamese Nostalgia:**
  * **Thương mại & Tài khoản:** [CartPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/CartPage.tsx), [CheckoutPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/CheckoutPage.tsx), [OrderConfirmationPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/OrderConfirmationPage.tsx) (tích hợp **Success Checkmark Đồng cổ** trên Banner Espresso Đậm), [AccountPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/AccountPage.tsx) (phong cách cửa hàng biên tập, không dashboard SaaS), [AuthPreviewPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/AuthPreviewPage.tsx) (`/login`, `/register` giữ khóa xem trước, không fake auth).
  * **Thông tin & Hỗ trợ:** [AboutPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/AboutPage.tsx) (xen kẽ Espresso Đậm → Kem → Xanh Cửa Chớp `#1F4035` → Kem → Be Ấm kèm 4 ảnh cảnh quan địa phương thật), [ContactPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ContactPage.tsx), [ShippingPolicyPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ShippingPolicyPage.tsx), [ReturnsPolicyPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ReturnsPolicyPage.tsx), [ImageSourcesPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ImageSourcesPage.tsx) và [UpcomingPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/UpcomingPage.tsx) (`404`).
* **Đo dung lượng Bundle trước và sau tối ưu (`N16`):**
  * **Trước GĐ 3D (GĐ 3C):** 1 chunk JS duy nhất `index-*.js` = **`524.67 kB`** (`140.57 kB` gzip) *(vượt ngưỡng cảnh báo 500 kB của Vite)*.
  * **Sau GĐ 3D + Hotfix (`React.lazy`):** Chunk JS tải ban đầu `index-*.js` = **`364.71 kB`** (`110.86 kB` gzip) — **giảm `-159.96 kB` raw (`-30.49%`) và `-29.71 kB` gzip (`-21.14%`)**, hết hoàn toàn cảnh báo `> 500 kB`; 13 route phụ tách thành các chunk nhỏ `5.09 kB – 21.08 kB` tải theo nhu cầu; CSS `73.08 kB` (`12.70 kB` gzip).
* **Kiểm thử (Giai đoạn 3D & Hotfix):**
  * `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`0` lỗi, `6.64s`, hết cảnh báo chunk > 500 kB).
  * Kiểm thử Runtime SSR & hồi quy (`verify_phase_3d.mjs`): **PASS** (`ALL_PHASE_3D_REGRESSION_AND_STATIC_CHECKS_PASSED` — `routerFilesCount=1`, render thật `<MemoryRouter><App /></MemoryRouter>` ra `59,566` bytes HTML không lỗi Router, `tsxHexCount=0`, `tsAnyCount=0`, `uiJargonCount=0`, `10/10` WebP, `13` lazy routes, bộ lọc/URL query, giỏ hàng cộng dồn/tách độ xay/chặn hết hàng/khôi phục `localStorage` hỏng, COD checkout validation/tính tổng/`0` PII trong `localStorage`, tìm kiếm/xóa lịch sử đơn giữ nguyên giỏ hàng).
  * **Kiểm thử thủ công trên trình duyệt (chủ dự án thực hiện trước khi merge PR #1):** Đã xác nhận hết lỗi màn hình trắng/Duplicate Router, kiểm tra hoạt động các trang Storefront và duyệt merge PR #1 vào `main`. *(Kiểm thử tự động qua Chrome DevTools MCP, đo Lighthouse thực tế và rà soát toàn diện responsive/accessibility sẽ thuộc phạm vi Giai đoạn 3E).*

### Giai đoạn 3E.2 — Chuyển động 3D Nhẹ (A, B, C) & Gỡ bỏ WebGL để Ổn định Hiệu suất *(Hoàn thành trên nhánh `feat/phase-3e-2-advanced-3d-experience`)*

* **Quy trình Git an toàn:** Bảo toàn lịch sử đầy đủ (không `git reset --hard`), giữ nguyên nhánh thử nghiệm `experiment/phase-3e-3d-motion` (`faf97a3` lưu bản nghiên cứu Motion Lab `docs/concepts/phase-3e-1/`) và nhánh ổn định `main` (`62c57da`).
* **3 hiệu ứng CSS + React được giữ lại (nhẹ, ổn định, 0 dependency ngoài):**
  * **A — 3D Tilt Product Card:** Hook tái sử dụng [useTilt.ts](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/hooks/useTilt.ts) tích hợp vào [ProductCard.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/product/ProductCard.tsx) (Trang chủ, `/products` và Sản phẩm liên quan). Góc nghiêng tối đa `6°`, 3 lớp `preserve-3d` + ánh sáng Đồng cổ qua `rAF` (0 `setState` mỗi `pointermove`), tắt trên cảm ứng & `prefers-reduced-motion`, bảo toàn stretched link và ảnh `4:5`.
  * **B — Cinematic Multi-layer Parallax:** Nâng cấp [HeroSection.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/home/HeroSection.tsx) thành 3 lớp độc lập (ảnh `hero-phin.webp` phóng `1.07` chống hở mép, luồng sáng vàng ấm khí quyển, tiền cảnh chữ/CTA khóa `≤ 3.5px`), tự ngắt `rAF` khi khuất viewport (`IntersectionObserver`) hoặc ẩn tab (`visibilitychange`), không scroll hijacking, không ảnh hưởng LCP.
  * **C — Luxury 3D Button:** Nâng cấp [Button.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/Button.tsx), [motion.css](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/styles/motion.css) và đồng bộ token `--btn-depth: 2.5px` trên các biến thể Xanh Rừng, Kem Cổ Điển, Viền Đồng Cổ (+ Outline/Secondary) kết hợp `useRipple`.
* **Quyết định gỡ bỏ Hiệu ứng F (WebGL / Three.js) sau trải nghiệm thực tế:**
  * Sau khi thử nghiệm trên laptop thực tế, mô hình WebGL/Three.js (`13b09d7`) gây giật khung hình và mất `WebGL context`, không phù hợp mục tiêu ổn định trên thiết bị phổ thông.
  * Đã gỡ bỏ hoàn toàn mục *"Khám phá phin cà phê 360°"* khỏi [HomePage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/HomePage.tsx), xóa `Phin3DSection.tsx`, `Phin3DViewer.tsx`, `frontend/src/three/createVietnamesePhinModel.ts`, gỡ `three` và `@types/three` (8 gói) đồng bộ `package.json` & `package-lock.json`.
* **So sánh dung lượng Bundle thực tế trước và sau khi gỡ Three.js (`npm --prefix frontend run build` — `7.61s`, `0` lỗi, `0` cảnh báo):**
  * **Trước khi gỡ Three.js (có Hiệu ứng F):** Chunk JS đầu `index-kxeLpons.js` = `377.14 kB` (`114.07 kB` gzip) + Chunk 3D `Phin3DViewer-Dt5gO_8J.js` = **`608.46 kB` (`152.19 kB` gzip)** + CSS `81.89 kB` (`13.96 kB` gzip) *(có cảnh báo Vite > 500 kB)*.
  * **Sau khi gỡ Three.js (chỉ giữ A, B, C):** Chunk JS đầu `index-BrZBzz2Q.js` = **`367.76 kB` raw (`111.90 kB` gzip)** (`-9.38 kB` raw / `-2.17 kB` gzip), Chunk WebGL/3D = **`0 kB` (`-608.46 kB` raw / `-152.19 kB` gzip)**, CSS = **`79.61 kB` (`13.70 kB` gzip)**, **hết hoàn toàn cảnh báo chunk > 500 kB**.
  * **So với mốc GĐ 3D (`364.71 kB` / `110.86 kB` gzip):** Toàn bộ 3 hiệu ứng A, B, C chỉ cộng thêm **`+3.05 kB` raw (`+1.04 kB` gzip)**.
* **Kiểm thử tự động sau khi gỡ WebGL (`verify_phase_3d.mjs`):** **PASS** (`ALL_PHASE_3D_REGRESSION_AND_STATIC_CHECKS_PASSED` — `0` tham chiếu `three`/`Phin3D`/`WebGL` trong `frontend/src` và `frontend/dist/assets`, `routerFilesCount=1` duy nhất `main.tsx`, render SSR `<MemoryRouter><App /></MemoryRouter>` ra `58,584` bytes HTML không lỗi Router, `tsxHexCount=0`, `tsAnyCount=0`, `uiJargonCount=0`, hồi quy đầy đủ GĐ 2.2/3D đạt 100%).
* **Tài liệu đã cập nhật:** [README.md](file:///d:/DESIGN%20WEB%20COFFEE/README.md), [DESIGN_SYSTEM.md](file:///d:/DESIGN%20WEB%20COFFEE/DESIGN_SYSTEM.md), [docs/architecture-3d-motion.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/architecture-3d-motion.md), [docs/image-sources.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/image-sources.md), [docs/progress.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/progress.md).

### Giai đoạn 3E.3 — Final Frontend QA, Ổn định & Chuẩn bị Bàn giao Backend *(Hoàn thành trên nhánh `test/phase-3e-3-frontend-qa`)*

* **Đồng bộ Git:** Đã xác nhận PR #2 (GĐ 3E.2) đã merge vào `origin/main` (`6113f68`), đồng bộ `main` bằng `git pull --ff-only`, tạo nhánh `test/phase-3e-3-frontend-qa` và đưa sạch commit tinh chỉnh câu chuyện thương hiệu *"Hương thơm của những ngày xưa"* (`fa3105e` → `af51202`) lên nhánh QA.
* **Các lỗi thực tế đã phát hiện và khắc phục:**
  * **QA-1 (Responsive `320px`):** Thu gọn kích thước & khoảng cách [BrandLogo.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/ui/BrandLogo.tsx) và [SiteHeader.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/components/layout/SiteHeader.tsx) trên `< 390px` (Tài khoản truy cập ngay trong Mobile Menu) để loại bỏ tràn ngang `320px` nhưng vẫn giữ nút chạm `≥ 44×44px`.
  * **QA-2 (Accessibility Focus Trap):** Bổ sung tự động focus khi mở và vòng khóa `Tab`/`Shift+Tab` cho ngăn kéo bộ lọc mobile trong [ProductsPage.tsx](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/pages/ProductsPage.tsx).
  * **QA-3 (Vùng chạm mobile):** Nâng nút `X` xóa từ khóa tìm kiếm ở `ProductsPage.tsx` và `AccountPage.tsx` lên `44×44px` trên mobile/tablet.
  * **QA-4 (Chống tràn ngang):** Thêm `overflow-x: clip;` cho `body` trong [index.css](file:///d:/DESIGN%20WEB%20COFFEE/frontend/src/styles/index.css) (bảo toàn `position: sticky`).
  * **QA-5 (Đồng bộ tài liệu):** Cập nhật Mục `5.6` trong [DESIGN_SYSTEM.md](file:///d:/DESIGN%20WEB%20COFFEE/DESIGN_SYSTEM.md) khớp Header/Footer Espresso Đậm 4 cột thực tế.
* **Bộ kiểm thử hồi quy cố định (`npm --prefix frontend run test:qa`):** Tạo [qa-verify.mjs](file:///d:/DESIGN%20WEB%20COFFEE/frontend/scripts/qa-verify.mjs) (0 dependency cài thêm) kiểm tra tĩnh, kiến trúc 1 Root Router + 13 lazy routes, `10/10` ảnh WebP, **render SSR trực tiếp 17 URL** và toàn bộ logic Catalog/Cart/Checkout/Account (`0` PII trong `localStorage`).
* **Build & Bundle sau QA (`npm --prefix frontend run build` — `2.21s`, `0` lỗi, `0` cảnh báo):**
  * Chunk JS ban đầu `index-CIdzUCzC.js`: **`368.21 kB` raw (`112.07 kB` gzip)** (`+0.33 kB` raw / `+0.13 kB` gzip so với `367.88 kB`).
  * CSS `index-D1Lgrwz2.css`: **`80.59 kB` raw (`13.87 kB` gzip)**; **`0 kB` WebGL/Three.js**.
* **Tài liệu bàn giao & nghiệm thu:** Tạo mới [docs/frontend-qa-report.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/frontend-qa-report.md) (kèm checklist 7 mục kiểm tra thủ công trên Chrome) và [docs/frontend-handover.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/frontend-handover.md) (lược đồ PostgreSQL & điểm tích hợp FastAPI dự kiến cho GĐ 4–5).
* **Mốc Frontend Freeze chính thức (25/12/2026):** Chủ dự án đã nghiệm thu và merge **PR #3 (`6a28a4d`)** vào `main`, đồng bộ cục bộ qua `git pull --ff-only`, xác minh lại `npm --prefix frontend run build` (`2.29s`, `0` lỗi) và `npm --prefix frontend run test:qa` (`TNX_FRONTEND_QA_ALL_SUITES_PASSED`, `17/17` route) trực tiếp trên `main`. Kể từ mốc này, **giao diện và thiết kế Dark Cinematic Luxury được khóa ổn định** để tập trung sang Backend.

---

## 2B. Roadmap Mini Full-stack MVP (Giai đoạn 4A → 6)

> **Định hướng phạm vi:** Đây là **dự án học tập Full-stack Web, Khoa học dữ liệu và portfolio cá nhân**, chỉ dành cho bạn bè trải nghiệm, **không phải hệ thống kinh doanh thương mại thực tế**. Vì vậy, lộ trình Backend & Triển khai được tinh gọn tối đa, tập trung vào giá trị cốt lõi (PostgreSQL → FastAPI → REST API → Kết nối Frontend → Kiểm thử → Deploy V1.0), tránh over-engineering và tránh các tính năng vận hành thương mại chưa cần thiết ở bản V1.0.

| Giai đoạn | Tên giai đoạn | Trọng tâm triển khai |
| :--- | :--- | :--- |
| **Giai đoạn 4A** | **Phân tích và thiết kế PostgreSQL** | Đối chiếu kiểu dữ liệu Frontend hiện có (`coffee.ts`, `cart.ts`, `order.ts`), chốt 4 quyết định kiến trúc (0 PII, 1 `X-Guest-Token` SHA-256, `DELETE /api/v1/orders`, tiền tố `/api/v1`), thiết kế 2 sơ đồ ERD cho **8 bảng** (`categories`, `products`, `product_variants`, `grind_options`, `product_grind_options`, `product_origins`, `orders`, `order_items`), Data Dictionary, Idempotency & cấu trúc dữ liệu sạch cho tương lai. |
| **Giai đoạn 4B** | **Khởi tạo Python, FastAPI, PostgreSQL** | Thiết lập thư mục `backend/` với kiến trúc 3 lớp (`routers/ → services/ → models/`), kết nối PostgreSQL qua SQLAlchemy, quản lý lược đồ bằng Alembic, cấu hình `.env` / CORS an toàn và viết script seed dữ liệu cà phê chuẩn xác từ dữ liệu mẫu đã xác thực. |
| **Giai đoạn 4C** | **Xây dựng Product REST API** | Triển khai các endpoint đọc dữ liệu sản phẩm (danh mục, danh sách sản phẩm kèm lọc/tìm kiếm/sắp xếp, chi tiết theo `slug`, biến thể khối lượng `250g/500g/1kg`, độ xay, hồ sơ hương vị) với Pydantic schema chặt chẽ và phản hồi HTTP chuẩn. |
| **Giai đoạn 4D** | **Xây dựng Order API mô phỏng** | Triển khai endpoint tạo đơn hàng COD mô phỏng và tra cứu đơn: luôn tính tổng tiền từ giá thực trong PostgreSQL, lưu `snapshot` sản phẩm/biến thể vào `order_items`, kiểm tra và trừ tồn kho biến thể trong **Database Transaction** để chống bán âm kho. |
| **Giai đoạn 5A** | **Kết nối Frontend với Backend** | Kết nối lớp `frontend/src/services/` (`productService`, `orderService`) sang FastAPI thật, giữ nguyên 100% giao diện Dark Cinematic Luxury đã **Frontend Freeze** và giữ nguyên 4 trạng thái UI (`Loading`, `Error`, `Empty`, `Out of Stock`). |
| **Giai đoạn 5B** | **Kiểm thử toàn hệ thống** | Kiểm thử End-to-End từ trình duyệt → FastAPI → PostgreSQL (lọc/tìm sản phẩm, thêm giỏ, đặt đơn COD mô phỏng, kiểm tra trừ tồn kho trong DB, xem lại đơn), kiểm thử lỗi biên & hồi quy `npm run test:qa`. |
| **Giai đoạn 6** | **Deployment và Portfolio Release V1.0** | Rà soát bảo mật/biến môi trường, hoàn thiện tài liệu giới thiệu (`README.md`, hướng dẫn chạy), triển khai bản công khai cho bạn bè trải nghiệm và gắn thẻ phát hành **Portfolio Release V1.0**. |

### Future Roadmap (Tạm hoãn — Ngoài phạm vi MVP hiện tại)

Toàn bộ các hạng mục dưới đây được **tạm hoãn chính thức** và đưa vào định hướng mở rộng sau bản V1.0 (chưa xây dựng trong Mini Full-stack MVP):

* **Authentication JWT** (cấp phát/làm mới token, quản lý phiên đăng nhập).
* **Đăng nhập, đăng ký thật** (các trang `/login`, `/register` giữ ở chế độ giao diện xem trước cho đến khi kích hoạt pha mở rộng).
* **Bảng `users`** (chỉ thiết kế và bổ sung khi thực sự có nghiệp vụ tài khoản người dùng).
* **Admin Dashboard (`/admin`)** (giao diện quản trị sản phẩm, tồn kho, đơn hàng).
* **RBAC** (phân quyền vai trò quản trị viên / khách hàng).
* **Email, OTP** (xác thực tài khoản, thông báo đơn hàng tự động).
* **Thanh toán và vận chuyển thật** (cổng thanh toán trực tuyến, tính phí vận chuyển theo đơn vị giao nhận).

---

## 3. Backlog Đã Ghi nhận cho Các Giai đoạn Tiếp theo (`N8–N16`)

| ID | Nội dung tồn đọng / tinh chỉnh | Trạng thái / Giai đoạn dự kiến |
| :--- | :--- | :--- |
| **N9** | Tách rõ bộ lọc Dạng cà phê và Kiểu pha phù hợp (`recommendedBrews`) | **Đã xử lý ở Giai đoạn 2.2A** |
| **N10** | 404 thật cho `/products/:slug` không tồn tại & đồng bộ URL query trên `/products` | **Đã xử lý ở Giai đoạn 2.2A** *(đồng bộ query Trang chủ `/` nếu cần để ở GĐ 3)* |
| **N12** | Bọc `try/catch` quanh `decodeURIComponent(hash.slice(1))` trong `ScrollManager.tsx` | **Đã xử lý ở Giai đoạn 2.2A** |
| **N15** | Chỉ mục tìm kiếm `format`/`recommendedBrews` & liên kết vùng trồng sang `/products?origin=...` | **Đã xong ở 2.2A** *(còn scroll-spy Header & bổ sung gợi ý riêng cho Cold Brew ở GĐ 3)* |
| **N8** | Đồng bộ bộ ảnh sản phẩm chụp thật (ánh sáng nhất quán, có ảnh bột xay cho sản phẩm `"Rang xay sẵn"` hoặc bao bì mộc) thay cho 4 ảnh Wikimedia tạm thời | **Đã đồng bộ cắt khung & tông màu (GĐ 3B)** *(thay bằng ảnh studio sản phẩm thật trước vận hành thương mại)* |
| **N11** | Giảm mật độ 7–8 dòng trên thẻ sản phẩm và tối ưu chiều cao dải demo trên mobile `375px` | **Đã xử lý ở Giai đoạn 3B** |
| **N13** | Nâng `FlavorProfileBar` sang `role="meter"`, thêm `role="region" aria-label` cho `#header-search-panel`, tránh remount `<span>` bounce 2 lần ở `SiteHeader` | **Đã xử lý ở Giai đoạn 3B** |
| **N14** | Đồng bộ 6 motion token sang `assets/design-tokens.json`, thay `border-white/15` Footer bằng token nền tối, nâng viền `Button secondary` sang `--btn-outline-border`, bỏ `.tabular-nums` trùng lặp ở `index.css` | **Đã xử lý ở Giai đoạn 3B** |
| **N16** | Tách bundle JS theo route (`React.lazy` + `Suspense` + `RouteErrorBoundary`) đưa chunk chính từ `524.67 kB` xuống `364.71 kB` (`-30.49%`) | **Đã xử lý ở Giai đoạn 3D (PR #1)** |

---

## 4. Trạng thái Chuyển Giai đoạn

| Bước | Nội dung | Trạng thái |
| :--- | :--- | :--- |
| Giai đoạn 2.1 + Foundation Lock (`N1–N7`) | Nền tảng Frontend, Trang chủ, Motion & khóa nền kỹ thuật | **Hoàn thành (mã nguồn & build)** |
| Giai đoạn 2.2A (`/products`, `/products/:slug`) | Cửa hàng với bộ lọc tách biệt + URL query & Chi tiết sản phẩm | **Hoàn thành (mã nguồn, test logic & build)** |
| Giai đoạn 2.2B (`/cart`, `CartContext`, `localStorage`) | Hệ thống Giỏ hàng thực tế trên Frontend đồng bộ `productService` | **Hoàn thành (mã nguồn, test logic & build)** |
| Giai đoạn 2.2C (`/checkout`, `/order-confirmation/:orderCode`) | Đặt hàng mô phỏng COD, validation, `orderService` không lưu PII & Xác nhận đơn | **Hoàn thành (mã nguồn, test logic & build)** |
| Giai đoạn 2.2D (`/account`, `/login`, `/register`) | Tài khoản, lịch sử đơn demo đọc `tnx_demo_orders_v1` & giao diện auth chuẩn bị | **Hoàn thành (mã nguồn, test logic & build)** |
| Giai đoạn 2.2E (`/about`, `/contact`, `/policies/*`) | Thông tin thương hiệu, liên hệ xem trước & chính sách dự thảo | **Hoàn thành (mã nguồn, test hồi quy & build)** |
| Giai đoạn 3A (Phương án A chính thức) | Bản mẫu Desktop `1440px` & Mobile `375px` + Final Visual Refinement | **Hoàn thành** |
| Giai đoạn 3B (Trang chủ & Shared UI) | Triển khai Dark Cinematic Luxury lên Trang chủ, Header/Footer/Tokens & 8 ảnh WebP | **Hoàn thành** |
| Giai đoạn 3C (`/products`, `/products/:slug`) | Đồng bộ Dark Cinematic Luxury cho Cửa hàng & Chi tiết sản phẩm | **Hoàn thành** |
| Giai đoạn 3D (Commerce, Support, Splitting `N16` & Hotfix) | Đồng bộ 11 trang còn lại + tách route `React.lazy` (`-30.49%` JS đầu) + Hotfix Duplicate Router | **Hoàn thành & đã merge vào `main` (PR #1 — `a465d2a`)** |
| Giai đoạn 3E.1 (3D Motion Lab) | Phòng thử nghiệm Comp-first A–F trên nhánh `experiment/phase-3e-3d-motion` (`faf97a3`) | **Hoàn thành** |
| Giai đoạn 3E.2 (3D Motion A–C ổn định, đã gỡ WebGL F) | 3D Tilt, Multi-layer Parallax & Luxury 3D Button | **Hoàn thành & đã merge vào `main` (PR #2 — `6113f68`)** |
| Giai đoạn 3E.3 (Frontend QA & Handover) | QA tự động 17 route (`test:qa`), fix `320px` + Focus Trap, `frontend-qa-report.md` & `frontend-handover.md` | **Hoàn thành & đã merge vào `main` (PR #3 — `6a28a4d` · FRONTEND FREEZE)** |
| **Giai đoạn 4A (Database Architecture Design)** | Hoàn thiện & nghiệm thu `docs/backend/database-design.md` (8 bảng, 2 sơ đồ ERD Crow's Foot, Data Dictionary, `product_origins`, tinh gọn `order_items`, Idempotency kiểm tra lại sau khóa dòng, `X-Guest-Token` bắt buộc 0 PII) & `docs/backend/backend-roadmap.md` (`/api/v1`) | **Hoàn thành & đã merge vào `main` (PR #4 — `23525ea`)** |
| **Giai đoạn 4B.1 – 4B.3 (Môi trường & PostgreSQL)** | `4B.1` Đồng bộ `main` & kiểm tra môi trường Windows; `4B.2` Cài PostgreSQL `16.16` & pgAdmin 4; `4B.3` Tạo role `tnx_app`, DB `tiem_ngay_xua` & `tiem_ngay_xua_test` và xác minh kết nối SQL | **Hoàn thành** |
| **Giai đoạn 4B.4 (Khởi tạo `backend/` & `.venv`)** | Nhánh `feat/phase-4b-backend-foundation`: `backend/.venv` (`Python 3.12.10`), cấu trúc 3 lớp tối giản, `.gitignore`, `backend/.env.example`, `backend/README.md` | **Hoàn thành (commit cục bộ `dde6a42`)** |
| **Giai đoạn 4B.5 (Dependencies & Kết nối PostgreSQL)** | Cài 9 thư viện (`requirements.txt`, `pip check` PASS), tạo `app/core/config.py`, `app/db/{base,session}.py`; smoke test chỉ đọc **PASS** trên cả `tiem_ngay_xua` & `tiem_ngay_xua_test` bằng `tnx_app` | **Hoàn thành (commit cục bộ `0ae48a5`)** |
| **Giai đoạn 4B.6 (8 ORM Models & Alembic Migration)** | 8 SQLAlchemy 2.0 models, Alembic `0001_initial_8_tables.py` (chặn downgrade DB chính), `upgrade/downgrade/upgrade` + `7/7` pytest PASS trên `tiem_ngay_xua_test`, `upgrade head` + `alembic check` (`0` drift) trên `tiem_ngay_xua` | **Hoàn thành (commit cục bộ `7d6db62`)** |
| **Giai đoạn 4B.7 (Database Seeding & Data Integrity)** | `scripts/{seed_data,seed}.py` idempotent nạp đúng **37 bản ghi** (`4/5/4/10/9/5`, `orders=0`, `order_items=0`) trên cả `tiem_ngay_xua_test` & `tiem_ngay_xua`, đồng bộ sequence không lùi, `14/14` pytest PASS | **Hoàn thành (commit cục bộ `9f1867f`)** |
| **Giai đoạn 4B.8 (FastAPI App & Health Check)** | `app/main.py` (lifespan + CORS + `/docs` + `/redoc`), `app/schemas/common.py`, `app/routers/health.py` (`GET /api/v1/health` trả `200`/`503` không lộ bí mật), `tests/test_health.py`; `18/18` pytest PASS & nghiệm thu thủ công Swagger UI | **Hoàn thành & đã merge vào `main` (PR #5 — `1acbc91`)** |
| **Giai đoạn 4C.1 (Git Sync & API Contract Review)** | Đồng bộ `main` (`1acbc91`), tạo nhánh `feat/phase-4c-product-rest-api`, đối chiếu hợp đồng Frontend ↔ ORM ↔ API và chốt 5 phát hiện kỹ thuật | **Hoàn thành & đã nghiệm thu** |
| **Giai đoạn 4C.2 (Product REST API Implementation)** | `app/schemas/product.py`, `app/services/product_service.py`, `app/routers/products.py`, gắn router vào `app/main.py` (4 endpoint `/api/v1/categories`, `/api/v1/products`, `/api/v1/products/{slug}`, `/api/v1/products/{slug}/related`); chủ dự án đã nghiệm thu thủ công cả 5 nhóm chức năng trên Swagger UI | **Hoàn thành (commit cục bộ `b7b086a`)** |
| **Giai đoạn 4C.3 (Product API Testing & Verification)** | Tạo `tests/test_products_api.py` (`59` cases, gồm biên `limit` `1–6`), tổng **`77/77` pytest PASS** trên `tiem_ngay_xua_test`, đo SQL thực tế xác nhận loại bỏ N+1 trên tập `4` và `8` sản phẩm (`7` câu `SELECT` cố định nhờ `selectinload`), live Uvicorn smoke test (`8/8` đường dẫn `200 OK`), `tiem_ngay_xua` giữ nguyên `37` bản ghi & `0` đơn hàng, đồng bộ `backend/README.md` & `docs/progress.md` | **Hoàn thành & đã merge vào `main` (PR #6 — `4723073`)** |
| **Giai đoạn 4C.4.0 (Preparation & Impact Analysis)** | Đồng bộ `main` (`4723073`), tạo nhánh `feat/phase-4c4-catalog-ui-refinement`, chạy baseline Frontend Build + QA + `77/77` Backend pytest + kiểm tra chỉ đọc Health & PostgreSQL (`37` bản ghi, `0` đơn hàng), phân tích phạm vi ảnh hưởng & lập kế hoạch `4C.4.1–4C.4.5` | **Hoàn thành & đã nghiệm thu** |
| **Giai đoạn 4C.4.1 (Hero Slogan, Navigation & UI Cleanup)** | **Hủy yêu cầu đổi phông chữ** (giữ nguyên `Lora` + `Be Vietnam Pro`). Ẩn `Xem chi tiết` trên thẻ SP Trang chủ (bấm ảnh & tên mở chi tiết; giữ CTA trên `/products` & sản phẩm liên quan), `Câu chuyện` → `/about`, bỏ `Vùng trồng` & nhãn `Bản demo` trên Header và cân giữa đều 4 mục điều hướng desktop, xóa 4 nút `Xem cà phê vùng...` ở `OriginRegionsSection` (giữ `/about`), slogan 2 dòng in hoa so le `MỘT CHÚT XƯA,` / `MỘT CHÚT THƠM.`, gỡ 2 nút CTA trên Hero & cân lại nhịp dọc | **Hoàn thành & đã nghiệm thu (commit cục bộ `3b5ecbf`)** |
| **Giai đoạn 4C.4.2 (Catalog Expansion 4 → 8 & Data Sync)** | Bổ sung 4 dòng nguyên hạt mới (`105–108`, `+8` biến thể → `8` SP / `18` biến thể / `64` bản ghi danh mục trên cả `tiem_ngay_xua` & `tiem_ngay_xua_test`, `0` đơn hàng), 4 ảnh thật WebP `800×1000` (Wikimedia Commons), đồng bộ bộ lọc `originCodes` (gồm `dak-lak`) và nội dung 4 vùng trồng, giữ `0` thay đổi schema (`alembic check` sạch), Frontend Build + QA (`22/22` route SSR, `14/14` WebP), **`80/80` Backend pytest PASS**, live Uvicorn smoke test PASS; **đã nghiệm thu trực tiếp trên Website, Swagger UI và pgAdmin 4** | **Hoàn thành & đã nghiệm thu (commit cục bộ `bcf041d`)** |
| **Giai đoạn 4C.4.3 (Taste Recommendation Enhancement)** | Triển khai hàm thuần `calculateManhattanDistance` & `recommendCoffeeByTaste` trong `productService.ts`, nâng cấp `TasteGuideSection.tsx` (3 thanh 5 đoạn tương tác chuột/cảm ứng/bàn phím `role="slider"`, nút `Đặt lại khẩu vị`, tồn kho & trạng thái không khớp), 14 nhóm kiểm thử trong `qa-verify.mjs`; chủ dự án đã nghiệm thu trực tiếp trên trình duyệt | **Hoàn thành & đã nghiệm thu (commit cục bộ `1473681`)** |
| **Giai đoạn 4C.4.4 (Comprehensive Testing & Verification)** | Nghiệm thu hồi quy toàn diện Frontend Build + QA (`22/22` SSR, `500/500` tổ hợp `5×5×5×4` Manhattan — ghi nhận `103` ưu tiên trước `108` khi đồng điểm & cùng tồn kho, giữ nguyên `Lora` + `Be Vietnam Pro`), `80/80` Backend pytest, đối chiếu 4 lớp 1:1 (`0` sai lệch trên `8` SP / `18` biến thể / `29` trường), đo N+1 (`N=8 vs 12`: `1/7/6/12` SELECT), toàn vẹn 2 DB (`64` bản ghi, `213` tồn kho mẫu, `0` đơn, Alembic `0001 head` `0` drift), `22/22` HTTP Smoke Test (`200/404/422`) & rà soát bảo mật/Git (`0` bí mật, `0` migration/dependency mới) | **Hoàn thành & đã nghiệm thu** |
| **Giai đoạn 4C.4.5 (Final Checkpoint & Pull Request)** | Commit `4C.4.4`, push nhánh `feat/phase-4c4-catalog-ui-refinement` và merge PR #7 vào `main` (`4268411`) | **Hoàn thành & đã merge vào `main` (PR #7 — `4268411`)** |
| **Giai đoạn 4D.0 (Order API Preparation & Business Logic Review)** | Đồng bộ `main` (`4268411`), tạo nhánh `feat/phase-4d-order-rest-api`, kiểm tra baseline (`80/80` pytest, Frontend Build/QA, 2 DB `64` bản ghi / `213` tồn kho / `0` đơn), chốt 4 quyết định nghiệp vụ và lộ trình `4D.1–4D.4` | **Hoàn thành & đã nghiệm thu** |
| **Giai đoạn 4D.1 (Security, Rate Limit & Pydantic Order Schemas)** | Tạo `app/core/security.py`, `app/core/rate_limit.py`, `app/schemas/order.py` và 3 bộ test mới (`36 + 10 + 57 = 103` cases); tổng **`183/183` pytest PASS** | **Hoàn thành & đã nghiệm thu (commit `a2bb997`)** |
| **Giai đoạn 4D.2 (Order Service, Atomic Transaction & REST Router)** | Tạo `app/services/order_service.py`, `app/routers/orders.py`, cập nhật `app/main.py` & `tests/test_orders_api.py` (`16` tests); tổng **`199/199` pytest PASS** | **Hoàn thành & đã nghiệm thu (commit `88bddee`)** |
| **Giai đoạn 4D.3 (Order API Concurrency, Atomicity & Security Testing)** | `tests/test_order_concurrency.py` (`15` tests), ASGI chunked `413` không `Content-Length`, củng cố `order_service.py` (Session clean `in_transaction() is False`), OpenAPI `503` & mục `Known Limitations` trong `backend/README.md`; tổng **`215/215` pytest PASS** | **Hoàn thành & đã nghiệm thu (commit `5368bd5`)** |
| **Giai đoạn 4D.4 (Order API Final Verification & Pull Request)** | Final Code Review, `pip check`, Alembic `0001` parity, `11/11` Live HTTP Smoke Test, nghiệm thu thủ công `10/10` Swagger/pgAdmin 4, `215/215` pytest & merge PR #8 vào `main` (`9c34d04`) | **Hoàn thành & đã merge vào `main` (PR #8 — `9c34d04`)** |
| **Giai đoạn 5A.0 (Frontend & Backend Integration Audit & Planning)** | Đồng bộ `main` (`9c34d04`), tạo nhánh `feat/phase-5a-frontend-backend-integration`, kiểm toán toàn bộ tệp Frontend, đối chiếu 9 API Contract, chạy baseline & chốt lộ trình `5A.1–5A.4` | **Hoàn thành & đã phê duyệt (commit `5ce35f6`)** |
| **Giai đoạn 5A.1 (API Client, Guest Token CSPRNG & Type Synchronization)** | Tạo `frontend/.env.example`, `vite-env.d.ts`, `apiClient.ts`, `guestSessionService.ts`, `editorialContent.ts`, đồng bộ DTO chặt `types/coffee.ts` & `types/order.ts` và `7/7` nhóm kiểm thử mới trong `qa-verify.mjs`; Frontend Build + `22/22` SSR + `500/500` Manhattan + `215/215` pytest PASS, 2 DB nguyên vẹn (`64/213/0/0`) | **Hoàn thành & đã nghiệm thu (Checkpoint tạm dừng 28/12/2026)** |
| **Tiếp theo: Giai đoạn 5A.2 (Product API, Taste Guide & Live Cart Hydration)** | Nối Product REST API cho `HomePage`, `ProductsPage`, `ProductDetailPage`, `TasteGuideSection` và hydrate giỏ hàng `CartContext`/`cartService` theo giá & tồn kho thật từ Backend (kèm thông báo đổi giá/tồn kho), sau đó `5A.3` (Order API + `Idempotency-Key` qua reload + replay mất phản hồi) và `5A.4` (Live Integration Smoke Test & PR) | **Mốc tiếp tục ở phiên làm việc tiếp theo** |
