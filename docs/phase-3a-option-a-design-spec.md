# Đặc tả Thiết kế Chính thức — Phương án A: Dark Cinematic Luxury (Giai đoạn 3A · Final Visual Refinement)

> **Thương hiệu:** TIỆM NGÀY XƯA (*Tiem Ngay Xua Coffee*) · **Slogan:** *"Một chút xưa, một chút thơm."*  
> **Phong cách chính thức:** **Luxury Coffee Editorial × Vietnamese Nostalgia × Modern Interactive Experience** — **Phương án A (Dark Cinematic Luxury)**  
> **Trạng thái:** Đã hoàn thiện lượt **Final Visual Refinement** (Comp-first) — **Chưa chỉnh sửa bất kỳ mã nguồn nào trong `frontend/`**, chờ chủ dự án duyệt bản mẫu Desktop & Mobile để triển khai từ **Giai đoạn 3B**.

---

## 1. Bản mẫu Trực quan Tương tác để Duyệt

Mở trực tiếp trên trình duyệt (không cần chạy server, sử dụng `hero-phin.webp` / `story-roast.webp` cùng 8 ảnh WebP đã cắt và tối ưu tại `docs/concepts/phase-3a/assets/`):

* **Trang mở đầu Phương án A:** [docs/concepts/phase-3a/index.html](file:///d:/DESIGN%20WEB%20COFFEE/docs/concepts/phase-3a/index.html)
* **Bản mẫu hoàn chỉnh (Desktop `1440px` & Mobile `375px`):** [docs/concepts/phase-3a/option-a-dark-cinematic.html](file:///d:/DESIGN%20WEB%20COFFEE/docs/concepts/phase-3a/option-a-dark-cinematic.html)
* **Script tương tác bản mẫu:** [docs/concepts/phase-3a/comp-shared.js](file:///d:/DESIGN%20WEB%20COFFEE/docs/concepts/phase-3a/comp-shared.js)
* **Tài liệu nghiên cứu A/B ban đầu (lưu trữ):** [docs/phase-3a-luxury-editorial-concept.md](file:///d:/DESIGN%20WEB%20COFFEE/docs/phase-3a-luxury-editorial-concept.md)

Trên thanh điều khiển bản mẫu (`Studio Review Bar`), bạn có thể chuyển trực tiếp giữa:
1. **Desktop (`1440px`)** ↔ **Mobile (`375px`)**
2. **5 màn hình:** `Trang chủ` · `Cửa hàng (/products)` · `Chi tiết SP` · `Giỏ, Đặt hàng & Tài khoản` · `Moodboard & Motion Lab`
3. **Chế độ `Giả lập Reduced Motion`** để kiểm tra toàn bộ trạng thái tĩnh/màu khi tắt chuyển động.

---

## 2. Hệ thống Màu sắc & Quy tắc Tương phản WCAG 2.1

Bảng màu kế thừa 100% nền tảng thương hiệu TIỆM NGÀY XƯA, mở rộng thêm sắc tối sâu `#18110E` cho lớp nền điện ảnh và chuẩn hóa **Đỏ gạch `#973F32`** + **Đồng cổ `#C4A477`**:

| Vai trò | Tên màu | Mã Hex | Token dự kiến (GĐ 3B) | Quy tắc sử dụng & Tương phản WCAG 2.1 đã kiểm chứng |
| :--- | :--- | :--- | :--- | :--- |
| **Nền tối sâu** | Nâu Espresso Đậm | `#18110E` | `--tnx-espresso-deep` | Header, Hero, Sub-banner trang con, Footer. Chữ `#FAF7F2` đạt **`17.64:1`** (AAA). |
| **Nền tối ấm** | Nâu Espresso | `#231A15` | `--tnx-espresso` | Chương Chọn gu cà phê, chữ chính trên nền sáng (`#FAF7F2`: **`15.98:1`** AAA). |
| **Nền tối thương hiệu** | Xanh Rừng (Cửa Chớp) | `#1F4035` | `--tnx-forest` | Chương Câu chuyện thương hiệu, CTA chính trên nền sáng (`#FAF7F2`: **`10.66:1`** AAA). |
| **Nền sáng chính** | Kem Cổ Điển | `#FAF7F2` | `--tnx-cream` | Chương Sản phẩm nổi bật, thân trang Cửa hàng, Chi tiết SP, Giỏ hàng, Checkout, Tài khoản, Chính sách. |
| **Nền sáng phụ** | Be Ấm | `#EFEAE0` | `--tnx-warm-be` | Chương Bản đồ Vùng trồng, nền dự phòng khung ảnh sản phẩm, khung tóm tắt đơn hàng. |
| **Nhấn cảm xúc (≤ 2%)** | Đỏ Gạch | `#973F32` | `--tnx-brick` | Nhãn điểm nhấn, trạng thái hết hàng/cảnh báo nhẹ. Trên `#FAF7F2`: **`6.39:1`** (AA); trên `#EFEAE0`: **`5.70:1`** (AA); chữ `#FAF7F2` trên `#973F32`: **`6.39:1`** (AA). |
| **Nhấn kim loại ấm** | Đồng Cổ | `#C4A477` | `--tnx-brass` | **CHỈ dùng cho chữ, thanh hương vị và Hover Glow trên nền tối:** trên `#18110E` đạt **`7.93:1`** (AAA), trên `#231A15` đạt **`7.25:1`** (AAA), trên `#1F4035` đạt **`4.84:1`** (AA). **KHÔNG dùng cho chữ trên nền sáng** (`2.20:1` trên `#FAF7F2` — FAIL); trên nền sáng chỉ dùng làm đường kẻ trang trí `1px`. |
| **Nhấn nâu đồng (nền sáng)** | Đồng Hun | `#7A5628` | `--tnx-brass-text-light` | Giữ lại từ Bước 1 cho chữ nhấn/mục phụ trên nền sáng (`#FAF7F2`: **`6.16:1`** AA; `#EFEAE0`: **`5.49:1`** AA). |
| **Chữ phụ nền tối** | Cát Khói | `#CFC6BB` | `--tnx-ink-muted-dark` | Mô tả/metadata trên nền `#18110E` và `#231A15` (vượt chuẩn AA `> 9:1`). |
| **Chữ phụ nền sáng** | Nâu Khói | `#5B4B42` | `--tnx-ink-muted-light` | Mô tả/metadata trên `#FAF7F2` và `#EFEAE0` (`> 6.5:1` AA). |

---

## 3. Cấu trúc & Thông số Đo đạc Trang chủ (Desktop `1440px` vs Mobile `375px`)

Trang chủ theo nhịp điệu **6 chương xen kẽ Tối → Sáng → Tối → Sáng → Tối → Tối sâu** (`#18110E → #FAF7F2 → #1F4035 → #EFEAE0 → #231A15 → #18110E`), container chính `width: 100%; max-width: 1280px` (`padding-inline: 24px` desktop, `16px` mobile):

### 3.1. Header & Thanh tiến độ cuộn (`SiteHeader`)
* **Scroll Progress Indicator:** Thanh mảnh `2px` màu Đồng cổ (`#C4A477 → #E6CFA7`) gắn sát mép trên viewport, cập nhật qua `requestAnimationFrame` bằng `transform: scaleX(...)`.
* **Trạng thái cuộn (Header Morph):**
  * Ở đầu trang: nền `rgba(24, 17, 14, 0.80)` + `backdrop-filter: blur(12px)`, chiều cao `76px` (desktop) / `64px` (mobile), viền mảnh dịu `rgba(196, 164, 119, 0.14)`.
  * Khi cuộn `> 28px`: nền đậm lên `rgba(24, 17, 14, 0.95)`, viền dưới `rgba(196, 164, 119, 0.26)` và bóng đổ rất nhẹ (`0 2px 12px rgba(0, 0, 0, 0.14)` — đã tiết chế để không nặng nề).
* **Thông báo demo thu gọn (`N11`):** Nhãn ngắn gọn `Bản demo` trên thanh điều hướng desktop (kèm tooltip giải thích trung thực) và dòng chú thích gọn trong menu di động.
* **Điều hướng & Tương tác:** Giữ đủ 5 mục (`Sản phẩm`, `Câu chuyện`, `Vùng trồng`, `Chọn gu`, `Liên hệ`) với `<Link>`, `aria-current`, **Hover Glow** màu Đồng cổ và **Click Bounce**. Khu vực tiện ích bên phải bảo toàn đủ **Tìm kiếm** (mở ngăn kéo đóng bằng `Escape`), **Tài khoản** (liên kết `/account`, đồng thời có trong menu mobile), **Giỏ hàng (n)** (kèm `.tnx-cart-badge-pop`) và nút **Menu** (`44×44px`) trên mobile/tablet.

### 3.2. Chương 1 — Cinematic Espresso Hero (`#18110E`)
* **Desktop (`1440px`):**
  * Chiều cao `min-height: 620px` (toàn chiều ngang), khối `.container` (`width: 100%; max-width: 1280px`) bảo đảm khối chữ căn sát mép trái thẳng hàng với logo Header và toàn bộ các chương bên dưới.
  * Ảnh `hero-phin.webp` đặt lệch phải (`width: 66%`), giảm độ tối lớp phủ phía ảnh (`brightness(0.96)`, gradient phải chỉ còn `0.05–0.16`) và bổ sung lớp tỏa sáng vàng ấm nhẹ (`radial-gradient` tâm `72% 48%`, `rgba(214, 168, 102, 0.16)`) tạo chiều sâu ánh sáng tự nhiên cho phin cà phê.
  * Điểm nhấn Typography: dòng 1 *"Một chút xưa,"* màu Kem cổ điển `#FAF7F2` (`Lora 500`); dòng 2 ***"một chút thơm."*** in nghiêng (`Lora Italic 500`) sắc **Đồng cổ `#C4A477`** — đã kiểm chứng tương phản **`7.93:1` (WCAG AAA)** trên `#18110E` và **`7.25:1` (AAA)** trên `#231A15`.
  * Lời dẫn tinh gọn 2 dòng, cặp CTA **Ripple** (`Khám phá sản phẩm` nền Kem + `Tìm gu cà phê` viền Đồng cổ), dòng phụ ngắn `Nguyên hạt & rang xay · Rang mộc không tẩm ướp`, và chỉ dẫn cuộn dọc tinh tế.
* **Mobile (`375px`):**
  * Ảnh phin trên cùng (`height: 228px`) hòa nền mượt với ánh sáng vàng ấm dịu; nội dung gọn gàng ngay phía dưới (`H1 35px`, 2 dòng mô tả, 2 nút CTA `100%` chiều rộng) giúp người dùng nhận diện sản phẩm và nút hành động chính ngay màn hình đầu tiên.

### 3.3. Chương 2 — Sản phẩm Nổi bật trên nền Kem Cổ Điển (`#FAF7F2`)
* **Đồng bộ 4 ảnh hạt cà phê thật (từ nguồn Wikimedia Commons hiện có — không AI, không bao bì/nhãn hàng khác):**
  * Cắt khung cận cảnh đồng nhất tỷ lệ `4:5` (`800×1000px`), thu gọn phần nền thừa ở mép ảnh Robusta và Khe Sanh, cân chỉnh sáng/bão hòa rất nhẹ để 4 ảnh liền mạch về góc nhìn và sắc độ tự nhiên mà **không làm sai hình dáng, rãnh hạt hay mức độ rang thực tế**.
  * **Nhẹ hóa khung thẻ:** Gỡ khung hộp Be dày, dùng trực tiếp khung ảnh `4:5` với viền mảnh `1px solid rgba(35, 26, 21, 0.08)` chuyển sắc xanh nhẹ khi hover + zoom ảnh `scale(1.045)` bên trong khung.
  * **Trạng thái hết hàng tinh tế:** Sản phẩm hết hàng (*Arabica Khe Sanh sơ chế mật*) chỉ giảm nhẹ độ bão hòa (`opacity: 0.88; saturate(0.84)`) thay vì phủ tối nặng, kết hợp nhãn `Tạm hết hàng` gọn góc trên trái.
  * **Tinh giản thông tin thẻ (`N11`):** Chỉ giữ đúng 3 tầng rõ ràng: `Vùng trồng · Dạng hạt/rang xay` → **Tên sản phẩm (`Lora`)** → `Từ [Giá] · Xem chi tiết ›`.

### 3.4. Chương 3 — Câu chuyện Thương hiệu trên nền Xanh Rừng (`#1F4035`)
* Giữ bố cục tạp chí bất đối xứng `7/5` (`gap: 72px`, `padding: 112px 0`), tinh chỉnh lời văn theo phong cách biên tập trầm ấm và tự nhiên (loại bỏ mọi câu tự giải thích kỹ thuật về dự án, đồng thời tuyệt đối không bịa lịch sử hay thành tích).

### 3.5. Chương 4 — Bản đồ Vùng trồng Tương tác trên nền Be Ấm (`#EFEAE0`)
* **Sử dụng 4 ảnh cảnh quan thật đúng từng vùng trồng (tỷ lệ `16:10`, `960×600px` WebP, nguồn Wikimedia Commons — xem bảng mục 7):**
  * **Cầu Đất (Đà Lạt, Lâm Đồng)** · **Buôn Ma Thuột (Đắk Lắk)** · **Sơn La (Tây Bắc)** · **Khe Sanh (Hướng Hóa, Quảng Trị)**.
* Chuyển đổi mượt bằng hiệu ứng crossfade + nâng nhẹ `5px` (`280ms`, tắt khi bật Reduced Motion), bảo toàn điều hướng bàn phím `ArrowUp/Down/Left/Right` (`role="tablist"`) và nút dẫn trực tiếp sang danh sách sản phẩm lọc sẵn theo vùng trồng (`/products?origin=...`).

### 3.6. Chương 5 — Quầy Khám phá Gu Cà phê trên nền Nâu Espresso (`#231A15`)
* **Giảm cảm giác dashboard:** Gỡ khung hộp lồng nhau, chuyển sang bố cục **thực đơn thử nếm biên tập (Editorial Tasting Sheet)** mở thoáng với đường kẻ mảnh Đồng cổ.
* **Tăng trực quan bằng bộ 4 biểu tượng dụng cụ pha nét mảnh `1.5px` (`SVG` tối giản):** *Phin nhôm truyền thống*, *Tách Espresso*, *Phễu giấy lọc Pour-over*, *Ly/Bình ủ lạnh Cold Brew* hiển thị trong cả danh sách chọn và dấu ấn đầu trang thử nếm.
* Giữ nguyên thanh hồ sơ hương vị màu **Đồng cổ `#C4A477`** (`role="meter"`, tương phản `7.25:1` AAA), logic gợi ý sản phẩm từ `mockProducts.ts` và điều hướng bàn phím.

### 3.7. Chương 6 — Footer Nâu Espresso Đậm (`#18110E`)
* Viền trên Đồng cổ mảnh `rgba(196, 164, 119, 0.25)`, bố cục 4 cột trên desktop (`Thương hiệu & Slogan`, `Điều hướng`, `Hỗ trợ & Chính sách`, `Thông tin liên hệ`) và xếp 1 cột thoáng trên `375px` với vùng chạm liên kết `≥ 44px`.
* Bảo toàn đầy đủ các liên kết: `/products`, `/about`, `/#vung-trong`, `/#chon-gu`, `/account`, `/contact`, `/policies/shipping`, `/policies/returns`, `/image-sources` (**Nguồn ảnh & bản quyền**).
* **Quy tắc nội dung giao diện:** Tuyệt đối không hiển thị giải thích kỹ thuật về mã màu, WCAG, khung ảnh hay tiến độ lập trình trên giao diện người dùng (toàn bộ nội dung kỹ thuật chỉ đặt tại tab `Moodboard & Motion Lab` và tài liệu đặc tả này).

---

## 4. Hợp đồng Nhất quán cho Toàn bộ Trang con (14 Route Storefront)

Để **Phương án A** sang trọng mà vẫn **dễ đọc, dễ nhập liệu và không gây mỏi mắt** trên các luồng thương mại điện tử:

| Nhóm trang | Route | Phần đầu trang (Sub-Banner) | Phần thân trang (Main Surface) |
| :--- | :--- | :--- | :--- |
| **Cửa hàng** | `/products` | Nền `#18110E` gọn (`padding: 48px 0 38px`), Breadcrumb sáng, H1 `Lora` | Nền `#FAF7F2` sạch: thanh lọc bên trái (Desktop) / ngăn kéo (Mobile), lưới `ProductCard` nhẹ khung |
| **Chi tiết sản phẩm** | `/products/:slug` | Dải Breadcrumb tối `#18110E` mỏng (`padding: 22px 0`) nối liền Header | Nền `#FAF7F2`: ảnh lớn `4:5` viền mảnh, bộ chọn `250g/500g/1kg`, độ xay, số lượng, `FlavorProfileBar`, CTA Xanh rừng `#1F4035` + Sản phẩm liên quan |
| **Giỏ hàng & Đặt hàng** | `/cart`, `/checkout`, `/order-confirmation/:orderCode` | Dải tiêu đề `#18110E` gọn | Nền `#FAF7F2` + hộp Tóm tắt đơn hàng nền `#EFEAE0`: giữ nguyên 100% logic `CartContext`, COD mô phỏng, validation + focus lỗi, `orderService` không lưu PII và Success Checkmark |
| **Tài khoản & Auth** | `/account`, `/login`, `/register` | Dải tiêu đề `#18110E` gọn | Nền `#FAF7F2` + khối hồ sơ `#EFEAE0`: phong cách biên tập cửa hàng, lịch sử đơn đọc `tnx_demo_orders_v1`, khóa gửi biểu mẫu `/login` & `/register` |
| **Thương hiệu & Hỗ trợ** | `/about`, `/contact`, `/policies/shipping`, `/policies/returns`, `/image-sources`, `404` | Dải tiêu đề `#18110E` | Nền `#FAF7F2` tối ưu độ rộng dòng chữ (`max-width: 68ch`), giữ nhãn dự thảo & biểu mẫu xem trước khóa gửi |

---

## 5. Typography & Khoảng cách

Giữ nguyên 2 họ chữ **Lora** (Display/Editorial — tải thêm `Italic 500` cho điểm nhấn Hero) và **Be Vietnam Pro** (UI/Body):

| Thành phần | Font | Desktop (`1440px`) | Mobile (`375px`) | Line-height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero H1** | `Lora` (`500` + `Italic 500`) | `clamp(38px, 5vw, 66px)` | `35px` | `1.1` | `-0.02em` |
| **Section H2** | `Lora` (`500`) | `clamp(28px, 3.1vw, 40px)` | `26px–28px` | `1.18` | `-0.015em` |
| **Card / Sub H3** | `Lora` (`500`) | `19.5px–23px` | `18px–20px` | `1.3` | `-0.005em` |
| **Lead / Editorial Copy** | `Be Vietnam Pro` (`400`) | `15.5px–16px` | `14.5px–15px` | `1.72` | `0` |
| **Body / Form** | `Be Vietnam Pro` (`400`) | `15px` | `15px` | `1.65` | `0` |
| **Metadata / Pill** | `Be Vietnam Pro` (`500–600`) | `12px–13px` | `12px` | `1.4` | `0.02em` |
| **Giá & Số lượng** | `Be Vietnam Pro` (`600`) | `14px–32px` (`tabular-nums`) | `14px–24px` | `1.2` | `0` |

* **Khoảng đệm chương (Section Padding):** Desktop `96px–112px` dọc, Mobile `54px` dọc.

---

## 6. Hệ thống Chuyển động (9 Hiệu ứng Bảo toàn + 6 Bổ sung Có chọn lọc)

Toàn bộ chỉ hoạt động trên thuộc tính GPU-friendly (`transform`, `opacity`), cập nhật cuộn qua `requestAnimationFrame`, **không cài thêm thư viện animation** và tuân thủ nghiêm `@media (prefers-reduced-motion: reduce)`:

### 6.1. 9 Hiệu ứng Đã duyệt (Bảo toàn 100%)
1. **Hover Glow** trên 5 mục điều hướng Header (chuyển sang sắc Đồng cổ `#C4A477` + `text-shadow` dịu + gạch chân trái→phải `220ms`).
2. **Click Bounce** trên `<span class="tnx-nav-label">` (`scale 0.95 → 1.04 → 1` trong `300ms`, xử lý lại không remount `<span>` theo `N13`).
3. **Ripple Effect** dùng chung trong `Button` & `ButtonLink` (chuột/cảm ứng bung tại vị trí chạm, bàn phím bung từ tâm, `520ms`).
4. **Hero Entrance** xuất hiện tuần tự 1 lần (không ẩn LCP ảnh Hero).
5. **Scroll Reveal** (`IntersectionObserver`, chỉ áp trên 4 khối chương lớn, phát 1 lần, an toàn không ẩn nội dung).
6. **Product Hover** phóng ảnh `scale(1.045)` bên trong khung `4:5` + dịch mũi tên `Xem chi tiết`.
7. **Taste Guide Animation** chuyển tab mượt + thanh hương vị `scaleX` bậc `38ms`.
8. **Cart Badge Pop** khi số lượng giỏ hàng trên Header tăng.
9. **Success Checkmark** vẽ nét SVG nhẹ trên trang Xác nhận đơn hàng mô phỏng.

### 6.2. 6 Hiệu ứng Bổ sung Có chọn lọc (GĐ 3B)
1. **Scroll Progress Indicator:** Thanh tiến độ `2px` Đồng cổ sát mép trên, cập nhật qua `requestAnimationFrame` với `transform: scaleX()`.
2. **Header Scroll Morph:** Chuyển độ đậm nền & viền dưới của Header tối cùng bóng rất nhẹ khi cuộn vượt `28px`.
3. **Cinematic Image Zoom:** Nhịp phóng tĩnh cực chậm (`1.04 → 1.0`, `1.2s` `ease-out`) 1 lần duy nhất cho ảnh Hero desktop khi mở trang (không lặp).
4. **Parallax nhẹ (Desktop only):** Dịch chuyển ảnh Hero tối đa `±18px` theo vị trí cuộn trong phạm vi Hero (`pointer: fine`, tắt hoàn toàn trên mobile và khi bật `prefers-reduced-motion`).
5. **Panel Crossfade & Image Reveal:** Chuyển cảnh nhẹ (`opacity` + `translateY 5px`, `280ms`) khi đổi vùng trồng hoặc gu pha; mở khung ảnh Câu chuyện 1 lần khi cuộn tới.
6. **Page Transition:** Nâng cấp `.tnx-route-fade` (`opacity 0.01 → 1`, `220ms`) chỉ trên `<Outlet />`, không làm nháy Header/Footer hay chặn Skip link.

---

## 7. Tài nguyên Hình ảnh Đã Xác minh & Sẵn sàng cho Giai đoạn 3B

* **4 ảnh cảnh quan vùng trồng thật đã tuyển chọn, kiểm tra trực quan và tối ưu sang WebP `16:10` (`960×600px`) trong `docs/concepts/phase-3a/assets/` (sẵn sàng đưa vào `frontend/public/images/` ở GĐ 3B kèm cập nhật `docs/image-sources.md` và `/image-sources`):**

| Tệp WebP (`960×600`) | Dung lượng | Vùng trồng | Tệp gốc Wikimedia Commons | Tác giả | Giấy phép | Chỉnh sửa kỹ thuật |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `region-caudat.webp` | `115.9 KB` | Cầu Đất (Đà Lạt, Lâm Đồng) | `File:Doi che Cau Dat.jpg` | Hmoong | **CC BY 2.0** | Cắt `16:10` lấy trọng tâm đồi xanh & hàng cây, giảm nhẹ bão hòa `-6%` |
| `region-bmt.webp` | `84.8 KB` | Buôn Ma Thuột (Đắk Lắk) | `File:Trên cao nguyên Đắk Lắk.JPG` | vi:User:ASM~viwiki | **CC BY-SA 3.0** | Cắt `16:10` trung tâm cao nguyên, giữ màu tự nhiên |
| `region-sonla.webp` | `54.8 KB` | Sơn La (Tây Bắc) | `File:Sơn La Province.JPG` | [Tycho] | **CC BY-SA 3.0** | Cắt `16:10` nhấn đỉnh núi mây & thung lũng xanh |
| `region-khesanh.webp` | `175.1 KB` | Khe Sanh (Hướng Hóa, Quảng Trị) | `File:Country side on the way to Khe Sanh (15872836353).jpg` | Clay Gilliland | **CC BY-SA 2.0** | Cắt bỏ thân tre mờ bên mép trái về tỷ lệ `16:10`, giảm nhẹ bão hòa `-8%` |

* **4 ảnh hạt cà phê thật đã đồng bộ góc cắt & tông màu (`800×1000px` WebP trong `docs/concepts/phase-3a/assets/`, giữ nguyên 100% nguồn Wikimedia Commons và đặc điểm nhận dạng thật của hạt, không dùng AI):**
  * `beans-robusta-bmt.webp` (`49.2 KB`): cắt gọn bớt viền gỗ sáng thừa (`80%` trung tâm) để tỷ lệ hạt đồng đều với 3 dòng còn lại, giữ rõ dáng hạt tròn & rãnh thẳng của Robusta.
  * `beans-arabica-caudat.webp` (`124.9 KB`): dịu nhẹ sắc cam gắt (`saturation 0.86`) giữ nguyên màu rang vừa tự nhiên.
  * `beans-blend-ngayxua.webp` (`130.8 KB`): giữ nguyên khung & tông chuẩn tham chiếu.
  * `beans-arabica-khesanh.webp` (`120.4 KB`): cắt gọn nhẹ mép bát trắng (`84%` trung tâm) và nâng sáng nhẹ `+7%` giữ nguyên hình dáng hạt Arabica rang sáng vừa.

---

## 8. Lộ trình Triển khai Đề xuất cho Giai đoạn 3B–3E (Sau khi bạn xác nhận)

| Giai đoạn | Phạm vi triển khai cụ thể |
| :--- | :--- |
| **Giai đoạn 3B — Tokens, Layout & Trang chủ Phương án A** | Đồng bộ bảng màu mới (`#18110E`, `#973F32`, `#C4A477`) & motion tokens vào `assets/design-tokens.*` + `frontend/src/styles/` (`N14`); nâng cấp `SiteHeader` (khôi phục Tài khoản, giảm bóng cuộn, nhãn demo gọn `N11`), `SiteFooter`, `SiteLayout` (Scroll Progress); nâng cấp 6 chương Trang chủ, chuyển 4 ảnh vùng trồng + 4 ảnh hạt đã đồng bộ sang `frontend/public/images/` kèm cập nhật `docs/image-sources.md` và `/image-sources` (`N8`, `N11`). |
| **Giai đoạn 3C — Đồng bộ Toàn bộ Trang con** | Áp dụng hợp đồng Dark Sub-Banner + Light Surface cho `/products`, `/products/:slug`, `/cart`, `/checkout`, `/order-confirmation`, `/account`, `/login`, `/register`, `/about`, `/contact`, `/policies/*`, `/image-sources` mà **không thay đổi logic** Giỏ hàng, Checkout hay dữ liệu sản phẩm. |
| **Giai đoạn 3D — Tối ưu Hiệu suất & Accessibility Audit** | Tách route bằng `React.lazy` + `Suspense` để đưa chunk JS chính xuống `< 500 kB` (`N16`); nâng `FlavorProfileBar` sang `role="meter"`, thêm `role="region"` cho Search panel và bỏ remount `<span>` bounce (`N13`); bổ sung scroll-spy Header (`N15`). |
| **Giai đoạn 3E — Kiểm thử Tổng thể & Nghiệm thu GĐ 3** | Chạy `tsc -b && vite build`, kiểm thử hồi quy toàn bộ luồng GĐ 2.2A–2.2E, rà soát Responsive (`375/768/1024/1440/1920px`), `prefers-reduced-motion`, Keyboard & báo cáo nghiệm thu trước khi bước sang **Giai đoạn 4 (FastAPI + PostgreSQL)**. |
