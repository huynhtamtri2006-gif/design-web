import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  surface?: 'light' | 'dark';
  className?: string;
}

/**
 * Thanh Breadcrumb ngữ nghĩa chuẩn accessibility (dùng chung toàn storefront).
 * Hỗ trợ cả nền sáng (mặc định) và nền tối Espresso (`surface="dark"`).
 */
export function Breadcrumb({ items, surface = 'light', className = '' }: BreadcrumbProps) {
  const isDark = surface === 'dark';

  return (
    <nav aria-label="Đường dẫn trang" className={className}>
      <ol
        className={`flex flex-wrap items-center gap-1.5 text-[13px] ${
          isDark ? 'text-[var(--color-text-on-dark-muted)]' : 'text-[var(--color-text-muted)]'
        }`}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
              {index > 0 && (
                <ChevronRight
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isDark
                      ? 'text-[var(--color-highlight-on-dark)]/60'
                      : 'text-[var(--color-control-border)]'
                  }`}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              )}
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className={`tnx-inline-link inline-flex min-h-[44px] items-center lg:min-h-0 lg:py-0.5 ${
                    isDark
                      ? 'text-[var(--color-text-on-dark-muted)] hover:text-[var(--color-highlight-on-dark)]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-primary-bright)]'
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={`font-medium ${
                    isDark ? 'text-[var(--color-highlight-on-dark)]' : 'text-[var(--color-text)]'
                  }`}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
