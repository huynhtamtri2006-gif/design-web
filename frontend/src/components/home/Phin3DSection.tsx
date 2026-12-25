import { Component, Suspense, lazy, useState, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, Box, Info, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { CoffeeImage } from '../ui/CoffeeImage';

/**
 * Nạp lười hoàn toàn module Three.js (chỉ tải xuống khi người dùng bấm mở trải nghiệm 3D).
 * Không đưa Three.js vào bundle JS tải ban đầu của Trang chủ.
 */
const LazyPhin3DViewer = lazy(() =>
  import('./Phin3DViewer').then((module) => ({ default: module.Phin3DViewer })),
);

const PHIN_PARTS = [
  'Nắp phin vòm bậc & núm cầm viền Đồng cổ',
  'Thân phin kim loại phay xước kèm lưỡi gài bên trong',
  'Đĩa đỡ phin có gờ định vị & bề mặt lỗ lọc đồng tâm',
  'Tay cầm uốn cong dập mảnh có đinh tán',
  'Ly thủy tinh dày vân khía truyền thống',
  'Cà phê rang mộc nâu đậm, vòng crema mỏng & giọt phin',
];

interface Phin3DErrorBoundaryProps {
  onReset: () => void;
  children: ReactNode;
}

interface Phin3DErrorBoundaryState {
  hasError: boolean;
}

class Phin3DErrorBoundary extends Component<Phin3DErrorBoundaryProps, Phin3DErrorBoundaryState> {
  state: Phin3DErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): Phin3DErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Đã chuyển sang giao diện dự phòng an toàn kèm ảnh tĩnh
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex h-full min-h-[380px] flex-col justify-between overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)] lg:min-h-[480px]"
        >
          <CoffeeImage
            src="/images/hero-phin.webp"
            alt="Ảnh dự phòng phin cà phê Việt Nam"
            width={1080}
            height={810}
            className="h-[240px] w-full object-cover opacity-75 lg:h-[300px]"
            fallbackClassName="h-[240px] w-full lg:h-[300px]"
          />
          <div className="p-6">
            <div className="flex items-start gap-2.5 text-[var(--color-text-on-dark)]">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-highlight-on-dark)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">Không thể khởi tạo mô hình Phin 3D lúc này</p>
                <p className="mt-1 text-[13.5px] leading-[1.65] text-[var(--color-text-on-dark-muted)]">
                  Tệp mô-đun 3D hoặc trình dựng đồ họa WebGL tạm thời bị gián đoạn. Bạn có thể thử
                  khởi động lại hoặc tiếp tục xem ảnh minh họa.
                </p>
              </div>
            </div>
            <div className="mt-4">
              <Button type="button" variant="outline-dark" size="sm" onClick={this.handleRetry}>
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function Phin3DLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-[var(--card-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)] p-8 text-center lg:min-h-[480px]"
    >
      <Loader2
        className="h-7 w-7 text-[var(--color-highlight-on-dark)] motion-safe:animate-spin"
        strokeWidth={1.6}
        aria-hidden="true"
      />
      <p className="mt-4 font-display text-[20px] font-medium text-[var(--color-text-on-dark)]">
        Đang khởi tạo mô hình Phin cà phê 3D...
      </p>
      <p className="mt-1.5 max-w-[38ch] text-[13.5px] text-[var(--color-text-on-dark-muted)]">
        Đang nạp mô-đun Three.js và dựng hình học 6 bộ phận phin truyền thống.
      </p>
    </div>
  );
}

/**
 * Section mới trên Trang chủ (đặt sau Câu chuyện thương hiệu):
 * Khám phá phin cà phê 360° — Mô hình phin Việt Nam 3D dựng nguyên bản bằng Three.js.
 * - Mặc định hiển thị ảnh tĩnh dự phòng, chỉ nạp WebGL & Three.js khi người dùng bấm kích hoạt.
 */
