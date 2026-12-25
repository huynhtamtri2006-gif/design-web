# Tài liệu Bàn giao Frontend & Kế hoạch Kết nối Backend — TIỆM NGÀY XƯA

> **Phiên bản:** Frontend Freeze Candidate (Giai đoạn 3E.3 — 25/12/2026)  
> **Phạm vi:** Chuẩn bị kiến trúc bàn giao từ Frontend Mock Data (Giai đoạn 1–3) sang Backend **Python FastAPI + PostgreSQL** (Giai đoạn 4–5). Tài liệu này **chưa triển khai Backend** và chưa thay mock service sang API thật.

---

## 1. Công nghệ Frontend đang sử dụng

| Lớp | Công nghệ & Phiên bản | Vai trò |
| :--- | :--- | :--- |
| **UI & Type Safety** | React `19.1.0` + TypeScript `5.8.3` | Giao diện thành phần, strict typing (`0` `any`) |
| **Bundler** | Vite `6.3.5` | HMR phát triển & đóng gói production có code splitting |
| **Styling** | Tailwind CSS `4.1.8` (`@tailwindcss/vite`, `@theme inline`) | Token 3 tầng (`primitive → semantic → component`), `0` hex hardcode trong `.tsx` |
| **Routing** | React Router DOM `7.6.0` | 1 Root `<BrowserRouter>` duy nhất tại `main.tsx`, `13` route `React.lazy`, đồng bộ URL query |
| **Icons** | `lucide-react` `0.511.0` + SVG inline `1.5px` | Bộ biểu tượng nhất quán (không dùng emoji) |
| **Motion** | CSS `motion.css` + `useRipple` + `useTilt` + `rAF` | Hover Glow, Click Bounce, Ripple, 3D Tilt (`≤ 6°`), Multi-layer Hero Parallax, Luxury 3D Button (`2.5px`); **0 thư viện animation / WebGL** |
| **QA Tự động** | `frontend/scripts/qa-verify.mjs` (`npm run test:qa`) | Kiểm tra tĩnh, Router, SSR 17 route và toàn bộ logic nghiệp vụ |

---

## 2. Kiến trúc & Cấu trúc Thư mục `frontend/`

```text
frontend/
├── index.html                  # Khai báo Lora & Be Vietnam Pro + preload hero-phin.webp
├── package.json                # 4 dependency runtime tối giản + script build/test:qa
├── public/
│   ├── brand/favicon.svg
│   └── images/                 # 10 ảnh WebP tối ưu (4 hạt thật, 4 vùng trồng, 2 biên tập)
├── scripts/
│   └── qa-verify.mjs           # Bộ kiểm thử hồi quy tự động không cài thêm gói ngoài
└── src/
    ├── main.tsx                # Điểm gắn duy nhất <BrowserRouter><App /></BrowserRouter>
    ├── App.tsx                 # HomePage eager + 13 route phụ React.lazy
    ├── components/
    │   ├── home/               # HeroSection, FeaturedProductsSection, BrandStorySection, OriginRegionsSection, TasteGuideSection
    │   ├── layout/             # SiteLayout, SiteHeader, SiteFooter, ScrollManager, RouteLoadingFallback, RouteErrorBoundary
    │   ├── product/            # ProductCard (+ ProductCardSkeleton)
    │   └── ui/                 # BrandLogo, Breadcrumb, BrewMethodIcon, Button, CoffeeImage, FlavorProfileBar, PageBanner, ScrollProgressBar, ScrollReveal
    ├── context/
    │   └── CartContext.tsx     # State giỏ hàng dùng chung & đồng bộ storage giữa các tab
    ├── data/
    │   └── mockProducts.ts     # 4 sản phẩm (12 biến thể), 4 vùng trồng, 4 hồ sơ gu pha mẫu
    ├── hooks/
    │   ├── useRipple.ts        # Ripple theo tọa độ chuột/chạm/bàn phím
    │   └── useTilt.ts          # 3D Tilt Product Card (rAF, 0 setState/pointermove)
    ├── pages/                  # 14 trang storefront (HomePage + 13 trang lazy)
    ├── services/
    │   ├── productService.ts   # Lớp truy vấn danh mục, biến thể, vùng trồng, gu pha
    │   ├── cartService.ts      # Nghiệp vụ giỏ hàng, kiểm soát tồn kho chéo độ xay, sanitize localStorage
    │   └── orderService.ts     # Validation Checkout, tạo đơn COD mô phỏng (0 PII), lịch sử đơn
    ├── styles/
    │   ├── design-tokens.css   # Design Tokens v2.0 (3 tầng)
    │   ├── index.css           # Tailwind v4 @theme inline + base + overflow-x: clip
    │   └── motion.css          # Toàn bộ chuyển động & @media (prefers-reduced-motion)
    ├── types/                  # coffee.ts, cart.ts, order.ts (khớp lược đồ Backend dự kiến)
    └── utils/                  # catalogQuery.ts, scroll.ts
```

