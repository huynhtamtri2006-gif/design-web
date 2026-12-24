import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, Home, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

interface RouteErrorBoundaryProps {
  children: ReactNode;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
}

/**
 * Bắt lỗi tải chunk (React.lazy) hoặc lỗi hiển thị cục bộ trong trang con
 * mà không làm sập Header/Footer dùng chung.
 */
export class RouteErrorBoundary extends Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Lỗi tải chunk hoặc lỗi hiển thị cục bộ đã được chuyển sang giao diện khôi phục thân thiện
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[65vh] flex-1 flex-col bg-[var(--color-bg)]">
          <section
            data-surface="dark"
            className="border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-10 text-[var(--color-text-on-dark)] lg:py-12"
          >
            <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
              <div
                aria-hidden="true"
                className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight-on-dark)]"
              />
              <h1 className="font-display text-[28px] leading-[1.2] font-medium text-[var(--color-text-on-dark)] sm:text-[36px]">
                Không thể tải trang này
              </h1>
            </div>
          </section>

          <section className="flex flex-1 items-center py-12 lg:py-16">
            <div className="mx-auto w-full max-w-[720px] px-4 sm:px-6 lg:px-8">
              <div
                role="alert"
                className="rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-surface)] p-6 sm:p-8"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-[21px] font-medium text-[var(--color-text)]">
                      Kết nối tải mô-đun giao diện bị gián đoạn
                    </h2>
                    <p className="mt-2 text-[14.5px] leading-[1.7] text-[var(--color-text-muted)]">
                      Tệp mã nguồn của trang này tạm thời không thể tải xuống hoặc vừa có phiên bản
                      cập nhật mới. Bạn hãy tải lại trang để thử lại.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button type="button" variant="primary" size="md" onClick={this.handleReload}>
                    <RefreshCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Tải lại trang</span>
                  </Button>
                  <Button type="button" variant="outline" size="md" onClick={this.handleGoHome}>
                    <Home className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Về Trang chủ</span>
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </div>
      );
    }

    return this.props.children;
  }
}
