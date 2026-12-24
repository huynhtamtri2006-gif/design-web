# GIAI ĐOẠN 3A — LUXURY COFFEE EDITORIAL REDESIGN CONCEPT (COMP-FIRST)

> **Thương hiệu:** TIỆM NGÀY XƯA (*Tiem Ngay Xua Coffee*) — *"Một chút xưa, một chút thơm."*  
> **Phong cách chính thức:** **Luxury Coffee Editorial × Vietnamese Nostalgia × Modern Interactive Experience**  
> **Quy trình:** **Comp-first** (duyệt bản mẫu trực quan độc lập trước khi chỉnh sửa mã nguồn `frontend/` ở Giai đoạn 3B–3E).  
> **Bản mẫu tương tác độc lập (mở trực tiếp bằng trình duyệt):**
> * Studio so sánh A/B: [index.html](concepts/phase-3a/index.html)
> * Phương án A — Dark Cinematic Luxury: [option-a-dark-cinematic.html](concepts/phase-3a/option-a-dark-cinematic.html)
> * Phương án B — Warm Editorial Luxury: [option-b-warm-editorial.html](concepts/phase-3a/option-b-warm-editorial.html)

---

## 0. Phân tích Hiện trạng Giao diện & Mã nguồn sau Giai đoạn 2.2

Trước khi đề xuất thiết kế mới, kiểm tra toàn bộ `frontend/src/` và tài liệu hiện có chỉ ra **4 điểm mạnh cần giữ** và **5 điểm nghẽn thẩm mỹ cần nâng cấp ở Giai đoạn 3**:

* **Điểm mạnh đã vững:** Hệ thống 3 tầng Design Tokens sạch (0 lỗi WCAG chữ), kiến trúc `SiteLayout` + `CartContext` + `productService` + `orderService` (0 PII trong `localStorage`), 14 route hoạt động mạch lạc, 6 ảnh WebP tối ưu (`660.9 KB`), và hệ thống 9 hiệu ứng tương tác đã có sẵn.
* **5 điểm nghẽn khiến giao diện Giai đoạn 2.2 chưa đạt chất "Luxury Editorial":**
  1. **Đơn điệu nhịp nền sáng:** Toàn bộ 5 khối trên Trang chủ hiện tại chỉ luân phiên `#FAF7F2` và `#EFEAE0` — thiếu mảng tương phản tối sâu để tạo chiều sâu điện ảnh và cao trào thị giác.
  2. **Hero chưa đủ tầm vóc điện ảnh:** Hero hiện bị cắt ngang phía trên bởi dải thông báo demo dài toàn chiều rộng, ảnh phin nằm trong khung bo góc giới hạn 7/12 cột và thiếu chiều sâu ánh sáng/chỉ dẫn cuộn trang.
  3. **Mật độ chữ trên Product Card còn dày (`N11`):** Mỗi thẻ sản phẩm đang xếp 7–8 dòng (badge, chú thích ảnh, dạng hạt, mức rang, tên, vùng trồng, 3 nốt hương, kiểu pha, giá, khối lượng) làm giảm độ thoáng cao cấp.
  4. **Vùng trồng thiếu trực quan:** Khối 4 vùng trồng mới chỉ có văn bản và đường kẻ 1px, chưa có ảnh minh họa hoặc bố cục Atlas tương tác.
  5. **Độ chênh ánh sáng giữa 4 ảnh hạt Wikimedia (`N8`):** 4 ảnh chụp hạt thật có góc chụp/nền khác nhau; cần lớp xử lý tông ấm đồng nhất nhẹ (CSS tonal harmonization) trước khi có bộ ảnh chụp đồng bộ hơn ở Giai đoạn 3B.

---

## 1. Moodboard, Bảng màu & Kiểm chứng Tương phản WCAG 2.1

Cả hai phương án đều xây dựng trên cùng **6 màu cốt lõi** theo định hướng Giai đoạn 3A, nhưng phân bổ tỷ lệ sáng/tối và vai trò bề mặt khác nhau để tạo 2 cá tính rõ rệt:

