# DESIGN SYSTEM — TIỆM NGÀY XƯA

> **Thương hiệu:** TIỆM NGÀY XƯA (*Tiem Ngay Xua Coffee*) — *"Một chút xưa, một chút thơm."*  
> **Định hướng thẩm mỹ:** **Luxury Coffee Editorial × Vietnamese Nostalgia × Modern Interactive Experience** *(Phương án A — Dark Cinematic Luxury, cập nhật Giai đoạn 3B)*  
> **Nguồn chân lý kèm theo:** [docs/brand-guidelines.md](docs/brand-guidelines.md), [assets/design-tokens.json](assets/design-tokens.json), [assets/design-tokens.css](assets/design-tokens.css), [docs/phase-3a-option-a-design-spec.md](docs/phase-3a-option-a-design-spec.md)  
> **Stack triển khai:** ReactJS + TypeScript + Vite + Tailwind CSS v4 (`@theme inline`) + `lucide-react`

---

## 1. Nguyên tắc Thiết kế (Design Principles)

1. **Hoài niệm tiết chế, không cổ điển rối mắt:** Dùng màu vật liệu bản địa (*Sứ Ngà, Giấy Mộc, Sơn Mài, Xanh Cửa Chớp, Đỏ Son*), đường kẻ mảnh `1px` và khoảng trắng rộng thay vì hoa văn rườm rà, viền cầu kỳ hay hiệu ứng giả cũ.
2. **Biên tập hiện đại (Modern Editorial):** Phân cấp chữ rõ ràng giữa tiêu đề `Lora` và nội dung `Be Vietnam Pro`; ưu tiên bố cục bất đối xứng hợp lý, lưới sạch và nhịp dọc đều đặn.
3. **Bố cục phẳng, trung thực:** Phân tách khu vực bằng nền phụ (`#EFEAE0`) và viền mảnh (`#D9D0C3`) thay vì đổ bóng mờ kiểu SaaS card. Bo góc giữ nhỏ (`4px–6px`) để gợi cảm giác nhãn bao bì cà phê thủ công.
4. **Dễ dùng trên mọi thiết bị:** Mọi vùng bấm đạt tối thiểu `44×44px` trên di động, tương phản chữ đạt WCAG 2.1 AA (`≥ 4.5:1`), hỗ trợ điều hướng bàn phím và tôn trọng `prefers-reduced-motion`.
5. **Chuyển động có mục đích & phản hồi rõ ràng:** Kết hợp phản hồi tương tác mượt mà (Hover Glow + Click Bounce nhẹ trên Header, Ripple dùng chung trên nút CTA, Hero entrance 1 lần, Product image hover zoom, Taste Guide `scaleX` bar và `ScrollReveal` giới hạn 4 khối section lớn có chủ đích); ưu tiên `transform`/`opacity` và luôn tôn trọng `prefers-reduced-motion`.

---

## 2. Kiến trúc Design Tokens 3 Tầng

Toàn bộ màu sắc, cỡ chữ, khoảng cách và bo góc đi qua 3 tầng trong [assets/design-tokens.css](assets/design-tokens.css) (không hardcode mã màu rải rác trong component):

```text
Tầng 1: Primitive  (--tnx-shutter-green: #1F4035)   ← Giá trị gốc
           ↓
Tầng 2: Semantic   (--color-primary: var(--tnx-shutter-green)) ← Vai trò ngữ nghĩa
           ↓
Tầng 3: Component  (--btn-primary-bg: var(--color-primary))    ← Quy ước từng thành phần UI
```

Khi vào Giai đoạn 2 (Tailwind CSS), các biến CSS từ `assets/design-tokens.css` được ánh xạ trực tiếp vào cấu hình theme của Tailwind để dùng tiện lợi như `bg-bg`, `bg-surface`, `text-ink`, `bg-primary`, `border-border`.

---

## 3. Hệ thống Typography

