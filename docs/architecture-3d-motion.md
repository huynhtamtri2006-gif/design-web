# Kiến trúc Chuyển động 3D & Mô hình Phin Cà Phê 360° — TIỆM NGÀY XƯA

> Tài liệu tóm lược kỹ thuật **Giai đoạn 3E.2** dành cho mục tiêu học tập Full-stack Web và làm tài liệu tham khảo cho portfolio GitHub.

---

## 1. Tổng quan 4 tính năng 3D đã triển khai

| Hạng mục | Thành phần chính | Công nghệ | Ảnh hưởng tải ban đầu |
| :--- | :--- | :--- | :--- |
| **A. 3D Tilt Product Card** | `useTilt.ts`, `ProductCard.tsx`, `motion.css` | CSS `perspective` + `preserve-3d` + `rAF` | Nhẹ (`~1 kB` gzip chung A–C) |
| **B. Cinematic Multi-layer Parallax** | `HeroSection.tsx` | 3 lớp `translate3d` + lerp `rAF` + `IntersectionObserver` | `0` ảnh mới, giữ nguyên LCP |
| **C. Luxury 3D Button** | `Button.tsx`, `design-tokens.*`, `motion.css` | CSS bevel `2.5px` + `useRipple` tọa độ | Thuần CSS |
| **F. Phin Cà Phê 3D 360°** | `Phin3DSection.tsx`, `Phin3DViewer.tsx`, `createVietnamesePhinModel.ts` | Three.js `0.188.0` + `OrbitControls` + `RoomEnvironment` | **`0 kB` Three.js ở bundle đầu** (tách chunk `React.lazy`, chỉ tải khi bấm mở) |

---

## 2. Kiến thức nền tảng để học và mở rộng

### 2.1. CSS `perspective` và `transform` 3D (2.5D trên DOM)
* **`perspective: 1050px`** đặt trên phần tử bao ngoài (`.tnx-tilt-slot`) xác định "khoảng cách mắt nhìn" đến mặt phẳng thẻ. Giá trị nhỏ tạo cảm giác biến dạng mạnh; giá trị `900px–1200px` tạo cảm giác tinh tế kiểu biên tập.
* **`transform-style: preserve-3d`** cho phép các phần tử con (`.tnx-tilt-layer-img`, `.tnx-tilt-layer-meta`, `.tnx-tilt-layer-footer`) nằm ở các độ sâu `translateZ(12px / 18px / 22px)` khác nhau thay vì bị ép phẳng.
* **Nguyên tắc chống giật mép (edge flicker):** Phần tử ngoài `.tnx-tilt-slot` giữ nguyên tọa độ cố định để nhận `pointermove`, còn phần tử con `.tnx-tilt-surface` mới thực hiện `rotateX` / `rotateY`.
* **Tránh gọi `setState` khi rê chuột:** `useTilt.ts` cập nhật thẳng biến CSS `--tnx-tilt-rx`, `--tnx-tilt-ry`, `--tnx-tilt-mx`, `--tnx-tilt-my` trên DOM node bên trong `requestAnimationFrame` để React không phải render lại 60 lần/giây.

### 2.2. `requestAnimationFrame` (rAF) và Render theo nhu cầu
* `requestAnimationFrame` đồng bộ khung hình vẽ với tần số quét màn hình trình duyệt (thường 60Hz–120Hz) và tự động tạm nghỉ khi chuyển tab.
* **Không chạy vòng lặp rAF vô hạn khi đứng yên:** Cả `HeroSection` và `Phin3DViewer` đều tự dừng vòng `rAF` ngay khi nội suy đạt đích (`|target - current| < 0.002`), khi phần tử rời khỏi màn hình (`IntersectionObserver`) hoặc khi ẩn tab (`document.visibilitychange`).

### 2.3. Parallax đa lớp (Multi-layer Parallax)
* Chiều sâu thị giác đến từ **sự chênh lệch tốc độ dịch chuyển** giữa 3 lớp:
  1. **Lớp ảnh phin (`photoLayerRef`):** dịch ngược nhẹ (`±11px` X, `±8px` Y + cuộn `26px`), ảnh phóng sẵn `scale(1.07)` bên trong `overflow-hidden` nên không bao giờ lộ mép trống.
  2. **Lớp ánh sáng vàng ấm (`glowLayerRef`):** dịch lớn hơn (`±20px`) tạo cảm giác luồng nắng chiều chuyển động qua khung hình.
  3. **Lớp chữ & CTA (`contentLayerRef`):** khóa cứng `≤ 3.5px` để văn bản luôn sắc nét và nút bấm không chạy khỏi con trỏ chuột.