| Màu | Mã Hex | Vai trò trong Hệ thống 3A | Tương phản WCAG 2.1 đã kiểm chứng |
| :--- | :---: | :--- | :--- |
| **Kem cổ điển** | `#FAF7F2` | Nền trưng bày sản phẩm sạch sáng, chữ chính trên nền tối | `15.98:1` trên `#231A15` · `10.66:1` trên `#1F4035` (**AAA**) |
| **Be ấm** | `#EFEAE0` | Nền phụ biên tập, bảng thông số, khung dẫn chuyện | `14.24:1` trên `#231A15` · `9.50:1` trên `#1F4035` (**AAA**) |
| **Xanh rừng** | `#1F4035` | Màu chủ đạo thương hiệu, chương nền tối sang trọng, nút CTA chính | `10.66:1` với `#FAF7F2` · `9.50:1` với `#EFEAE0` (**AAA**) |
| **Nâu Espresso** | `#231A15` | Chữ chính nền sáng, chương điện ảnh tối sâu (Hero A / Taste A / Footer) | `15.98:1` với `#FAF7F2` · `14.24:1` với `#EFEAE0` (**AAA**) |
| **Đỏ gạch** | `#973F32` | Điểm nhấn dấu mộc tiết chế (`≤ 2%` diện tích) | `6.39:1` trên `#FAF7F2` · `5.70:1` trên `#EFEAE0` (**AA**) |
| **Đồng cổ** | `#C4A477` | Chữ/icon/thanh vị nhấn trên **nền tối** (`#231A15`, `#1F4035`) và đường kẻ mảnh `1px` | `7.25:1` trên `#231A15` (**AAA**) · `4.84:1` trên `#1F4035` (**AA**) · `2.20:1` trên `#FAF7F2` *(chỉ dùng trang trí đường kẻ trên nền sáng; chữ nhấn nền sáng giữ `#7A5628` đạt `5.49:1–6.16:1`)* |

### Phân bổ nhịp màu sáng – tối theo 6 chương Trang chủ

| Chương trang | Phương án A — Dark Cinematic Luxury | Phương án B — Warm Editorial Luxury |
| :--- | :--- | :--- |
| **1. Header** | Nền Espresso kính mờ (`rgba(24,17,14,0.72 → 0.96)` khi cuộn) + gạch chân Đồng cổ | Nền Kem cổ điển giấy mịn (`rgba(250,247,242,0.92 → 0.98)`) + bóng giấy rất nhẹ khi cuộn |
| **2. Hero** | **Full-bleed Espresso `#18110E`** + ảnh phin lệch phải tỏa sáng qua lớp gradient mềm | **Full-bleed Split Book-Cover:** Trái `5.5/12` **Xanh rừng `#1F4035`**, Phải `6.5/12` ảnh phin tràn khung |
| **3. Sản phẩm nổi bật** | **Kem cổ điển `#FAF7F2`** (tạo tương phản mạnh sau Hero tối) | **Kem cổ điển `#FAF7F2`** (khoảng thở rộng kiểu tạp chí) |
| **4. Câu chuyện** | **Xanh rừng `#1F4035`** (bất đối xứng `7/5`, ảnh lớn bên trái, trích dẫn chữ Kem) | **Be ấm `#EFEAE0`** (bất đối xứng `5/7`, tiêu đề lớn bên trái, ảnh lớn bên phải) |
| **5. Vùng trồng** | **Be ấm `#EFEAE0`** (Atlas 4 vùng tương tác bên trái, thẻ ảnh & hương vị nền Kem bên phải) | **Xanh rừng `#1F4035`** (chương tối trầm ngắt nhịp nền sáng, chữ Kem & Đồng cổ `#C4A477`) |
| **6. Chọn gu cà phê** | **Nâu Espresso `#231A15`** (thanh hương vị Đồng cổ `#C4A477`, nổi bật kiểu quầy thử nếm) | **Kem cổ điển `#FAF7F2`** (bảng chọn gu nhẹ mắt trên nền Be ấm, thanh vị Xanh rừng) |
| **7. Footer** | **Espresso sâu `#18110E`** | **Nâu Espresso `#231A15`** |
| **Tỷ lệ Sáng / Tối** | **~45% Sáng · ~55% Tối** (kịch tính, điện ảnh) | **~62% Sáng · ~38% Tối** (thanh lịch, cân bằng đọc lâu) |

---