| Vai trò | Token / Font | Desktop | Mobile | Weight | Line-height | Ghi chú |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Hero H1** | `Lora` (`500` + `Italic 500`) | `48px–64px` | `35px` | `500` | `1.1` | Cụm *"một chút thơm."* in nghiêng sắc Đồng cổ `#C4A477` (`7.93:1` AAA trên `#18110E`) |
| **Section H2** | `Lora` | `36px–40px` | `27px–28px` | `500` | `1.18–1.28` | Tiêu đề các chương Trang chủ |
| **Card / Block H3** | `Lora` | `20px` (`1.25rem`) | `18px` (`1.125rem`) | `500` | `1.35` | Tên dòng cà phê |
| **Body Lead** | `Be Vietnam Pro` | `18px` (`1.125rem`) | `16px` (`1rem`) | `400` | `1.65` | Đoạn mở đầu câu chuyện |
| **Body Default** | `Be Vietnam Pro` | `16px` (`1rem`) | `15px` | `400` | `1.65` | Giới hạn rộng `≤ 68ch` |
| **UI / Price / Button** | `Be Vietnam Pro` | `14px–15px` | `14px` | `500–600` | `1.4` | Giá dùng `tabular-nums` |
| **Caption / Meta** | `Be Vietnam Pro` | `12px–13px` | `12px` | `400–500` | `1.4` | Vùng trồng, mức rang, lỗi form |

---

## 4. Hệ thống Khoảng cách & Bố cục (Spacing & Layout)

### 4.1. Nhịp khoảng cách chuẩn 4px
* **Trong component nhỏ** (nút, badge, icon + chữ): `8px` – `12px` (`space-2`, `space-3`).
* **Padding thẻ / form**: `20px` – `24px` (`space-5`, `space-6`).
* **Khoảng cách giữa các card (Grid gutter)**: `24px` trên Desktop, `16px` trên Mobile.
* **Khoảng cách giữa các section lớn**: `80px` trên Desktop (`--layout-section-y`), `48px` trên Mobile.

### 4.2. Responsive Breakpoints & Grid

| Thiết bị | Breakpoint | Chiều rộng Container | Lề ngang (Padding X) | Lưới sản phẩm |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile** | `< 640px` | `100%` | `16px` | 1 cột (hoặc 2 cột gọn ở trang Cửa hàng) |
| **Tablet** | `640px – 1023px` | `100%` | `24px` | 2 cột |
| **Desktop** | `≥ 1024px` | `max-width: 1280px` | `32px` | 3 cột (Storefront) / 4 cột (khi không có sidebar lọc) |

### 4.3. Nhịp bố cục Trang chủ (Dark Cinematic Luxury — 6 chương xen kẽ Tối/Sáng)

```text
┌──────────────────────────────────────────────────────────┐
│ Scroll Progress (2px Đồng cổ #C4A477 → #E6CFA7)          │
│ Header (76px, nền #18110E/85→95, Logo sáng, Hover Glow)  │
│ [Logo]  Sản phẩm · Câu chuyện · Vùng trồng · Chọn gu · LH│
│                [Bản demo] [Tìm] [Tài khoản] [Giỏ(n)]     │
├──────────────────────────────────────────────────────────┤
│ 1. CINEMATIC HERO (#18110E, full-bleed)                  │
│  Trái (căn container 1280px): Slogan + 2 CTA Ripple      │
│  Phải (66%): Ảnh phin ánh vàng ấm + Parallax nhẹ Desktop │
├──────────────────────────────────────────────────────────┤
│ 2. SẢN PHẨM NỔI BẬT (Kem cổ điển #FAF7F2, lưới 4 cột)    │
│  Bộ lọc duy nhất + 4 ảnh hạt thật đồng bộ 4:5 nhẹ khung  │
├──────────────────────────────────────────────────────────┤
│ 3. CÂU CHUYỆN THƯƠNG HIỆU (Xanh rừng #1F4035, 7/5)       │
│  Ảnh lớn Image Reveal + trích dẫn biên tập + 3 giá trị   │
├──────────────────────────────────────────────────────────┤
│ 4. BỐN VÙNG TRỒNG (Be ấm #EFEAE0, Origin Atlas 5/7)      │
│  4 tab bàn phím + ảnh cảnh quan địa phương thật 16:10    │
├──────────────────────────────────────────────────────────┤
│ 5. CHỌN GU CÀ PHÊ (Nâu Espresso #231A15, Tasting Sheet)  │
│  4 biểu tượng dụng cụ pha + thanh vị Đồng cổ #C4A477     │
├──────────────────────────────────────────────────────────┤
│ 6. FOOTER (Espresso đậm #18110E, 4 cột, viền Đồng cổ)    │
└──────────────────────────────────────────────────────────┘
```

