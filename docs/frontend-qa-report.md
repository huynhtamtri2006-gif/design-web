# Báo cáo Nghiệm thu Chất lượng Frontend (QA Report) — TIỆM NGÀY XƯA

> **Giai đoạn:** 3E.3 — Final Frontend Quality Assurance & Frontend Freeze  
> **Ngày lập báo cáo:** 25/12/2026  
> **Nhánh kiểm thử:** `test/phase-3e-3-frontend-qa` (đồng bộ từ `main` `6113f68` + tích hợp câu chuyện thương hiệu mới `af51202`)  
> **Nguyên tắc báo cáo:** Phân biệt minh bạch giữa **Build**, **Kiểm thử tĩnh & logic tự động**, **Render SSR 17 route** và **Kiểm thử trực quan trên trình duyệt thật** (không tự tạo điểm Lighthouse/LCP/CLS/INP hay tuyên bố đạt chuẩn WCAG AA toàn diện khi chưa đo trực tiếp trên trình duyệt).

---

## 1. Bảng Tổng hợp Hạng mục Kiểm thử

| Nhóm kiểm thử | Hạng mục cụ thể | Phương pháp kiểm tra | Kết quả | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| **Build & TS** | `tsc -b && vite build` | Tự động (`npm run build`) | **PASS** | `0` lỗi TypeScript, `0` cảnh báo chunk `> 500 kB`, thời gian `2.21s` |
| **Router & Splitting** | 1 Root `<BrowserRouter>` duy nhất tại `main.tsx`, `13` route `React.lazy`, `RouteErrorBoundary` + `Suspense` | Tự động (`npm run test:qa`) | **PASS** | Không còn lỗi Duplicate Router; Header/Footer/CartContext không bị remount |
| **SSR Direct Load** | Render trực tiếp 17 URL (tất cả trang + URL query + slug 404 + mã đơn 404 + route 404) | Tự động (`renderToString` trong `qa-verify.mjs`) | **PASS** | `17/17` route render HTML hợp lệ, không crash runtime |
| **Catalog & URL Query** | Lọc 6 tiêu chí tách biệt, tìm kiếm, sắp xếp giá, parse/serialize URL query, tham số không hợp lệ | Tự động (`qa-verify.mjs`) | **PASS** | Đã xác minh lọc kết hợp + bỏ qua tham số sai (`invalidParams`) |
| **Cart & localStorage** | Thêm, cộng dồn cùng SKU+độ xay, tách dòng khác độ xay, chặn vượt tồn kho chéo độ xay, chặn hết hàng, phục hồi JSON hỏng | Tự động (`qa-verify.mjs`) | **PASS** | Tổng tiền & số lượng khớp `productService`; phục hồi an toàn khi `localStorage` lỗi |
| **Checkout COD** | Validation bắt buộc/SĐT/email + `firstErrorField`, chặn giỏ trống, tạo mã đơn COD, **`0` PII trong `localStorage`** | Tự động (`qa-verify.mjs`) | **PASS** | Không lưu tên/SĐT/email/địa chỉ vào `tnx_demo_orders_v1` |
| **Account & Support** | Lịch sử đơn, tìm mã đơn, lọc/sắp xếp, xóa lịch sử giữ nguyên giỏ hàng, `/login`/`/register`/`/contact` khóa gửi | Tự động (`qa-verify.mjs`) + rà mã | **PASS** | Không fake auth, không fake gửi liên hệ |
| **Assets & Không WebGL** | `10/10` ảnh WebP trong `public/` & `dist/`, `0` tham chiếu `.jpg`/`.png`, `0` tham chiếu `three`/WebGL | Tự động (`qa-verify.mjs`) | **PASS** | `frontend/package.json` chỉ còn 4 gói runtime chuẩn |
| **Code Quality** | `0` hex hardcode trong `.tsx`, `0` TypeScript `any`, `0` từ ngữ kỹ thuật lọt ra UI | Tự động (`qa-verify.mjs`) | **PASS** | Toàn bộ màu đi qua Design Tokens 3 tầng |
| **Brand Copy** | Câu chuyện *"Hương thơm của những ngày xưa"*, *"Có những hương thơm đưa ta trở về."*, *"Từ những điều giản dị"*, ghi chú dự án gọn cuối `/about` | Tự động + rà soát thủ công | **PASS** | Đồng bộ giữa `/`, `/about` và `docs/brand-guidelines.md` |
| **Responsive & A11y (Mã nguồn)** | Sửa tràn Header `320px`, thêm Focus Trap cho Drawer lọc mobile, nâng nút xóa tìm kiếm lên `44×44px`, `overflow-x: clip` | Rà soát mã nguồn + chỉnh sửa | **FIXED** | Đã khắc phục 5 lỗi thực tế nêu ở Mục 2 |
| **Responsive trực quan (`320–1920px`) & Zoom 200%** | Kiểm tra hiển thị thực tế trên Chrome tại `320 / 375 / 390 / 768 / 1024 / 1366 / 1440 / 1920px` | Trình duyệt thật | **NOT TESTED** | Playwright chưa cài (`false`) và Chrome chưa bật Remote Debugging — xem Checklist thủ công ở Mục 6 |
| **Lighthouse / Web Vitals (LCP, CLS, INP)** | Đo trực tiếp trên Chrome DevTools / Lighthouse | Trình duyệt thật | **NOT TESTED** | Không ước lượng điểm số chưa đo thực tế |
| **Keyboard E2E & Screen Reader thực tế** | Test `Tab`, `Shift+Tab`, `Enter`, `Escape`, Focus Trap và `prefers-reduced-motion` trên trình duyệt thật | Trình duyệt thật | **NOT TESTED** | Đã triển khai đủ cơ chế trong mã nguồn; cần xác nhận nhanh trên Chrome |