## 2. Bản thiết kế Trang chủ Desktop (`1440px`) & Mobile (`375px`)

Cả hai bản mẫu tương tác đều có nút chuyển đổi **Desktop ↔ Mobile 375px** ngay trên thanh công cụ duyệt bản mẫu:

### Phương án A — Dark Cinematic Luxury
* **Desktop (`1440px`):**
  * **Header:** Logo dấu mộc + wordmark sáng bên trái, 5 mục điều hướng giữa (Hover Glow sắc Đồng cổ + Click Bounce), viên thuốc *"Bản demo học tập"* thu gọn gọn gàng bên phải cạnh Giỏ hàng `(n)` (không cắt ngang Hero bằng dải banner dày).
  * **Hero (`min-h-[86vh]`):** Ảnh phin `hero-phin.webp` đặt lệch phải (`68%` chiều ngang), chuyển mượt vào nền `#18110E` bằng gradient đa điểm; bên trái là đường kẻ Đồng cổ `48px`, slogan `Lora 66px` *"Một chút xưa, một chút thơm."*, 2 nút CTA (Kem đặc & Viền Đồng cổ có Ripple) và chỉ dẫn cuộn dọc mảnh ở đáy giữa.
  * **Sản phẩm nổi bật:** Lưới 4 cột rộng thoáng trên nền Kem `#FAF7F2`, mỗi thẻ chỉ giữ **4 lớp thông tin tinh gọn** (`Dạng hạt · Mức rang` → `Tên Lora 20px` → `Vùng trồng` → `Giá & Khối lượng ›`), đồng nhất tông ấm cho 4 ảnh hạt thật Wikimedia.
  * **Câu chuyện:** Nền Xanh rừng `#1F4035`, ảnh rang mộc lớn (`7/12`) đặt đối xứng mềm với trích dẫn cảm xúc lớn (`5/12`) và 3 giá trị ngắn gọn trên 1 dòng kẻ mảnh.
  * **Vùng trồng:** Atlas 4 vùng tương tác (`Cầu Đất`, `Buôn Ma Thuột`, `Sơn La`, `Khe Sanh`) với danh sách chữ lớn `Lora 24px` bên trái và khung xem trước có ảnh minh họa + mô tả vị + nút lọc sang `/products?origin=...` bên phải.
  * **Chọn gu:** Quầy thử nếm nền Espresso `#231A15` với 4 tab viền Đồng cổ và thanh `FlavorProfileBar` phát sáng dịu sắc `#C4A477`.
* **Mobile (`375px`):** Ảnh phin nằm phía trên (`46%` chiều cao Hero) chuyển mượt xuống nền Espresso ở nửa dưới, giữ trọn Slogan + 2 nút CTA nằm gọn trong màn hình đầu; thẻ sản phẩm chuyển 1–2 cột thoáng tay, mọi nút chạm giữ `≥ 44×44px`.

### Phương án B — Warm Editorial Luxury
* **Desktop (`1440px`):**
  * **Header:** Nền giấy Sứ Ngà `#FAF7F2` trong trẻo, giữ Hover Glow Xanh rừng sáng `#2B594A` và Click Bounce đúng như đã hoàn thiện ở Giai đoạn 2, thêm thanh tiến độ cuộn `2px` (Xanh rừng → Đồng cổ) và viên thuốc demo mảnh gọn.
  * **Hero Spread (`min-h-[600px]`):** Bố cục bìa tạp chí tràn ngang 2 mảng: trái `5.5/12` nền Xanh rừng sâu `#1F4035` với chữ Kem `#FAF7F2` (`10.66:1`), đường kẻ Đồng cổ và 2 nút CTA rõ ràng; phải `6.5/12` tràn ảnh phin nắng sớm ấm áp (kèm đường hòa sắc mềm tại ranh giới và nút cuộn khám phá gọn ở góc dưới phải).
  * **Sản phẩm nổi bật:** Nền Kem cổ điển `#FAF7F2` với khoảng thở dọc `104px`, thẻ sản phẩm tối giản 4 dòng và viền mảnh kiểu phòng trưng bày.
  * **Câu chuyện:** Nền Be ấm `#EFEAE0`, tiêu đề cảm xúc `Lora 42px` bên trái (`5/12`) kết hợp ảnh xưởng rang lớn bên phải (`7/12`) cùng dòng chú thích tinh tế dưới đường kẻ `1px`.
  * **Vùng trồng:** Chương tối Xanh rừng `#1F4035` tạo điểm nhấn cảm xúc giữa trang — danh sách 4 vùng chữ Kem/Đồng cổ bên trái và thẻ minh họa nền Xanh đậm bên phải.
  * **Chọn gu & Footer:** Chọn gu trở lại nền Kem sạch mắt (thanh vị Xanh rừng trên rãnh Be ấm), khép trang bằng Footer Nâu Espresso `#231A15` đầm chắc.
