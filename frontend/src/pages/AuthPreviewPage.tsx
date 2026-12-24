import { Link } from 'react-router-dom';
import { ArrowLeft, Info, Lock } from 'lucide-react';
import { Button, ButtonLink } from '../components/ui/Button';
import { PageBanner } from '../components/ui/PageBanner';

interface AuthPreviewPageProps {
  mode: 'login' | 'register';
}

/**
 * Giao diện Đăng nhập (/login) và Đăng ký (/register) chuẩn bị cho Giai đoạn 4–5 (Backend FastAPI + JWT).
 * - Không cho gửi biểu mẫu hay lưu mật khẩu/dữ liệu cá nhân vào localStorage/sessionStorage.
 * - Không tạo fake authentication, fake login success hay fake JWT.
 */
export function AuthPreviewPage({ mode }: AuthPreviewPageProps) {
  const isLogin = mode === 'login';
  const pageTitle = isLogin ? 'Đăng nhập tài khoản' : 'Đăng ký tài khoản mới';

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm */}
      <PageBanner
        maxWidth="reading"
        breadcrumbs={[
          { label: 'Trang chủ', to: '/' },
          { label: 'Tài khoản khách hàng', to: '/account' },
          { label: isLogin ? 'Đăng nhập' : 'Đăng ký' },
        ]}
        badge={
          <span className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark)]/70 px-3 py-1 text-[12px] font-medium text-[var(--color-highlight-on-dark)]">
            <Lock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Giao diện xem trước · Tích hợp ở Giai đoạn 4–5</span>
          </span>
        }
        title={pageTitle}
        description={
          isLogin
            ? 'Đăng nhập để đồng bộ lịch sử đơn hàng và sổ địa chỉ giữa các thiết bị khi máy chủ chính thức hoạt động.'
            : 'Tạo tài khoản khách hàng TIỆM NGÀY XƯA để lưu gu cà phê và theo dõi đơn hàng khi hệ thống Backend sẵn sàng.'
        }
      />

      <section className="py-10 lg:py-16">
        <div className="mx-auto max-w-[560px] px-4 sm:px-6">
          <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] border-t-2 border-t-[var(--color-primary)] bg-[var(--color-surface)] p-6 sm:p-8">
            {/* Thông báo trung thực: khóa gửi biểu mẫu, không giả lập xác thực */}
            <div
              role="status"
              className="flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-info)]/35 bg-[var(--color-info-soft)] p-4 text-[13px] leading-[1.65] text-[var(--color-text)]"
            >
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-info)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p>
                Chức năng xác thực thực tế (FastAPI + băm mật khẩu + JWT) sẽ được xây dựng ở{' '}
                <strong>Giai đoạn 4–5</strong>. Biểu mẫu bên dưới đang khóa gửi để đảm bảo an toàn —
                hệ thống <strong>không</strong> tạo đăng nhập giả và <strong>không</strong> lưu mật
                khẩu hay thông tin cá nhân vào trình duyệt.
              </p>
            </div>

            {/* Biểu mẫu xem trước ở trạng thái disabled an toàn */}
            <form
              onSubmit={(event) => event.preventDefault()}
              aria-describedby="auth-preview-note"
              className="mt-6 space-y-4 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-5 sm:p-6"
            >
              <p id="auth-preview-note" className="sr-only">
                Biểu mẫu xem trước đang tạm khóa cho đến khi tích hợp máy chủ xác thực ở Giai đoạn
                4–5.
              </p>

              {!isLogin && (
                <div>
                  <label
                    htmlFor="auth-fullName"
                    className="mb-1.5 block text-[13.5px] font-medium text-[var(--color-text)]"
                  >
                    Họ và tên
                  </label>
                  <input
                    id="auth-fullName"
                    type="text"
                    disabled
                    placeholder="Khóa tạm thời cho đến khi có Backend"
                    className="h-11 w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-[13.5px] font-medium text-[var(--color-text)]"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  disabled
                  placeholder="email@example.com"
                  className="h-11 w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-[13.5px] font-medium text-[var(--color-text)]"
                >
                  Mật khẩu
                </label>
                <input
                  id="auth-password"
                  type="password"
                  disabled
                  placeholder="••••••••"
                  className="h-11 w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                />
              </div>

              {!isLogin && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="mb-1.5 block text-[13.5px] font-medium text-[var(--color-text)]"
                  >
                    Xác nhận mật khẩu
                  </label>
                  <input
                    id="auth-confirm-password"
                    type="password"
                    disabled
                    placeholder="••••••••"
                    className="h-11 w-full cursor-not-allowed rounded-[var(--input-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-[14px] text-[var(--color-text-muted)] opacity-75"
                  />
                </div>
              )}

              <Button type="submit" variant="primary" size="md" disabled className="mt-2 w-full">
                {isLogin
                  ? 'Đăng nhập (Chờ tích hợp Backend)'
                  : 'Đăng ký tài khoản (Chờ tích hợp Backend)'}
              </Button>
            </form>

            {/* Chuyển đổi giữa Đăng nhập / Đăng ký và quay về Tài khoản */}
            <div className="mt-6 flex flex-col gap-3 border-t border-[var(--color-border)] pt-5 text-[14px]">
              <p className="text-[var(--color-text-muted)]">
                {isLogin ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
                <Link
                  to={isLogin ? '/register' : '/login'}
                  className="tnx-inline-link font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)]"
                >
                  {isLogin ? 'Xem giao diện Đăng ký' : 'Xem giao diện Đăng nhập'}
                </Link>
              </p>

              <div>
                <ButtonLink to="/account" variant="outline" size="md" className="w-full">
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Quay lại Tài khoản &amp; Lịch sử đơn hàng</span>
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