---

## 2. Danh sách Lỗi Phát hiện & Đã Khắc phục ở Giai đoạn 3E.3

| Mã | Mức độ | Vấn đề phát hiện | Phương án khắc phục | Tệp chỉnh sửa |
| :--- | :--- | :--- | :--- | :--- |
| **QA-1** | **Cao (High)** | Header có nguy cơ tràn ngang ở màn hình mobile nhỏ **`320px`** do `BrandLogo` (`~216px`) + 4 nút hành động (`~208px`) vượt chiều rộng khung nhìn. | Thu gọn hợp lý cỡ logo & giãn cách trên `< 375px` (`BrandLogo.tsx`); trên `< 390px` ẩn nút icon Tài khoản trùng lặp trên thanh Header (vì **Tài khoản đã nằm ngay trong Mobile Menu**) và thu gọn padding nút Giỏ hàng, vẫn giữ vùng chạm `≥ 44×44px`. | `frontend/src/components/ui/BrandLogo.tsx`, `frontend/src/components/layout/SiteHeader.tsx` |
| **QA-2** | **Trung bình** | Ngăn kéo bộ lọc mobile ở `/products` (`role="dialog" aria-modal="true"`) chưa tự chuyển focus vào bên trong khi mở và chưa có **Focus Trap** (`Tab` / `Shift+Tab`), khiến bàn phím có thể nhảy ra nền phía sau. | Bổ sung `drawerPanelRef` và `drawerCloseBtnRef`: tự focus nút đóng khi mở dialog và khóa vòng `Tab` / `Shift+Tab` trong ngăn kéo, vẫn giữ `Escape` trả focus về nút mở. | `frontend/src/pages/ProductsPage.tsx` |
| **QA-3** | **Trung bình** | Nút `X` xóa từ khóa tìm kiếm trong `/products` và `/account` có kích thước `36×36px` (`h-9 w-9`) trên mobile, nhỏ hơn chuẩn `44×44px`. | Nâng lên `h-11 w-11` (`44×44px`) trên mobile/tablet và giữ `lg:h-9 lg:w-9` trên desktop. | `frontend/src/pages/ProductsPage.tsx`, `frontend/src/pages/AccountPage.tsx` |
| **QA-4** | **Trung bình** | Thẻ `body` chưa có `overflow-x: clip` để ngăn thanh cuộn ngang phát sinh bởi hiệu ứng 3D Tilt hoặc chuyển động sub-pixel mà không phá vỡ `position: sticky`. | Thêm `overflow-x: clip;` vào `body` trong `index.css`. | `frontend/src/styles/index.css` |
| **QA-5** | **Thấp** | Mục `5.6` của `DESIGN_SYSTEM.md` vẫn ghi mô tả cũ của GĐ 2 (Header nền `#FAF7F2`, Footer 3 cột `#231A15`), lệch với thiết kế Dark Cinematic Luxury hiện hành. | Đồng bộ Mục `5.6` theo Header/Footer Espresso Đậm `#18110E` 4 cột thực tế. | `DESIGN_SYSTEM.md` |
| **QA-6** | **Thấp (Git)** | Commit tinh chỉnh câu chuyện thương hiệu (`fa3105e`) được tạo trên nhánh 3E.2 sau thời điểm PR #2 (`6113f68`) đã merge vào `main`. | Cherry-pick sạch `fa3105e` (`af51202`) sang nhánh `test/phase-3e-3-frontend-qa` để bản QA & PR chốt Frontend bao gồm đầy đủ câu chuyện *"Hương thơm của những ngày xưa"*. | `AboutPage.tsx`, `BrandStorySection.tsx`, `docs/brand-guidelines.md` |