* **Mobile (`375px`):** Ảnh phin xếp lên trên (`250px`), khối Xanh rừng gọn bên dưới đưa Slogan + CTA *"Khám phá sản phẩm"* lên ngay trong tầm mắt đầu tiên; toàn bộ cấu trúc đọc từ trên xuống rất dịu mắt khi xem lâu trên điện thoại.

---

## 3. Minh họa Định hướng Trang Cửa hàng (`/products`) & Chi tiết Sản phẩm (`/products/:slug`)

*(Có thể bấm chuyển trực tiếp tab **Cửa hàng (/products)** và **Chi tiết SP** trong cả 2 bản mẫu HTML để xem trực quan.)*

* **Phương án A trên `/products` & `/products/:slug`:**
  * Mở đầu bằng dải tiêu đề tối Espresso (`sub-banner`) chứa Breadcrumb sắc Đồng cổ và tiêu đề `Lora 46px`, sau đó chuyển ngay xuống nền Kem `#FAF7F2` cho cột lọc và lưới sản phẩm (hoặc khung ảnh + chọn biến thể/độ xay/số lượng) để bảo đảm đọc thông số giá, tồn kho và điền biểu mẫu Checkout không bị mỏi mắt.
* **Phương án B trên `/products` & `/products/:slug`:**
  * Liền mạch với Header nền Kem cổ điển: `/products` mở đầu bằng dải tiêu đề Be ấm `#EFEAE0` thanh nhã; `/products/:slug` đặt trực tiếp trên nền Kem `#FAF7F2` rộng rãi, nổi bật ảnh `4:5`, giá `tabular-nums`, bộ chọn khối lượng/độ xay viền mảnh và nút CTA Xanh rừng `#1F4035`.
  * **Giữ nguyên 100% logic đã xây ở Giai đoạn 2.2A–2.2D:** 6 nhóm lọc URL query, tìm kiếm, sắp xếp, biến thể thực tế, giới hạn tồn kho, Giỏ hàng `CartContext` + `localStorage`, Checkout COD mô phỏng và Tài khoản `/account`.

---

## 4. Phân tích Typography, Khoảng cách & Bố cục

| Yếu tố | Quy chuẩn Giai đoạn 2.2 | Nâng cấp Giai đoạn 3 (Luxury Editorial) | Lý do nâng cấp |
| :--- | :--- | :--- | :--- |
| **Hero H1 (`Lora`)** | `34px → 52px` (`weight 600`) | `clamp(36px, 4.4vw–5vw, 60px–66px)` (`weight 500`, `line-height 1.09–1.10`, `tracking -0.02em`) | Dùng weight `500` ở cỡ lớn giúp nét serif `Lora` mảnh và sang hơn, tránh cảm giác thô nặng của chữ đậm cỡ lớn. |
| **Section H2 (`Lora`)** | `28px → 34px` | `clamp(28px, 3.2vw, 40px)` (`weight 500`, `line-height 1.18`) | Tăng bước nhảy tỷ lệ giữa H2 và Body (`15–16px`), rõ phân cấp tạp chí biên tập. |
| **Độ dài dòng (Measure)** | `44ch – 68ch` | Khóa chặt `42ch – 58ch` cho mô tả biên tập & `65ch` cho trang chính sách | Đọc thoải mái ở mọi độ phân giải, tránh dòng chữ trải quá dài trên `1440px–1920px`. |
| **Khoảng thở dọc section** | `py-14 lg:py-24` (`56px / 96px`) | `64px` (mobile) → `96px–108px` (desktop) | Tạo cảm giác "phòng trưng bày" cao cấp, nhất là khi chuyển giữa chương nền sáng và chương nền tối. |
| **Mật độ Product Card** | 7–8 dòng thông tin/thẻ | **4 dòng cốt lõi** (Dạng · Rang / Tên / Vùng / Giá + Khối lượng) + 1 chú thích chung dưới lưới | Giải quyết triệt để tồn đọng `N11`, làm ảnh hạt cà phê và tên sản phẩm nổi bật hơn hẳn. |
| **Chữ số giá & tồn kho** | `Be Vietnam Pro` + `tabular-nums` | Giữ nguyên `tabular-nums`, nâng giá ở `/products/:slug` lên `30px–32px` | Rõ ràng, chuẩn thương mại điện tử cao cấp. |