---

## 5. Đặc tả Thành phần Giao diện Dùng chung (Core Components)

### 5.1. Button (Nút bấm)
Bo góc `4px` (`--btn-radius`), chiều cao chuẩn `44px` (đạt vùng chạm mobile), chữ `Be Vietnam Pro` Medium `14px–15px`, không viết hoa toàn bộ trừ khi thật cần.

| Biến thể | Nền | Chữ | Viền | Mục đích |
| :--- | :--- | :--- | :--- | :--- |
| **Primary** | `#1F4035` *(hover `#2B594A`)* | `#FAF7F2` | Không | Hành động chính trên nền sáng (*Thêm vào giỏ, Đặt hàng*) |
| **Ivory** *(GĐ 3B)* | `#FAF7F2` *(hover `#EFEAE0`)* | `#231A15` | Không | Hành động chính trên nền tối (*Hero, Quầy Chọn gu*) |
| **Outline Dark** *(GĐ 3B)* | `#FAF7F2` 5% *(hover `#C4A477` 15%)* | `#FAF7F2` | `1px #C4A477` 36% | Hành động phụ trên nền tối (*Hero, Câu chuyện Xanh rừng*) |
| **Secondary** | `#EFEAE0` *(hover `#E6DFD3`)* | `#231A15` | `1px #8A7D70` | Hành động phụ (*Xem thêm, Quay lại*) |
| **Outline** | Trong suốt *(hover `#EFEAE0`)* | `#231A15` | `1px #8A7D70` | Nút lọc, chọn quy cách, hủy thao tác |
| **Ghost** | Trong suốt *(hover `#EFEAE0`)* | `#231A15` | Không | Nút đóng modal, liên kết phụ |

* **Chuyển động 3D & Tương tác nâng cao (Giai đoạn 3E.2 — Thuần CSS + React, không WebGL):**
  * **Luxury 3D Button (`Button.tsx`):** Độ dày gờ vật lý `--btn-depth: 2.5px`, ánh sáng cạnh trên, hover nâng `-2px`, lún nhấn vật lý kết hợp Ripple theo tọa độ click/bàn phím.
  * **3D Tilt Product Card (`useTilt.ts`, `ProductCard.tsx`):** `perspective(1050px)`, `preserve-3d` 3 tầng độ sâu, góc nghiêng tối đa `6°` kèm ánh sáng Đồng cổ theo con trỏ chuột qua `requestAnimationFrame` (tự tắt trên cảm ứng & `prefers-reduced-motion`).
  * **Cinematic Multi-layer Parallax (`HeroSection.tsx`):** 3 lớp chiều sâu độc lập (ảnh phin, ánh sáng vàng ấm, tiền cảnh chữ khóa `≤ 3.5px`), tự dừng khi khuất viewport hoặc ẩn tab.
  * **Ghi chú loại bỏ WebGL:** Mô hình Phin 3D bằng Three.js đã được thử nghiệm thực tế và loại bỏ để tránh giật lag/mất WebGL context trên laptop phổ thông, bảo đảm hiệu suất ổn định cho toàn bộ website. Chi tiết xem tại [docs/architecture-3d-motion.md](docs/architecture-3d-motion.md).

