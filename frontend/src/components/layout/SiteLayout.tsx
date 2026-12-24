import { Suspense, useState } from 'react';
import { Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { ScrollProgressBar } from '../ui/ScrollProgressBar';
import { RouteErrorBoundary } from './RouteErrorBoundary';
import { RouteLoadingFallback } from './RouteLoadingFallback';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export interface SiteLayoutContext {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
}

export function useSiteLayoutContext() {
  return useOutletContext<SiteLayoutContext>();
}

/**
 * Khung giao diện dùng chung cho toàn bộ các trang Storefront:
 * - Thanh tiến độ cuộn 2px Đồng cổ, Skip-to-content, Dark Cinematic Header và Footer.
 * - Giữ Header/Footer bền vững khi chuyển route (không nháy Header, không cắt đứt Click Bounce).
 * - Chỉ chạy fade opacity nhẹ trên `<Outlet />` sau lần tải đầu, không ảnh hưởng Hero LCP.
 */
export function SiteLayout() {
  const { pathname } = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [routeTransition, setRouteTransition] = useState({
    pathname,
    animated: false,
  });

  if (routeTransition.pathname !== pathname) {
    setRouteTransition({ pathname, animated: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
      <ScrollProgressBar />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-[var(--btn-radius)] focus:bg-[var(--tnx-ivory-paper)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-[var(--tnx-lacquer-ink)] focus:shadow-md"
      >
        Chuyển đến nội dung chính
      </a>

      <SiteHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
        <RouteErrorBoundary key={`err-${pathname}`}>
          <Suspense fallback={<RouteLoadingFallback />}>
            <div
              key={pathname}
              className={`flex flex-1 flex-col ${routeTransition.animated ? 'tnx-route-fade' : ''}`}
            >
              <Outlet context={{ searchQuery, setSearchQuery } satisfies SiteLayoutContext} />
            </div>
          </Suspense>
        </RouteErrorBoundary>
      </main>

      <SiteFooter />
    </div>
  );
}