---

## 5. Hệ thống Hiệu ứng Tương tác (Bảo toàn 9 + Bổ sung 6 Chọn lọc)

### A. 9 Hiệu ứng bảo toàn nguyên vẹn từ Giai đoạn 2
1. **Hover Glow** (Header nav) · 2. **Click Bounce** (Header nav) · 3. **Ripple Effect** (`Button`, `ButtonLink`, `FilterChip`) · 4. **Hero Entrance** · 5. **Scroll Reveal** (4 chương lớn) · 6. **Product Hover** (zoom trong khung + nổi tên + trượt mũi tên) · 7. **Taste Guide Animation** (`scaleX` bar) · 8. **Cart Badge Pop** · 9. **Success Checkmark**.

### B. 6 Hiệu ứng bổ sung có chọn lọc ở Giai đoạn 3 (chỉ dùng `transform`, `opacity`, `clip-path`, tôn trọng `prefers-reduced-motion`)
| Hiệu ứng mới | Vị trí áp dụng | Thông số kỹ thuật & Ràng buộc hiệu suất |
| :--- | :--- | :--- |
| **1. Scroll Progress Indicator** | Mép dưới thanh Header / mép trên viewport | Thanh mảnh `2px` dùng `transform: scaleX(...)` trên 1 phần tử duy nhất (GPU composited, `passive` scroll listener, 0 reflow). |
| **2. Cinematic Image Zoom** | Ảnh sản phẩm khi hover (`620–640ms`, `scale 1.055–1.06`) & ảnh Câu chuyện (`800–900ms`, `scale 1.03–1.04`) | Dùng `cubic-bezier(0.16, 1, 0.3, 1)` mượt chậm như ống kính máy ảnh, khóa trong `overflow: hidden`. |
| **3. Image Reveal** | Ảnh Câu chuyện & ảnh xem trước Vùng trồng | Xuất hiện nhẹ bằng `opacity` + `scale(1.04 → 1)` khi cuộn tới 1 lần duy nhất (không dùng trên ảnh Hero LCP). |
| **4. Text Reveal** | Slogan Hero & tiêu đề H2 chương Câu chuyện | Trượt ngắn `14–16px` + `opacity` với easing `ease-out-expo`, chỉ phát 1 lần. |
| **5. Parallax nhẹ** | Ảnh phin trong Hero Section | Dịch chuyển dọc cực nhẹ (`scrollY * 0.08`, tối đa ~`40px`, dừng tính khi `scrollY > 900`), tắt hoàn toàn trên mobile nhỏ & `prefers-reduced-motion`. |
| **6. Page Transition** | Chuyển trang trong `SiteLayout` (`<Outlet />`) | Giữ `.tnx-route-fade` chỉ dùng `opacity` (`180–220ms`, `backwards`) để không bao giờ phá `position: fixed` hay ảnh hưởng LCP tải đầu. |

---

## 6. So sánh Ưu điểm & Nhược điểm: Phương án A vs Phương án B