---

## 3. So sánh Dung lượng Bundle thực tế

| Tài nguyên | Mốc cuối GĐ 3E.2 (sau gỡ WebGL) | Sau QA GĐ 3E.3 | Chênh lệch |
| :--- | ---: | ---: | :--- |
| **Chunk JS tải ban đầu (`index-*.js`)** | `367.88 kB` (`111.94 kB` gzip) | **`368.21 kB`** (**`112.07 kB`** gzip) | `+0.33 kB` raw (`+0.13 kB` gzip) cho Focus Trap & fix `320px` |
| **CSS biên dịch (`index-*.css`)** | `79.67 kB` (`13.71 kB` gzip) | **`80.59 kB`** (**`13.87 kB`** gzip) | `+0.92 kB` raw (`+0.16 kB` gzip) |
| **Chunk 3D / WebGL** | `0 kB` | **`0 kB`** | Đã loại bỏ hoàn toàn |
| **Cảnh báo Vite `> 500 kB`** | Không | **Không** | `13` route phụ tách chunk `5.09 kB – 21.69 kB` |

---

## 4. Rà soát & Phân loại Backlog `N8–N16`

| ID | Nội dung | Phân loại | Ghi chú |
| :--- | :--- | :--- | :--- |
| **N9, N10, N12, N15** | Bộ lọc tách biệt, 404 `/products/:slug`, `try/catch` hash, chỉ mục tìm kiếm & liên kết vùng trồng | **Đã giải quyết** | Hoàn tất từ GĐ 2.2A *(scroll-spy Header là cải tiến nhỏ tùy chọn để sau)* |
| **N11, N13, N14** | Mật độ thẻ sản phẩm, `FlavorProfileBar role="meter"`, đồng bộ token & motion | **Đã giải quyết** | Hoàn tất từ GĐ 3B |
| **N16** | Tách mã route bằng `React.lazy` + `Suspense` + `RouteErrorBoundary` | **Đã giải quyết** | Hoàn tất từ GĐ 3D (`524.67 kB → 368.21 kB`) |
| **N8** | Thay ảnh sản phẩm Wikimedia & ảnh biên tập AI demo bằng ảnh chụp studio thật của thương hiệu | **Để lại cho giai đoạn vận hành thương mại** | Đã đồng bộ khung `4:5`, tông màu và ghi công đầy đủ giấy phép CC BY / CC BY-SA |

---

## 5. Bộ Kiểm thử Hồi quy Tái sử dụng