---

## 3. Danh sách Route & Chiến lược Nạp mã

| Route | Component | Chế độ nạp | Mục đích |
| :--- | :--- | :--- | :--- |
| `/` | `HomePage` | **Eager** (gói chính) | Trang chủ (Hero, Sản phẩm, Câu chuyện, Vùng trồng, Chọn gu) |
| `/products` | `ProductsPage` | `React.lazy` | Cửa hàng với 6 bộ lọc tách biệt, tìm kiếm, sắp xếp & URL query |
| `/products/:slug` | `ProductDetailPage` | `React.lazy` | Chi tiết cà phê, chọn gói `250g/500g/1kg`, độ xay, số lượng & 404 |
| `/cart` | `CartPage` | `React.lazy` | Giỏ hàng, cập nhật số lượng, xóa dòng/xóa giỏ, tổng tiền |
| `/checkout` | `CheckoutPage` | `React.lazy` | Đặt hàng mô phỏng COD, validation + focus lỗi, chặn gửi lặp |
| `/order-confirmation/:orderCode` | `OrderConfirmationPage` | `React.lazy` | Xác nhận đơn hàng mô phỏng, hỗ trợ reload & 404 mã đơn |
| `/account` | `AccountPage` | `React.lazy` | Tài khoản khách trải nghiệm & lịch sử đơn demo (`tnx_demo_orders_v1`) |
| `/login` | `AuthPreviewPage` (`login`) | `React.lazy` | Giao diện Đăng nhập xem trước (khóa gửi chờ GĐ 4–5) |
| `/register` | `AuthPreviewPage` (`register`) | `React.lazy` | Giao diện Đăng ký xem trước (khóa gửi chờ GĐ 4–5) |
| `/about` | `AboutPage` | `React.lazy` | Câu chuyện thương hiệu *"Hương thơm của những ngày xưa"* |
| `/contact` | `ContactPage` | `React.lazy` | Thông tin liên hệ trung thực & biểu mẫu xem trước khóa gửi |
| `/policies/shipping` | `ShippingPolicyPage` | `React.lazy` | Chính sách giao hàng (bản dự thảo mô phỏng) |
| `/policies/returns` | `ReturnsPolicyPage` | `React.lazy` | Chính sách đổi trả (bản dự thảo mô phỏng) |
| `/image-sources` | `ImageSourcesPage` | `React.lazy` | Ghi công tác giả, nguồn gốc & giấy phép CC BY / CC BY-SA |
| `*` | `UpcomingPage` (`isNotFound`) | `React.lazy` | Trang 404 thân thiện dẫn về Cửa hàng / Trang chủ |

---

## 4. Thành phần Dùng chung Cốt lõi

