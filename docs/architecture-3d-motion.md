# Kiến trúc Chuyển động 3D & Quyết định Kỹ thuật Hiệu suất — TIỆM NGÀY XƯA

> Tài liệu tóm lược kỹ thuật **Giai đoạn 3E.2** dành cho mục tiêu học tập Full-stack Web và ghi nhận quyết định kiến trúc thực tế (giữ lại CSS 3D + React nhẹ và loại bỏ WebGL/Three.js để bảo đảm độ ổn định trên thiết bị phổ thông).

---

## 1. Tổng quan 3 hiệu ứng 3D đang hoạt động & Quyết định loại bỏ WebGL

| Hạng mục | Thành phần chính | Công nghệ | Trạng thái |
| :--- | :--- | :--- | :--- |
| **A. 3D Tilt Product Card** | `useTilt.ts`, `ProductCard.tsx`, `motion.css` | CSS `perspective` + `preserve-3d` + `rAF` | **Giữ lại & đang hoạt động** |
| **B. Cinematic Multi-layer Parallax** | `HeroSection.tsx` | 3 lớp `translate3d` + lerp `rAF` + `IntersectionObserver` | **Giữ lại & đang hoạt động** |
| **C. Luxury 3D Button** | `Button.tsx`, `design-tokens.*`, `motion.css` | CSS bevel `2.5px` + `useRipple` tọa độ | **Giữ lại & đang hoạt động** |
| **F. Phin Cà Phê 3D WebGL (Three.js)** | *(Đã gỡ bỏ khỏi `frontend/`)* | Three.js / WebGL | **Đã loại bỏ vì gây giật lag và mất WebGL context trên laptop phổ thông** |

---

## 2. Kiến thức nền tảng được áp dụng trong mã nguồn

### 2.1. CSS `perspective` và `transform` 3D (2.5D trên DOM)
* **`perspective: 1050px`** đặt trên phần tử bao ngoài (`.tnx-tilt-slot`) xác định khoảng cách nhìn đến mặt thẻ, tạo chiều sâu biên tập vừa phải mà không làm méo ảnh `4:5`.
* **`transform-style: preserve-3d`** cho phép các lớp con (`.tnx-tilt-layer-img`, `.tnx-tilt-layer-meta`, `.tnx-tilt-layer-footer`) nổi ở các cao độ `translateZ(12px / 18px / 22px)` khác nhau.
* **Chống giật mép (edge flicker):** Phần tử bao ngoài giữ cố định tọa độ nhận sự kiện chuột, chỉ mặt thẻ bên trong `.tnx-tilt-surface` thực hiện `rotateX` / `rotateY`.
* **Tránh re-render React:** `useTilt.ts` cập nhật trực tiếp biến CSS `--tnx-tilt-rx`, `--tnx-tilt-ry`, `--tnx-tilt-mx`, `--tnx-tilt-my` qua `requestAnimationFrame` thay vì gọi `setState` trên mỗi `pointermove`.

### 2.2. `requestAnimationFrame` (rAF) có điều kiện
* Đồng bộ nhịp chuyển động với tần số quét màn hình và **tự dừng ngay khi kết thúc nội suy**, khi phần tử rời khỏi viewport (`IntersectionObserver`) hoặc khi tab trình duyệt bị ẩn (`document.visibilitychange`).

### 2.3. Parallax đa lớp (Multi-layer Parallax)
* Tạo chiều sâu bằng sự chênh lệch biên độ giữa 3 lớp độc lập trong `HeroSection.tsx`:
  1. **Ảnh phin (`photoLayerRef`):** dịch nhẹ (`±11px` X, `±8px` Y + cuộn `26px`), ảnh phóng `scale(1.07)` bên trong `overflow-hidden` chống hở mép.
  2. **Luồng sáng vàng ấm (`glowLayerRef`):** dịch ngược nhẹ (`±20px`) tăng chiều sâu điện ảnh.
  3. **Nội dung & CTA (`contentLayerRef`):** khóa cứng `≤ 3.5px` để chữ luôn sắc nét và nút bấm ổn định.

### 2.4. Bài học thực tế về WebGL trên thiết bị phổ thông
* Khi thử nghiệm thực tế mô hình Three.js (`MeshPhysicalMaterial` truyền sáng thủy tinh + `RoomEnvironment` PMREM + `WebGLRenderer`), laptop phổ thông có GPU tích hợp xuất hiện giật khung hình và sự kiện `webglcontextlost`.
* Việc gỡ bỏ `three` và `@types/three` (8 gói) giúp:
  * **Chunk JS tải ban đầu (`index-*.js`):** giảm từ `377.14 kB` (`114.07 kB` gzip) xuống **`367.76 kB`** (**`111.90 kB`** gzip) — chỉ tăng `+1.04 kB` gzip so với mốc GĐ 3D (`364.71 kB` / `110.86 kB` gzip) cho cả 3 hiệu ứng A, B, C.
  * **Chunk WebGL (`Phin3DViewer-*.js`):** giảm từ **`608.46 kB`** (`152.19 kB` gzip) về **`0 kB`**, xóa bỏ hoàn toàn cảnh báo chunk `> 500 kB` của Vite.
  * **Tính ổn định & bảo trì:** quay lại đúng 4 dependency gọn nhẹ (`react`, `react-dom`, `react-router-dom`, `lucide-react`) theo đúng triết lý Lean Engineering trong `AGENTS.md`.
* Bản nghiên cứu phòng thử nghiệm Motion Lab (bao gồm so sánh CSS 3D và WebGL) vẫn được lưu giữ làm tài liệu học tập trên nhánh thử nghiệm `experiment/phase-3e-3d-motion` (`docs/concepts/phase-3e-1/`).