* **Trạng thái bắt buộc:** `default`, `hover`, `active`, `focus-visible` (viền vòng `2px solid #1F4035`, `outline-offset: 2px`), `disabled` (`opacity: 0.45`, `cursor: not-allowed`), `loading` (hiển thị spinner mảnh + khóa bấm).

### 5.2. Input, Select & Form Controls
* Chiều cao chuẩn `44px`, nền `#FFFFFF`, viền `1px solid #D9D0C3`, bo góc `4px`.
* **Label luôn hiển thị cố định phía trên ô nhập** (không dùng placeholder thay label).
* **Focus:** Đổi viền sang `#1F4035` và ring nhẹ `rgb(31 64 53 / 0.16)`.
* **Lỗi nhập liệu (Error):** Viền `#9E2A2B`, dòng thông báo lỗi hiển thị ngay dưới ô nhập bằng chữ `13px` màu `#9E2A2B` kèm icon nhỏ (không chỉ dựa vào màu sắc).

### 5.3. Product Card (Thẻ sản phẩm Cà phê)
Thiết kế tinh giản theo tỷ lệ biên tập:
* **Khung ảnh:** Tỉ lệ cố định `4:5`, bo góc `6px`, nền chờ `#EFEAE0`. Góc trên trái chỉ đặt tối đa 1 nhãn nhỏ khi cần (*"Mẻ rang mới"* hoặc *"Tạm hết hàng"*).
* **Thông tin bên dưới ảnh (căn trái):**
  1. Dòng meta ngắn (`13px`, `#5B4B42`): *Vùng trồng • Mức rang* (VD: `Cầu Đất • Rang vừa`).
  2. Tên sản phẩm (`Lora`, `20px`, `#231A15`, tối đa 2 dòng).
  3. Nốt hương ngắn gọn (`13px`, `#5B4B42`, VD: `Cam chín, mật mía, sô-cô-la`).
  4. Giá khởi điểm (`15px`, SemiBold, `tabular-nums`, VD: `Từ 165.000₫`).
* **Trạng thái Hết hàng trên Card:** Nhãn `"Tạm hết hàng"` nền `#231A15` chữ `#FAF7F2`, ảnh giảm nhẹ độ bão hòa/opacity (`0.72`), vẫn cho click vào xem mô tả.

### 5.4. Thành phần Đặc thù Cà phê (Coffee Domain Components)
1. **Variant Selector (Chọn trọng lượng — 250g / 500g / 1kg):**
   * Dạng nhóm nút chọn (`radiogroup`) có viền `1px`, trạng thái đang chọn có viền `1.5px #1F4035` + nền `#E6EEEA`.
   * Quy cách hết hàng hiển thị gạch chéo/mờ kèm chữ `"Hết hàng"` và `disabled`.
2. **Grind Selector (Chọn kiểu xay):**
   * 4 tùy chọn rõ ràng: **Nguyên hạt** · **Xay Phin** · **Xay Pha Máy (Espresso)** · **Xay Pour-over / Cold Brew**.
   * Có dòng giải thích ngắn `13px` bên dưới giúp người mới không chọn nhầm độ xay.
3. **Flavor Profile Bar (Thanh Hồ sơ Hương vị):**
   * Hiển thị 3 thang đo đơn giản (mức `1` đến `5` bằng 5 đoạn thanh ngang sắc nét màu `#8A6534` / `#1F4035` trên nền `#E6DFD3`): **Độ chua** · **Độ đắng** · **Độ đậm (Body)**.
   * Kèm `aria-label` đầy đủ cho trình đọc màn hình (VD: `"Độ chua: 3 trên 5"`).