* **`SiteLayout`:** Bọc `ScrollProgressBar`, liên kết `Skip-to-content`, `SiteHeader`, `<main id="main-content">` chứa `<RouteErrorBoundary key={pathname}><Suspense fallback={<RouteLoadingFallback />}><Outlet /></Suspense></RouteErrorBoundary>` và `SiteFooter`. Bảo đảm Header/Footer/CartContext **không bao giờ bị remount** khi chuyển route.
* **`PageBanner` & `Breadcrumb` (`surface="dark"`):** Tạo nhịp mở đầu nền Espresso Đậm (`#18110E`) đồng nhất trên tất cả trang phụ và thương mại.
* **`Button` & `ButtonLink`:** Tập trung 6 biến thể (`primary`, `ivory`, `outline-dark`, `outline`, `secondary`, `ghost`), chiều sâu `2.5px` + `useRipple`.
* **`ProductCard`:** Tái sử dụng chung ở Trang chủ, `/products` và Sản phẩm liên quan, tích hợp `useTilt` (`max 6°`), ảnh `4:5` qua `CoffeeImage` (có fallback lỗi ảnh) và stretched `<Link>`.
* **`FlavorProfileBar`:** Dùng `role="meter"` (`aria-valuemin/max/now/valuetext`), hỗ trợ `surface="light" | "dark"`.

---

## 5. Luồng Nghiệp vụ, Quản lý State & `localStorage`

1. **Tìm kiếm & Danh mục:**
   * Header search lọc trực tiếp trên `/` hoặc điều hướng sang `/products?q=...` khi ở trang con.
   * `/products` đồng bộ hai chiều với URL query (`q`, `format`, `brew`, `origin`, `bean`, `roast`, `stock`, `sort`) qua `catalogQuery.ts`; hỗ trợ Back/Forward và tự bỏ qua tham số dị dạng kèm thông báo.
2. **Giỏ hàng (`CartContext` + `cartService.ts`):**
   * Khóa lưu trữ: **`tnx_cart_v1`** — chỉ lưu mảng tối giản `{ productId, variantId, grindId, quantity }`.
   * **Không lưu giá trong `localStorage`:** Mọi đơn giá, thành tiền và tồn kho luôn được hydrate trực tiếp từ `productService.ts`.
   * Cộng dồn cùng `variantId + grindId`, tách dòng khi khác `grindId`, nhưng **kiểm soát tổng tồn kho cộng dồn theo `variantId` giữa các độ xay**. Tự phục hồi an toàn khi JSON hỏng.
3. **Đặt hàng mô phỏng & Lịch sử đơn (`orderService.ts`):**
   * Khóa lưu trữ: **`tnx_demo_orders_v1`** — chỉ lưu `orderCode`, `createdAt`, `status`, `paymentMethod` (`cod_simulated`), danh sách snapshot sản phẩm và `subtotalAmount`.
   * **Tuyệt đối không lưu PII** (`fullName`, `phone`, `email`, `address`, `note`) vào `localStorage`.
   * `CheckoutPage` có validation từng trường + tự động `focus` vào trường lỗi đầu tiên + khóa đồng bộ `isSubmittingRef` chống gửi đơn lặp + chỉ gọi `clearCart()` **sau khi** tạo bản ghi đơn hàng thành công.

---

## 6. Lược đồ Dữ liệu Chuẩn bị cho PostgreSQL (Giai đoạn 4)

Toàn bộ TypeScript interfaces trong `frontend/src/types/` đã tách sẵn để ánh xạ 1:1 sang SQLAlchemy ORM:

