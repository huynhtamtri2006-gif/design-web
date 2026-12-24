# AGENTS.md — Quy tắc Phát triển Dự án TIỆM NGÀY XƯA

> Tài liệu này quy định các nguyên tắc bắt buộc về **thương hiệu, thiết kế, kiến trúc và lập trình** cho mọi cộng tác viên và AI Agent khi làm việc trong repository **DESIGN WEB COFFEE**.

---

## 1. Tổng quan Dự án

* **Tên thương hiệu:** TIỆM NGÀY XƯA (*Tiem Ngay Xua Coffee*)
* **Slogan:** *"Một chút xưa, một chút thơm."*
* **Định vị thẩm mỹ:** Vietnamese Nostalgia kết hợp Modern Editorial (hoài cổ tiết chế, mộc mạc, ấm áp nhưng hiện đại, gọn gàng và chuyên nghiệp).
* **Phạm vi sản phẩm MVP:** Chỉ tập trung **cà phê hạt nguyên chất (Whole Bean)** và **cà phê rang xay (Ground Coffee)** theo các kiểu pha phổ biến (*Phin, Espresso, Pour-over, Cold Brew*).
* **Không làm trong MVP:** Thanh toán cổng trực tuyến thật, AI/Machine Learning, đa chi nhánh, chat realtime, các danh mục ngoài cà phê hạt/rang xay.

### Công nghệ cố định
* **Frontend:** ReactJS, TypeScript, Vite, Tailwind CSS
* **Backend:** Python FastAPI
* **Database:** PostgreSQL *(chỉ thiết lập từ Giai đoạn 4)*
* **Quản lý mã nguồn:** Git & GitHub

---

## 2. Lộ trình 7 Giai đoạn & Kỷ luật Phạm vi

Thực hiện đúng thứ tự và **chỉ chuyển giai đoạn sau khi hoàn thành và được xác nhận**:

1. **Giai đoạn 1:** Nhận diện thương hiệu & Design System (`docs/brand-guidelines.md`, `DESIGN_SYSTEM.md`, `assets/design-tokens.*`, `assets/brand/*`, `AGENTS.md`).
2. **Giai đoạn 2:** Frontend Storefront với dữ liệu mẫu (Mock Data chuẩn TypeScript qua lớp `services/`).
3. **Giai đoạn 3:** Kiểm tra & tinh chỉnh UI/UX (Responsive, Accessibility, 4 trạng thái UI).
4. **Giai đoạn 4:** Backend (FastAPI) & thiết lập PostgreSQL (ORM, Migration, Seed, REST API).
5. **Giai đoạn 5:** Kết nối Frontend với Backend API (thay Mock Data bằng API thật).
6. **Giai đoạn 6:** Admin Dashboard (`/admin` quản lý sản phẩm, tồn kho, đơn hàng).
7. **Giai đoạn 7:** Kiểm thử & Triển khai (Deploy).

---

## 3. Tài liệu Nguồn & Agent Skills Bắt buộc