| Tiêu chí | Phương án A — Dark Cinematic Luxury | Phương án B — Warm Editorial Luxury |
| :--- | :--- | :--- |
| **Ấn tượng thị giác đầu tiên** | **Rất mạnh & điện ảnh:** Hero tối Espresso kết hợp phin tỏa sáng bên phải gây ấn tượng "specialty luxury" ngay giây đầu tiên. | **Thanh lịch, ấm áp & rất "Việt Nam":** Mảng Xanh rừng cửa chớp ghép ảnh phin nắng sớm chạm đúng cảm giác *"Một chút xưa, một chút thơm."* |
| **Sự hòa hợp với 4 ảnh hạt Wikimedia hiện có** | Chuyển từ Hero rất tối sang 4 ảnh nền sáng hơi gắt nếu chưa thay bộ ảnh nền tối/ấm đồng bộ. | **Hòa hợp vượt trội:** Nền Kem/Be ấm ôm trọn 4 ảnh chụp hạt thật hiện có rất tự nhiên, ít lộ độ chênh ánh sáng. |
| **Trải nghiệm đọc & thao tác trên 14 trang** | Cần duy trì 2 bộ token Header (tối trên Hero/sub-banner, dễ chênh sắc thái khi xuống trang Checkout/Chính sách nhiều chữ). | **Đồng nhất 100% xuyên suốt 14 trang:** Header nền Kem khớp mượt với Trang chủ, Cửa hàng, Chi tiết SP, Giỏ hàng, Checkout, Tài khoản và Chính sách. |
| **Nhịp điệu sáng – tối** | Đậm chất phòng thưởng thức tối (Hero tối → SP sáng → Story tối → Vùng sáng → Gu tối → Footer tối). | Cân bằng tối ưu (Hero Xanh rừng → SP sáng → Story Be ấm → Vùng Xanh rừng → Gu sáng → Footer Espresso) — không đơn điệu kem mà vẫn dễ đọc. |
| **Khả năng duy trì & bảo trì (Lean Engineering)** | Độ phức tạp CSS/token cao hơn một chút (quản lý Header trong suốt chuyển màu khi cuộn, scrim gradient ảnh Hero trên mobile). | Gọn nhẹ, dễ mở rộng token 3 tầng, giữ nguyên độ tương phản cao trên mọi trình duyệt và màn hình. |

---

## 7. Đề xuất Phương án Phù hợp Nhất với TIỆM NGÀY XƯA

**Đề xuất: Phương án B — Warm Editorial Luxury** *(kèm tùy chọn pha nhẹ tinh thần điện ảnh của Phương án A vào Hero nếu bạn thích độ kịch tính cao hơn)*.

**3 lý do cốt lõi:**
1. **Đúng nhất với định vị "Vietnamese Nostalgia × Modern Editorial":** Sắc Xanh rừng (cửa chớp nhà cổ) kết hợp Kem cổ điển (giấy mộc), Be ấm và ánh nắng sáng sớm trên phin cà phê kể đúng câu chuyện **TIỆM NGÀY XƯA** — ấm áp, tinh tế và mang bản sắc cà phê Việt, thay vì ngả sang phong cách quán bar/roastery tối kiểu Âu-Mỹ.
2. **Đẹp đồng đều trên cả 14 trang đã xây ở Giai đoạn 2.2:** Từ Trang chủ sang Cửa hàng, Chi tiết sản phẩm, Giỏ hàng, Checkout, Tài khoản và Chính sách dự thảo không bị đứt gãy thị giác giữa Header tối và nội dung sáng.
3. **Phát huy tối đa bộ ảnh hiện có mà vẫn phá bỏ hoàn toàn sự đơn điệu:** 3 chương nền tối có chủ đích (**Hero Xanh rừng**, **Atlas Vùng trồng Xanh rừng**, **Footer Espresso**) tạo độ sâu cao cấp rõ rệt ngay khi cuộn trang, đồng thời giữ khu vực sản phẩm và chọn gu sáng rõ, dễ đọc.

*(Nếu bạn yêu thích cảm giác điện ảnh tối sâu của **Phương án A**, hoàn toàn có thể chọn Phương án A — hoặc chọn **Bản kết hợp**: giữ Hero tối Espresso toàn ngang của Phương án A, còn từ Sản phẩm đến Footer đi theo nhịp sáng-tối cân bằng của Phương án B!)*

---

## 8. Tài nguyên Hình ảnh Mới Cần Bổ sung & Kế hoạch Triển khai Giai đoạn 3B–3E