Đã lưu cố định bộ kiểm thử tự động (0 thư viện cài thêm) tại `frontend/scripts/qa-verify.mjs`. Bất cứ khi nào chỉnh sửa mã nguồn Frontend, chạy một lệnh duy nhất:

```powershell
npm --prefix frontend run build
npm --prefix frontend run test:qa
```

*(Nếu ở giai đoạn sau bạn muốn bổ sung kiểm thử trình duyệt tự động đầu-cuối, có thể cân nhắc cài đặt `@playwright/test` làm devDependency — hiện tại chưa cài để giữ gọn `package.json` theo đúng yêu cầu.)*

---

## 6. Checklist Kiểm thử Thủ công trên Trình duyệt (Cho chủ dự án xác nhận trước khi Merge)

Vì môi trường chưa bật Chrome Remote Debugging và chưa cài Playwright, vui lòng mở `npm --prefix frontend run dev` và kiểm tra nhanh 7 mục sau (~5 phút):

- [ ] **Responsive `320px` & `375px` (DevTools Device Mode):** Header không tràn ngang, mở Mobile Menu thấy mục *Tài khoản*, Hero chữ dễ đọc, không xuất hiện thanh cuộn ngang trên `/`, `/products`, `/cart`, `/checkout`, `/about`.
- [ ] **Desktop `1440px` & Zoom 200% (`Ctrl + +`):** Bố cục không chồng lấn, các nút vẫn bấm được bình thường.
- [ ] **Hiệu ứng A, B, C:** Rê chuột thẻ cà phê thấy nghiêng 3D nhẹ + ánh sáng Đồng cổ, di chuyển chuột trên Hero thấy Parallax mượt không hở mép, bấm nút CTA thấy độ lún `2.5px` + Ripple đúng vị trí click.
- [ ] **Bàn phím & Focus Trap:** Nhấn `Tab` từ đầu trang thấy nút *Chuyển đến nội dung chính*; ở `/products` màn hình mobile mở ngăn kéo *Bộ lọc* rồi nhấn `Tab`/`Shift+Tab` (focus giữ trong ngăn kéo) và nhấn `Escape` (đóng & trả focus về nút *Bộ lọc*).
- [ ] **Luồng mua hàng mô phỏng:** Thêm sản phẩm vào giỏ từ `/products/:slug` → tăng/giảm số lượng ở `/cart` → điền dữ liệu mẫu ở `/checkout` → tạo đơn thành công sang `/order-confirmation/:code` → kiểm tra `/account` có lịch sử đơn và DevTools `Application → Local Storage` **không chứa** họ tên/SĐT/email/địa chỉ.
- [ ] **Reduced Motion:** Bật `Emulate CSS media feature prefers-reduced-motion: reduce` trong DevTools Rendering → xác nhận 3D Tilt, Parallax và chuyển động tự dừng êm ái.
- [ ] **Console & Network:** Không có lỗi đỏ Console, ảnh WebP tải đầy đủ, chuyển sang `/products` hay `/about` chỉ tải đúng chunk JS của trang đó.

---

## 7. Kết luận Nghiệm thu Frontend

* **Đánh giá:** **ĐỦ ĐIỀU KIỆN CHỐT FRONTEND CÓ ĐIỀU KIỆN (Conditional Frontend Freeze).**
* **Cơ sở:** Toàn bộ build production (`0` lỗi, `0` cảnh báo), kiểm thử tĩnh (`0` hex hardcode, `0` `any`, `0` WebGL dư), kiến trúc `1` Root Router + `13` lazy routes, render SSR `17/17` route và toàn bộ logic nghiệp vụ Catalog/Cart/Checkout/Account đều **PASS**; các lỗi thực tế phát hiện ở `320px` và Focus Trap đã được khắc phục.
* **Điều kiện hoàn tất Freeze:** Chủ dự án hoàn tất checklist 5 phút trên Chrome thật (Mục 6), xác nhận không phát sinh lỗi hiển thị và duyệt merge nhánh `test/phase-3e-3-frontend-qa` vào `main` trước khi khởi động **Giai đoạn 4 — Backend FastAPI & PostgreSQL**.