### 5.5. Badge & Order Status Tags
Bo góc `2px` (`--badge-radius`), chữ `12px` Medium, padding `2px 8px`. Không dùng màu chói neon:
* `Chờ xác nhận`: chữ `#8F5408`, nền `#FBF3E4`
* `Đang rang & đóng gói`: chữ `#8A6534`, nền `#F4EDE2`
* `Đang giao`: chữ `#2B4C6F`, nền `#EDF2F7`
* `Hoàn thành`: chữ `#275D38`, nền `#EBF3ED`
* `Đã hủy`: chữ `#9E2A2B`, nền `#FBECEB`
* `Tạm hết hàng`: chữ `#FAF7F2`, nền `#231A15`

### 5.6. Header, Footer & Cart Page
* **Header:** Sticky nền tối Espresso Đậm (`#18110E/85` → `#18110E/95` khi cuộn với Scroll Morph nhẹ), cao `76px` (`64px` mobile), viền đáy Đồng cổ mờ. Menu 5 mục rõ ràng (*Sản phẩm, Câu chuyện, Vùng trồng, Chọn gu, Liên hệ*) kèm Hover Glow & Click Bounce, nhãn *Bản demo*, Tìm kiếm, Tài khoản (vào Mobile Menu ở `< 390px` để tránh tràn ngang `320px`) và Giỏ hàng đồng bộ bộ đếm.
* **Footer:** Nền `#18110E`, chữ `#FAF7F2` / `#CFC6BB`, viền Đồng cổ mờ. Gồm 4 cột gọn: Thương hiệu & Slogan — Điều hướng — Hỗ trợ & Chính sách (bao gồm `/image-sources`) — Thông tin liên hệ trung thực.

---

## 6. Quy chuẩn 4 Trạng thái Giao diện Bắt buộc

| Trạng thái | Cách thể hiện chuẩn | Mục tiêu UX |
| :--- | :--- | :--- |
| **Loading** | Khối Skeleton màu `#E6DFD3` với chuyển động pulse nhẹ, khớp chính xác tỉ lệ ảnh `4:5` và số dòng text | Không gây nhảy bố cục (CLS ≈ 0) |
| **Error** | Khối thông báo nền `#FBECEB`, viền trái `3px solid #9E2A2B`, mô tả lỗi dễ hiểu + nút **"Thử lại"** | Người dùng biết chính xác chuyện gì xảy ra và làm gì tiếp |
| **Empty** | Biểu tượng nét mảnh `1.5px` (`lucide-react`), 1 câu giải thích ngắn + 1 nút CTA rõ ràng (*"Xóa bộ lọc"* / *"Khám phá cà phê"*) | Không để màn hình trắng cụt lủn |
| **Out of Stock** | Nhãn `"Tạm hết hàng"` rõ ràng, vô hiệu hóa nút `"Thêm vào giỏ"` của biến thể hết, hiển thị ghi chú ngắn gọn | Minh bạch tồn kho, tránh khách bấm lỗi |

---

## 7. Checklist Accessibility & Biểu tượng (Icons)

* **Bộ icon duy nhất:** `lucide-react` (nét mảnh đồng nhất `strokeWidth={1.5}`, kích thước chuẩn `16px / 20px / 24px`). **Không dùng emoji làm icon điều hướng hoặc trạng thái hệ thống.**
* Icon trang trí cạnh chữ luôn đặt `aria-hidden="true"`; nút chỉ có icon (VD: nút Giỏ hàng, Đóng modal) bắt buộc có `aria-label` bằng tiếng Việt rõ ràng.
* Hỗ trợ đầy đủ điều hướng bằng phím `Tab`, `Enter`, `Escape` (đóng modal/drawer) và hiển thị `:focus-visible` rõ nét.
* Mọi ảnh sản phẩm đều có thuộc tính `alt` mô tả đúng sản phẩm; ảnh trang trí dùng `alt=""`.
* Tôn trọng `@media (prefers-reduced-motion: reduce)` — tắt chuyển động mượt khi người dùng yêu cầu.