Trước khi thiết kế hoặc viết code giao diện, **luôn đọc và tuân thủ**:
* [docs/brand-guidelines.md](docs/brand-guidelines.md) — Bản sắc, giọng văn, bảng màu, logo, định hướng ảnh.
* [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — Layout, typography, đặc tả component và trạng thái UI.
* [assets/design-tokens.css](assets/design-tokens.css) & [assets/design-tokens.json](assets/design-tokens.json) — Biến thiết kế 3 tầng (`primitive → semantic → component`).

Ưu tiên sử dụng đúng 5 Agent Skills đã có trong `.agents/skills/`:
* `brand` · `design-system` · `frontend-design` · `ui-ux-pro-max` · `ui-styling`.

---

## 4. Nguyên tắc Thương hiệu & Nội dung (Bắt buộc)

* **Trung thực tuyệt đối (Anti-Fake Policy):**
  * **KHÔNG** bịa đặt lịch sử thương hiệu (VD: *"Từ năm 19xx"*, *"3 đời làm cà phê"*).
  * **KHÔNG** hiển thị số liệu giả (*"10.000+ khách hàng"*, *"99% hài lòng"*).
  * **KHÔNG** tạo đánh giá/bình luận khách hàng giả trong giao diện.
  * **KHÔNG** dùng hình ảnh sai lệch hoặc mang phong cách cổ điển rườm rà, rối mắt.
* **Tránh phong cách web AI đại trà:**
  * Không hardcode màu ngoài bảng màu chuẩn; giữ tỷ lệ màu tiết chế (70% nền sáng `#FAF7F2`/`#EFEAE0`, 20% chữ nâu trầm `#231A15`, 8% Xanh Cửa Chớp `#1F4035`, ≤ 2% Đỏ Son `#8E2E24`).
  * Không lạm dụng chữ ALL-CAPS nhỏ phía trên mọi tiêu đề, không gắn `→` vào mọi nút bấm, không bo góc lớn/đổ bóng mờ đồng loạt kiểu SaaS template.
  * Không dùng emoji làm icon hệ thống — dùng thống nhất `lucide-react` nét mảnh `1.5px`.
* **Ngôn ngữ hiển thị:** Tiếng Việt tự nhiên, rõ ràng, ngắn gọn, có dấu chuẩn. Giá tiền hiển thị thống nhất theo định dạng Việt Nam (VD: `185.000₫` với `tabular-nums`).

---

## 5. Tư duy Lập trình Tinh gọn (Lean Engineering)

* **Không viết code dư thừa, không over-engineering:**
  * Ưu tiên giải pháp đơn giản, dễ đọc, dễ hiểu cho người mới học web và dễ bảo trì lâu dài.
  * Không tạo các tầng trừu tượng không cần thiết (không Repository/Factory/DI container phức tạp, không Microservices, không GraphQL, không Redux).
* **Kiểm soát thư viện chặt chẽ:**
  * Không cài thêm thư viện khi tính năng có thể giải quyết gọn bằng công cụ sẵn có (React Context, Fetch/Axios đơn giản, Tailwind CSS, FastAPI + SQLAlchemy + Pydantic).
  * Mọi thư viện cài thêm phải có lý do rõ ràng và phục vụ trực tiếp cho giai đoạn hiện tại.
* **Sẵn sàng nối API không phải viết lại UI:**
  * Ở Giai đoạn 2, mọi dữ liệu mẫu (mock data) phải đi qua lớp `frontend/src/services/` và dùng chung TypeScript interfaces khớp với cấu trúc dữ liệu của Backend (tách rõ `Product` và `ProductVariant` để quản lý giá/tồn kho theo trọng lượng `250g/500g/1kg`).

---

## 6. Quy chuẩn Frontend (UI/UX, Responsive & Accessibility)

* **Đủ 4 trạng thái UI ở mọi luồng dữ liệu:**
  1. `Loading` (Skeleton khớp layout, khóa nút khi submit).
  2. `Error` (thông báo tiếng Việt rõ ràng + nút *"Thử lại"*).
  3. `Empty` (thông điệp nhẹ nhàng + nút hành động tiếp theo).
  4. `Out of Stock` (nhãn *"Tạm hết hàng"*, khóa chọn biến thể hết hàng).
* **Đầy đủ các trang hỗ trợ người dùng:** Trang Liên hệ (`/contact`), Chính sách giao hàng (`/policies/shipping`), Chính sách đổi trả (`/policies/returns`), và trang `404`.
* **Responsive & Accessibility (WCAG 2.1 AA):**
  * Kiểm tra hiển thị ở `375px` (Mobile), `768px` (Tablet) và `1280px+` (Desktop).
  * Độ tương phản chữ đạt tối thiểu `4.5:1`; vùng chạm nút/liên kết tối thiểu `44×44px` trên di động.
  * Mọi ô input có `<label>` rõ ràng, báo lỗi cụ thể ngay dưới ô; icon trang trí dùng `aria-hidden="true"`, nút chỉ có icon có `aria-label` tiếng Việt; tôn trọng `prefers-reduced-motion`.
* **TypeScript nghiêm ngặt:** Tránh dùng `any`; định nghĩa rõ kiểu dữ liệu cho props, state, API request/response.

---

## 7. Quy chuẩn Backend, Database & Bảo mật (Từ Giai đoạn 4)

* **Cấu trúc Backend 3 lớp rõ ràng:** `routers/` (HTTP + Pydantic validation) → `services/` (nghiệp vụ) → `models/` (SQLAlchemy ORM).
* **Thiết kế dữ liệu sẵn sàng cho Data Science (nhưng chưa code AI ở MVP):**
  * Lưu cấu trúc sạch cho thuộc tính cà phê (`origin`, `bean_type`, `process_method`, `roast_level`, `acidity_score`, `bitterness_score`, `body_score`, `flavor_notes`) và lưu `snapshot` tên/giá/quy cách trong `order_items`.
* **Bảo mật bắt buộc (không thỏa hiệp):**
  * Luôn băm mật khẩu bằng `bcrypt` hoặc `argon2`; tuyệt đối không lưu hoặc log mật khẩu gốc.
  * Dùng JWT có thời hạn hợp lý; xác thực và kiểm tra quyền `admin` bắt buộc ở Backend cho mọi endpoint `/admin/*`.
  * Dùng ORM SQLAlchemy (parameterized queries) để chống SQL Injection; validate toàn bộ dữ liệu đầu vào bằng Pydantic.
  * Khi tạo đơn hàng, luôn tính tổng tiền từ giá trong Database (không tin giá từ client) và kiểm tra/trừ tồn kho trong **Database Transaction** để chống bán âm kho.
  * Cấu hình CORS rõ nguồn gốc cho phép; không bao giờ commit file `.env`, mật khẩu hoặc secret key lên Git.

---

## 8. Quy chuẩn Git & Quy trình Làm việc

* Tạo branch rõ nghĩa theo từng giai đoạn/tính năng (VD: `feat/brand-design-system`, `feat/frontend-storefront`, `feat/backend-core`).
* Commit ngắn gọn, rõ mục đích theo quy ước: `docs:`, `feat:`, `fix:`, `style:`, `refactor:`, `test:`.
* Không commit các thư mục/file sinh tự động hoặc nhạy cảm (`node_modules/`, `.venv/`, `__pycache__/`, `.env`, `dist/`).
* Sau mỗi thay đổi quan trọng, luôn kiểm tra lại build/lint/test và đối chiếu với checklist trong tài liệu này trước khi hoàn tất.
