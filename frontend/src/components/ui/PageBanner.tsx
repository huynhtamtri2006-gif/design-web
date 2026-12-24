import type { ReactNode } from 'react';
import { Breadcrumb, type BreadcrumbItem } from './Breadcrumb';

interface PageBannerProps {
  breadcrumbs?: BreadcrumbItem[];
  badge?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  maxWidth?: 'wide' | 'reading';
  children?: ReactNode;
}

/**
 * Banner mở đầu nền Espresso Đậm dùng chung cho các trang phụ & thương mại.
 * Đồng bộ nhịp Dark Cinematic Luxury với Header và trang Cửa hàng (/products).
 */
export function PageBanner({
  breadcrumbs,
  badge,
  eyebrow,
  title,
  description,
  aside,
  maxWidth = 'wide',
  children,
}: PageBannerProps) {
  const containerClass = maxWidth === 'reading' ? 'max-w-[960px]' : 'max-w-[1280px]';

  return (
    <section
      data-surface="dark"
      className="relative overflow-hidden border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-10 text-[var(--color-text-on-dark)] lg:py-14"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 46% 85% at 86% 45%, rgb(196 164 119 / 0.10) 0%, transparent 72%)',
        }}
      />

      <div className={`relative z-10 mx-auto ${containerClass} px-4 sm:px-6 lg:px-8`}>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumb surface="dark" items={breadcrumbs} />
        )}

        <div
          className={`${breadcrumbs && breadcrumbs.length > 0 ? 'mt-5' : ''} flex flex-col justify-between gap-5 lg:flex-row lg:items-end`}
        >
          <div className="min-w-0">
            <div
              aria-hidden="true"
              className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight-on-dark)]"
            />

            {badge && <div className="mb-3.5">{badge}</div>}

            {eyebrow && (
              <p className="mb-2.5 font-display text-[17px] italic text-[var(--color-highlight-on-dark)]">
                {eyebrow}
              </p>
            )}

            <h1 className="font-display text-[30px] leading-[1.16] font-medium tracking-[-0.015em] text-[var(--color-text-on-dark)] sm:text-[40px] lg:text-[44px]">
              {title}
            </h1>

            {description && (
              <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.7] text-[var(--color-text-on-dark-muted)]">
                {description}
              </p>
            )}
          </div>

          {aside && <div className="shrink-0">{aside}</div>}
        </div>

        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
