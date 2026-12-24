import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';

export function SiteFooter() {
  return (
    <footer
      data-surface="dark"
      className="border-t border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] text-[var(--color-text-on-dark)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Cột 1: Thông tin thương hiệu */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              aria-label="TIỆM NGÀY XƯA — Về trang chủ"
              className="inline-flex min-h-[44px] items-center"
            >
              <BrandLogo variant="light" size="md" />
            </Link>
            <p className="mt-4 max-w-[34ch] font-display text-[17px] leading-[1.55] italic text-[var(--color-highlight-on-dark)]">
              &ldquo;Một chút xưa, một chút thơm.&rdquo;
            </p>
            <p className="mt-3 max-w-[38ch] text-[13.5px] leading-[1.7] text-[var(--color-text-on-dark-muted)]">
              Cà phê hạt nguyên chất và cà phê rang xay mộc từ vùng trồng Việt Nam — chọn lọc kỹ,
              rang vừa tầm và xay đúng kiểu pha của bạn.
            </p>
          </div>

          {/* Cột 2: Điều hướng */}
          <nav aria-label="Điều hướng chân trang" className="lg:col-span-2">
            <p className="font-sans text-[13.5px] font-semibold tracking-[0.01em] text-[var(--color-text-on-dark)]">
              Điều hướng
            </p>
            <ul className="mt-3 space-y-0.5 text-[13.5px] text-[var(--color-text-on-dark-muted)] md:mt-4 md:space-y-1.5">
              <li>
                <Link
                  to="/products"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Cửa hàng cà phê
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Câu chuyện tiệm
                </Link>
              </li>
              <li>
                <Link
                  to="/#vung-nguyen-lieu"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Vùng nguyên liệu
                </Link>
              </li>
              <li>
                <Link
                  to="/#chon-gu"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Chọn gu cà phê
                </Link>
              </li>
            </ul>
          </nav>

          {/* Cột 3: Hỗ trợ & Chính sách */}
          <nav aria-label="Hỗ trợ và chính sách" className="lg:col-span-3">
            <p className="font-sans text-[13.5px] font-semibold tracking-[0.01em] text-[var(--color-text-on-dark)]">
              Hỗ trợ &amp; Chính sách
            </p>
            <ul className="mt-3 space-y-0.5 text-[13.5px] text-[var(--color-text-on-dark-muted)] md:mt-4 md:space-y-1.5">
              <li>
                <Link
                  to="/policies/shipping"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Chính sách giao hàng
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/returns"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Chính sách đổi trả
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Liên hệ với tiệm
                </Link>
              </li>
              <li>
                <Link
                  to="/account"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Tài khoản &amp; Đơn hàng
                </Link>
              </li>
              <li>
                <Link
                  to="/image-sources"
                  className="tnx-inline-link inline-flex min-h-[44px] items-center hover:text-[var(--color-highlight-on-dark)] lg:min-h-0 lg:py-1"
                >
                  Nguồn ảnh &amp; bản quyền
                </Link>
              </li>
            </ul>
          </nav>

          {/* Cột 4: Liên hệ (ghi nhận trung thực chưa công bố thông tin kinh doanh chính thức) */}
          <div className="lg:col-span-3">
            <p className="font-sans text-[13.5px] font-semibold tracking-[0.01em] text-[var(--color-text-on-dark)]">
              Thông tin liên hệ
            </p>
            <ul className="mt-4 space-y-3 text-[13.5px] text-[var(--color-text-on-dark-muted)]">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-highlight-on-dark)]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>Địa chỉ xưởng rang: chưa công bố</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone
                  className="h-4 w-4 shrink-0 text-[var(--color-highlight-on-dark)]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>Số điện thoại: chưa công bố</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-[var(--color-highlight-on-dark)]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <Link
                  to="/contact"
                  className="tnx-inline-link hover:text-[var(--color-highlight-on-dark)]"
                >
                  Hộp thư liên hệ: xem trang Liên hệ
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[var(--color-border-dark)] pt-6 text-[12.5px] text-[var(--color-text-on-dark-subtle)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} TIỆM NGÀY XƯA · Tiem Ngay Xua Coffee.</p>
          <p>Website mô phỏng phục vụ học tập · Dữ liệu sản phẩm và đơn hàng là dữ liệu mẫu.</p>
        </div>
      </div>
    </footer>
  );
}