### 2.4. WebGL & Các khái niệm cốt lõi trong Three.js
Khác với CSS 3D (chỉ nghiêng mặt phẳng 2D), **WebGL** vẽ hình học 3D thật trực tiếp trên GPU:
* **Geometry (Hình học):** Mô hình Phin Việt Nam trong `createVietnamesePhinModel.ts` dùng:
  * `LatheGeometry` (tiện xoay mặt cắt 2D quanh trục Y) cho đế gỗ, ly thủy tinh có thành dày, cà phê có bề mặt lõm (meniscus), đĩa đỡ phin, thân phin có 2 gờ dập nổi, nắp vòm bậc và núm cầm.
  * `TubeGeometry` + `CatmullRomCurve3` cho tay cầm uốn cong dập dẹt.
  * `CapsuleGeometry`, `CylinderGeometry`, `TorusGeometry`, `CircleGeometry` cho 14 vân khía ly thủy tinh, lưỡi gài bên trong, đinh tán và vòng chỉ Đồng cổ.
* **Material (Vật liệu PBR):**
  * `MeshStandardMaterial` với `metalness` / `roughness` cao cho thân phin kim loại phay xước và vòng Đồng cổ `#C4A477`.
  * `MeshPhysicalMaterial` với `transmission`, `ior: 1.5`, `thickness`, `clearcoat` cho ly thủy tinh trong suốt và chất lỏng cà phê bóng nhẹ.
* **Procedural Texture (Vân bề mặt sinh bằng Canvas 2D):** 4 texture `256×256` nhỏ gọn sinh ngay trên bộ nhớ (vân phay xước ngang, lỗ lọc đồng tâm đĩa phin, vân gỗ trầm, bóng tiếp xúc tròn mềm) — `0 KB` tải mạng thêm và không rủi ro bản quyền ảnh.
* **Camera & OrbitControls:** `PerspectiveCamera(34°)` tạo góc nhìn gần ống kính studio chân dung (ít méo phối cảnh). `OrbitControls` giới hạn góc xoay dọc và khoảng cách thu phóng `[3.1, 6.8]`, đồng thời tắt zoom cuộn chuột mặc định để **không chiếm quyền cuộn trang** (người dùng thu phóng qua nút `+/−`, phím `+/−`, pinch 2 ngón hoặc `Ctrl + cuộn`).
* **Lighting & Environment Map:** Kết hợp `RoomEnvironment` qua `PMREMGenerator` (tạo phản xạ ánh sáng phòng studio chân thực lên kim loại và thủy tinh) với 4 nguồn sáng ấm (`HemisphereLight`, `DirectionalLight` chính & viền Đồng cổ, `PointLight` bù sáng nhẹ) và `ACESFilmicToneMapping`.

### 2.5. Lazy Loading & Quản lý tài nguyên GPU
* **Tách mã tuyệt đối:** `Phin3DSection.tsx` không import `three`; nó chỉ gọi `React.lazy(() => import('./Phin3DViewer'))` sau khi người dùng nhấn nút kích hoạt. Kết quả đo thực tế từ `vite build`:
  * Chunk JS tải ban đầu `index-*.js`: **`377.14 kB`** (`114.07 kB` gzip) — hoàn toàn không chứa `WebGLRenderer` hay `OrbitControls`.
  * Chunk 3D tải theo nhu cầu `Phin3DViewer-*.js`: **`608.46 kB`** (`152.19 kB` gzip) — chỉ tải khi người dùng chủ động mở Phin 3D.
* **Giải phóng bộ nhớ GPU khi unmount:** Bộ thu gom rác JavaScript không tự giải phóng bộ nhớ GPU của WebGL. `Phin3DViewer.tsx` gọi tường minh `dispose()` cho mọi `BufferGeometry`, `Material`, `CanvasTexture`, `PMREMGenerator`, `envTarget`, `OrbitControls`, `WebGLRenderer` và `forceContextLoss()` khi đóng khung 3D hoặc chuyển trang, kết hợp xử lý sự kiện `webglcontextlost` bằng ảnh tĩnh dự phòng `hero-phin.webp`.