### A. Danh sách hình ảnh / tài nguyên mới cần bổ sung (ghi nhận trung thực)
1. **4 ảnh cảnh quan vùng trồng cà phê Việt Nam có giấy phép mở (Wikimedia Commons CC BY / CC BY-SA / CC0)** cho khối *Vùng trồng* (Atlas 4 vùng) ở Giai đoạn 3B:
   * Đồi chè / đồi cà phê Cầu Đất (Đà Lạt, Lâm Đồng).
   * Vườn cà phê Buôn Ma Thuột (Đắk Lắk).
   * Vùng trồng cà phê Sơn La (Tây Bắc).
   * Vùng đồi cà phê Khe Sanh (Hướng Hóa, Quảng Trị).
   *(Hiện trong bản mẫu 3A tạm mượn 4 ảnh hạt tương ứng và ghi rõ chú thích; ở 3B sẽ tìm ảnh phong cảnh thật có giấy phép mở và ghi công đầy đủ trên `/image-sources` & `docs/image-sources.md`.)*
2. **Tinh chỉnh đồng bộ ánh sáng 4 ảnh hạt thật hiện có (`N8`):** Không thay bằng ảnh AI; chỉ cân chỉnh nhẹ nhiệt màu/độ tương phản để 4 ảnh hạt thật hài hòa hơn (hoặc thay bằng ảnh hạt chụp thật có nền tối/ấm đồng bộ hơn nếu tìm được nguồn Wikimedia Commons đạt chuẩn).
3. **Ảnh biên tập Hero & Câu chuyện:** Giữ `hero-phin.webp` (`92.4 KB`) và `story-roast.webp` (`113.2 KB`) cho bản portfolio; tiếp tục công bố minh bạch nguồn gốc trên `/image-sources`.

### B. Kế hoạch Triển khai Chi tiết Giai đoạn 3B – 3E (chỉ bắt đầu sau khi bạn chọn phương án)

| Giai đoạn | Phạm vi công việc cụ thể | Đầu ra & Kiểm chứng |
| :--- | :--- | :--- |
| **Giai đoạn 3B — Design Tokens & Layout System** | Cập nhật hệ token màu 3A (`#973F32`, `#C4A477`, biến nền tối/sáng mới, đồng bộ `design-tokens.json` `N14`), nâng cấp `SiteHeader` (hiệu ứng cuộn + thu gọn demo pill + Scroll Progress Indicator + scroll-spy `N15`), nâng cấp `SiteFooter` và tách code route bằng `React.lazy` (`N16`). | Build PASS, chunk JS `< 500 kB`, tương phản WCAG AA/AAA 100%. |
| **Giai đoạn 3C — Nâng cấp Trang chủ theo Phương án đã chọn** | Triển khai Cinematic Hero mới, rút gọn thẻ `ProductCard` (`N11`) kèm đồng bộ tông ảnh, nâng cấp `BrandStorySection` bất đối xứng, chuyển `OriginRegionsSection` sang Atlas tương tác có ảnh vùng trồng thật nguồn mở, nâng cấp `TasteGuideSection` & bổ sung 6 hiệu ứng mới có kiểm soát. | Bảo toàn 100% chức năng lọc/tìm/điều hướng và 9 hiệu ứng cũ. |
| **Giai đoạn 3D — Đồng bộ Cửa hàng, Chi tiết SP & Toàn bộ 14 trang** | Áp dụng ngôn ngữ Luxury Editorial mới đồng nhất cho `/products`, `/products/:slug`, `/cart`, `/checkout`, `/order-confirmation`, `/account`, `/login`, `/register`, `/about`, `/contact`, `/policies/*`; xử lý nốt `N13` (`role="meter"` cho `FlavorProfileBar`, `role="region"` cho Search panel). | Hồi quy 100% logic Giỏ hàng, Checkout (0 PII), Lịch sử đơn hàng. |
| **Giai đoạn 3E — Kiểm thử Trình duyệt, Accessibility & `/impeccable critique` chốt GĐ 3** | Kiểm tra thực tế Desktop/Tablet/Mobile (`375px–1920px`), điều hướng bàn phím, `prefers-reduced-motion`, Lighthouse (khi bật Chrome Remote Debugging) và chạy lại `/impeccable critique` nghiệm thu trước khi bước sang **Giai đoạn 4 (Backend FastAPI & PostgreSQL)**. | Báo cáo nghiệm thu hoàn chỉnh Giai đoạn 3. |