export function Phin3DSection() {
  const [is3DActive, setIs3DActive] = useState(false);
  const [viewerInstanceKey, setViewerInstanceKey] = useState(0);

  function handleActivate3D() {
    setIs3DActive(true);
  }

  function handleClose3D() {
    setIs3DActive(false);
  }

  function handleResetError() {
    setViewerInstanceKey((prev) => prev + 1);
    setIs3DActive(false);
  }

  return (
    <section
      id="phin-3d"
      data-surface="dark"
      aria-labelledby="phin-3d-heading"
      className="relative scroll-mt-[84px] overflow-hidden border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-16 text-[var(--color-text-on-dark)] lg:py-24"
    >
      {/* Ánh sáng nền Đồng cổ dịu */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 46% 68% at 74% 48%, rgb(196 164 119 / 0.12) 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Cột nội dung biên tập (5/12) */}
          <div className="lg:col-span-5">
            <div
              aria-hidden="true"
              className="mb-5 h-[1.5px] w-10 bg-[var(--color-highlight-on-dark)]"
            />

            <h2
              id="phin-3d-heading"
              className="font-display text-[30px] leading-[1.18] font-medium text-[var(--color-text-on-dark)] sm:text-[38px]"
            >
              Khám phá phin cà phê{' '}
              <em className="font-medium italic text-[var(--color-highlight-on-dark)]">360°</em>
            </h2>

            <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.75] text-[var(--color-text-on-dark-muted)]">
              Quan sát trực quan cấu tạo quen thuộc của bộ phin cà phê Việt Nam từ mọi góc nhìn — từ
              vành nắp phin, thân kim loại phay xước, lưỡi gài bên trong đến ly thủy tinh vân khía
              và từng giọt cà phê đậm màu.
            </p>

            <ul className="mt-6 grid gap-2 border-y border-[var(--color-border-dark)] py-5 text-[13.5px] text-[var(--color-text-on-dark-muted)]">
              {PHIN_PARTS.map((part) => (
                <li key={part} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-highlight-on-dark)]"
                  />
                  <span>{part}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!is3DActive ? (
                <Button type="button" variant="ivory" size="lg" onClick={handleActivate3D}>
                  <Box className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  <span>Khởi động mô hình Phin 3D</span>
                </Button>
              ) : (
                <Button type="button" variant="outline-dark" size="md" onClick={handleClose3D}>
                  Tạm đóng 3D (quay về ảnh tĩnh)
                </Button>
              )}
            </div>

            <p className="mt-4 text-[12.5px] leading-[1.65] text-[var(--color-text-on-dark-subtle)]">
              <strong>Thao tác:</strong> Kéo chuột hoặc chạm để xoay 360° · Dùng nút{' '}
              <code>+</code>/<code>−</code>, phím mũi tên, chụm hai ngón hoặc{' '}
              <code>Ctrl + cuộn</code> để thu phóng mà không cản trở việc cuộn trang.
            </p>

            <p className="mt-3 flex items-start gap-2 text-[12px] leading-[1.6] text-[var(--color-text-on-dark-subtle)]">
              <Info
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-highlight-on-dark)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>
                Mô hình hình học 3D dựng nguyên bản bằng Three.js để minh họa cấu tạo phin cà phê
                Việt Nam — không phải ảnh chụp hay sản phẩm thương mại thực tế.
              </span>
            </p>
          </div>

          {/* Cột trình diễn mô hình 3D hoặc ảnh tĩnh dự phòng (7/12) */}
          <div className="lg:col-span-7">
            {!is3DActive ? (
              <div className="group relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark)]">
                <div className="relative aspect-[4/3] min-h-[340px] w-full overflow-hidden lg:min-h-[460px]">
                  <CoffeeImage
                    src="/images/hero-phin.webp"
                    alt="Ảnh tĩnh xem trước phin cà phê Việt Nam trước khi khởi động mô hình 3D"
                    width={1080}
                    height={810}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover brightness-[0.82] contrast-[1.04] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[var(--tnx-ease-out-expo)] motion-safe:group-hover:scale-[1.03]"
                    fallbackClassName="h-full w-full bg-[var(--color-surface-dark)]"
                    fallbackTitle="Phin cà phê Việt Nam 3D"
                    fallbackSubtitle="Nhấn nút để khởi động trải nghiệm mô hình 360°."
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgb(24 17 14 / 0.14) 0%, rgb(24 17 14 / 0.34) 55%, rgb(24 17 14 / 0.86) 100%)',
                    }}
                  />

                  <div className="absolute inset-x-0 bottom-0 flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-7">
                    <div>
                      <span className="inline-block rounded-[var(--badge-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark-deep)]/85 px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-highlight-on-dark)]">
                        Tải theo nhu cầu · Không làm chậm Trang chủ
                      </span>
                      <p className="mt-2 font-display text-[20px] font-medium text-[var(--color-text-on-dark)]">
                        Bấm để xoay, mở nắp và quan sát phin ở góc 360°
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ivory"
                      size="md"
                      onClick={handleActivate3D}
                      className="shrink-0"
                    >
                      <Box className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                      <span>Mở Phin 3D</span>
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <Phin3DErrorBoundary key={viewerInstanceKey} onReset={handleResetError}>
                <Suspense fallback={<Phin3DLoadingFallback />}>
                  <LazyPhin3DViewer onClose={handleClose3D} />
                </Suspense>
              </Phin3DErrorBoundary>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