| Bảng PostgreSQL dự kiến | Các cột chính cần lưu | Ghi chú kỹ thuật & Data Science |
| :--- | :--- | :--- |
| **`products`** | `id`, `slug` (UNIQUE), `name`, `category_slug`, `format`, `origin`, `origin_region_id`, `bean_type`, `process_method`, `roast_level`, `acidity_score` (1–5), `bitterness_score` (1–5), `body_score` (1–5), `flavor_notes` (JSONB/ARRAY), `recommended_brews` (JSONB/ARRAY), `short_description`, `description`, `image_url`, `is_active`, `created_at` | Giữ sạch thuộc tính cảm quan để phục vụ phân tích & gợi ý gu hậu MVP |
| **`product_variants`** | `id`, `product_id` (FK), `sku` (UNIQUE), `weight_grams` (`250/500/1000`), `price_vnd` (INTEGER), `stock_quantity` (INTEGER `>= 0`) | Tách giá & tồn kho theo từng trọng lượng |
| **`users`** | `id`, `full_name`, `email` (UNIQUE), `password_hash` (bcrypt/argon2), `role` (`customer`/`admin`), `created_at` | Không bao giờ lưu hay log mật khẩu gốc |
| **`orders`** | `id`, `order_code` (UNIQUE), `user_id` (FK nullable), `recipient_name`, `phone`, `email`, `province`, `shipping_address`, `note`, `payment_method`, `status`, `subtotal_vnd`, `shipping_fee_vnd`, `total_vnd`, `created_at` | Server tự tính lại toàn bộ tiền từ `product_variants.price_vnd` |
| **`order_items`** | `id`, `order_id` (FK), `product_id`, `variant_id`, `sku_snapshot`, `product_name_snapshot`, `weight_grams_snapshot`, `grind_id`, `grind_label_snapshot`, `unit_price_snapshot`, `quantity`, `line_total_vnd` | Lưu snapshot bất biến để đổi giá sau này không sai lịch sử đơn |
| **`contact_messages`** | `id`, `full_name`, `email`, `subject`, `message`, `status`, `created_at` | Kích hoạt biểu mẫu `/contact` ở GĐ 4–5 |

---

## 7. Điểm Tích hợp API FastAPI Dự kiến (Giai đoạn 5)

Nhờ lớp trừu tượng mỏng trong `frontend/src/services/`, khi chuyển sang API thật chỉ cần thay phần xử lý bên trong 3 service (và thêm `authService.ts`, `apiClient.ts`) mà **không phải viết lại cấu trúc UI**:

| Nhóm | Endpoint dự kiến | Thay thế / Kích hoạt tại Frontend |
| :--- | :--- | :--- |
| **Catalog** | `GET /api/products` (query filter/sort), `GET /api/products/:slug`, `GET /api/origins`, `GET /api/taste-guides` | `productService.ts` (chuyển sang async + giữ nguyên `Loading`/`Error`/`Empty` đã có sẵn) |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Mở khóa `AuthPreviewPage.tsx` (`/login`, `/register`) và đồng bộ `AccountPage.tsx` |
| **Orders** | `POST /api/orders` (Database Transaction trừ tồn kho), `GET /api/orders`, `GET /api/orders/:orderCode` | `orderService.ts` thay lưu `tnx_demo_orders_v1` bằng API thật |
| **Contact** | `POST /api/contact` | Mở khóa biểu mẫu `ContactPage.tsx` |
| **Admin (GĐ 6)** | `GET/POST/PATCH/DELETE /api/admin/products*`, `GET/PATCH /api/admin/orders*` | Bắt buộc kiểm tra JWT + quyền `admin` ở Backend |

---

## 8. Hạn chế còn tồn đọng trước Giai đoạn 4

* Dữ liệu sản phẩm (`4` dòng, `12` biến thể), tồn kho và giá bán là **dữ liệu mẫu tĩnh** trong `mockProducts.ts`.
* Chưa có xác thực thật (`/login`, `/register` khóa gửi), chưa có gửi biểu mẫu liên hệ thật (`/contact` khóa gửi), chưa tính phí vận chuyển thật (chính sách giao hàng & đổi trả đang ở bản dự thảo).
* Giỏ hàng và lịch sử đơn hàng chỉ tồn tại cục bộ trên trình duyệt hiện tại (`localStorage`).
* Ảnh Hero (`hero-phin.webp`) và ảnh Câu chuyện (`story-roast.webp`) là ảnh biên tập demo tạo bằng AI; ảnh 4 sản phẩm & 4 vùng trồng là ảnh minh họa thật có giấy phép từ Wikimedia Commons — cần thay bằng ảnh chụp sản phẩm/xưởng rang thật nếu chuyển sang kinh doanh thực tế.
