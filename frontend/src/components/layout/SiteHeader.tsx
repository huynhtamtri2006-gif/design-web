import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { isApiError } from '../../services/apiClient';
import {
  fetchProducts,
  formatVnd,
  getLowestPrice,
} from '../../services/productService';
import type { CoffeeProduct } from '../../types/coffee';
import { scrollToSectionById } from '../../utils/scroll';
import { BrandLogo } from '../ui/BrandLogo';

const HEADER_SEARCH_DEBOUNCE_MS = 200;

interface SiteHeaderProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  cartItemCount?: number;
}

const NAV_LINKS = [
  { label: 'Sản phẩm', href: '/#san-pham' },
  { label: 'Câu chuyện', href: '/about' },
  { label: 'Chọn gu', href: '/#chon-gu' },
  { label: 'Liên hệ', href: '/contact' },
];

export function SiteHeader({
  searchQuery = '',
  onSearchChange,
  cartItemCount,
}: SiteHeaderProps) {
  const { totalItems, lastUpdateTick } = useCart();
  const displayCartCount = cartItemCount ?? totalItems;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [bouncingHref, setBouncingHref] = useState<string | null>(null);
  const [quickResults, setQuickResults] = useState<CoffeeProduct[]>([]);
  const [quickSearchLoading, setQuickSearchLoading] = useState(false);
  const [quickSearchError, setQuickSearchError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const headerRef = useRef<HTMLElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const navLabelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const quickSearchRequestIdRef = useRef(0);

  const activeQuery = onSearchChange ? searchQuery : localQuery;
  const trimmedQuery = activeQuery.trim();
  const hasActiveSearch = trimmedQuery !== '';

  /* Tìm kiếm nhanh trực tiếp từ Product REST API (`GET /api/v1/products?q=...`) với debounce + AbortController */
  useEffect(() => {
    if (!searchOpen || !hasActiveSearch) {
      quickSearchRequestIdRef.current += 1;
      setQuickResults([]);
      setQuickSearchLoading(false);
      setQuickSearchError(null);
      return undefined;
    }

    const controller = new AbortController();
    const requestId = ++quickSearchRequestIdRef.current;

    setQuickSearchLoading(true);
    setQuickSearchError(null);

    const timer = window.setTimeout(() => {
      void fetchProducts(
        { q: trimmedQuery, limit: 6 },
        { signal: controller.signal },
      )
        .then((result) => {
          if (requestId !== quickSearchRequestIdRef.current) return;
          setQuickResults(result.items);
          setQuickSearchError(null);
          setQuickSearchLoading(false);
        })
        .catch((err: unknown) => {
          if (requestId !== quickSearchRequestIdRef.current) return;
          if (isApiError(err) && err.isAborted) return;
          setQuickResults([]);
          setQuickSearchError(
            isApiError(err)
              ? err.message
              : 'Chưa thể tìm kiếm lúc này. Vui lòng thử lại.',
          );
          setQuickSearchLoading(false);
        });
    }, HEADER_SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchOpen, hasActiveSearch, trimmedQuery]);

  /* Header Scroll Morph: đậm nền và thêm bóng nhẹ tinh tế khi cuộn qua 28px */
  useEffect(() => {
    let ticking = false;
    function updateScrolled() {
      ticking = false;
      const next = window.scrollY > 28;
      setIsScrolled((prev) => (prev === next ? prev : next));
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrolled);
      }
    }
    updateScrolled();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Đóng ngăn kéo Tìm kiếm / Menu di động bằng phím Escape hoặc click ngoài Header */
  useEffect(() => {
    if (!searchOpen && !mobileMenuOpen) return undefined;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (searchOpen) {
        setSearchOpen(false);
        searchToggleRef.current?.focus();
      } else if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [searchOpen, mobileMenuOpen]);

  function handleQueryInput(value: string) {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalQuery(value);
    }
  }

  function handleClearQuery() {
    handleQueryInput('');
  }

  function handleToggleSearch() {
    setMobileMenuOpen(false);
    setSearchOpen((prev) => !prev);
  }

  function handleToggleMenu() {
    setSearchOpen(false);
    setMobileMenuOpen((prev) => !prev);
  }

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = activeQuery.trim();
    if (location.pathname === '/') {
      scrollToSectionById('san-pham');
      setSearchOpen(false);
    } else {
      navigate(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products');
      setSearchOpen(false);
    }
  }

  function closeDrawers() {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }

  /* Kích hoạt Click Bounce mượt mà không remount phần tử <span> (khắc phục N13) */
  function handleNavClick(href: string) {
    closeDrawers();
    const labelEl = navLabelRefs.current[href];
    if (labelEl) {
      labelEl.classList.remove('tnx-nav-bounce');
      void labelEl.offsetWidth;
      labelEl.classList.add('tnx-nav-bounce');
    }
    setBouncingHref(href);
  }

  function getActiveState(href: string): 'page' | 'location' | undefined {
    if (href === '/#san-pham' && location.pathname.startsWith('/products')) {
      return 'page';
    }
    if (href.startsWith('/#')) {
      return location.pathname === '/' && location.hash === href.slice(1) ? 'location' : undefined;
    }
    return location.pathname === href ? 'page' : undefined;
  }

  return (
    <header
      ref={headerRef}
      data-surface="dark"
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-[260ms] ease-[var(--tnx-ease-out-expo)] ${
        isScrolled
          ? 'border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark-deep)]/95 shadow-[var(--tnx-shadow-header-scroll)]'
          : 'border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)]/85'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-3 min-[375px]:px-4 sm:gap-4 sm:px-6 lg:grid lg:h-[76px] lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-6 lg:px-8">
        {/* Logo thương hiệu trên nền tối Espresso */}
        <Link
          to="/"
          onClick={closeDrawers}
          className="flex min-h-[44px] shrink-0 items-center justify-self-start py-1 transition-opacity duration-[var(--tnx-duration-hover)] hover:opacity-90"
          aria-label="TIỆM NGÀY XƯA — Về trang chủ"
        >
          <BrandLogo variant="light" size="md" />
        </Link>

        {/* Điều hướng chính (Desktop) — 4 mục giãn đều, căn giữa hài hòa giữa logo và tiện ích */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center justify-center gap-8 whitespace-nowrap lg:flex xl:gap-12"
        >
          {NAV_LINKS.map((item) => {
            const current = getActiveState(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => handleNavClick(item.href)}
                aria-current={current}
                className="tnx-nav-link inline-flex min-h-[44px] items-center whitespace-nowrap text-[14px] font-medium text-[var(--color-text-on-dark)]/90"
              >
                <span
                  ref={(el) => {
                    navLabelRefs.current[item.href] = el;
                  }}
                  onAnimationEnd={() => {
                    if (bouncingHref === item.href) {
                      navLabelRefs.current[item.href]?.classList.remove('tnx-nav-bounce');
                      setBouncingHref(null);
                    }
                  }}
                  className="tnx-nav-label"
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Hành động: Tìm kiếm, Tài khoản, Giỏ hàng, Menu Mobile */}
        <div className="flex shrink-0 items-center justify-self-end gap-0.5 whitespace-nowrap min-[375px]:gap-1 sm:gap-1.5">

          <button
            ref={searchToggleRef}
            type="button"
            onClick={handleToggleSearch}
            aria-label={
              searchOpen
                ? 'Đóng tìm kiếm'
                : hasActiveSearch
                  ? `Mở tìm kiếm (đang lọc: ${activeQuery.trim()})`
                  : 'Mở tìm kiếm sản phẩm'
            }
            aria-expanded={searchOpen}
            aria-controls="header-search-panel"
            className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] border border-transparent text-[var(--color-text-on-dark)] transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] hover:border-[var(--color-border-dark)] hover:bg-[var(--tnx-antique-brass)]/10 hover:text-[var(--color-highlight-on-dark)] motion-safe:active:scale-[0.95]"
          >
            {searchOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
            {hasActiveSearch && !searchOpen && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[var(--color-highlight-on-dark)]"
              />
            )}
          </button>

          <Link
            to="/account"
            onClick={closeDrawers}
            aria-label="Tài khoản khách hàng"
            aria-current={location.pathname === '/account' ? 'page' : undefined}
            className={`hidden h-11 min-w-[44px] items-center justify-center gap-2 rounded-[var(--btn-radius)] border border-transparent px-2 text-[13.5px] font-medium transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] hover:border-[var(--color-border-dark)] hover:bg-[var(--tnx-antique-brass)]/10 hover:text-[var(--color-highlight-on-dark)] motion-safe:active:scale-[0.96] min-[390px]:inline-flex sm:px-3 ${
              location.pathname === '/account'
                ? 'text-[var(--color-highlight-on-dark)]'
                : 'text-[var(--color-text-on-dark)]'
            }`}
          >
            <User className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden sm:inline">Tài khoản</span>
          </Link>

          <Link
            to="/cart"
            onClick={closeDrawers}
            aria-label={`Giỏ hàng (${displayCartCount} sản phẩm)`}
            aria-current={location.pathname === '/cart' ? 'page' : undefined}
            className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-[var(--btn-radius)] border border-transparent px-1.5 text-[13.5px] font-medium transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] hover:border-[var(--color-border-dark)] hover:bg-[var(--tnx-antique-brass)]/10 hover:text-[var(--color-highlight-on-dark)] motion-safe:active:scale-[0.96] sm:gap-2 sm:px-3 ${
              location.pathname === '/cart'
                ? 'text-[var(--color-highlight-on-dark)]'
                : 'text-[var(--color-text-on-dark)]'
            }`}
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            <span
              key={lastUpdateTick}
              className={`text-[13px] tabular-nums ${
                lastUpdateTick > 0 ? 'tnx-cart-badge-pop' : ''
              } ${
                displayCartCount > 0
                  ? 'font-semibold text-[var(--color-highlight-on-dark)]'
                  : 'text-[var(--color-text-on-dark-muted)]'
              }`}
            >
              ({displayCartCount})
            </span>
          </Link>

          <button
            ref={menuToggleRef}
            type="button"
            onClick={handleToggleMenu}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] border border-transparent text-[var(--color-text-on-dark)] transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] hover:border-[var(--color-border-dark)] hover:bg-[var(--tnx-antique-brass)]/10 hover:text-[var(--color-highlight-on-dark)] motion-safe:active:scale-[0.95] lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Ngăn kéo tìm kiếm Dark Espresso */}
      {searchOpen && (
        <div
          id="header-search-panel"
          role="region"
          aria-label="Tìm kiếm sản phẩm"
          className="tnx-panel-enter border-t border-[var(--color-border-dark)] bg-[var(--color-surface-dark-drawer)]"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-4 sm:px-6 lg:px-8">
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="header-search-input" className="sr-only">
                Tìm kiếm cà phê theo tên, vùng trồng hoặc hương vị
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--color-text-on-dark-muted)]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <input
                  id="header-search-input"
                  type="search"
                  value={activeQuery}
                  onChange={(e) => handleQueryInput(e.target.value)}
                  placeholder="Tìm theo tên hạt, vùng trồng (Cầu Đất, Buôn Ma Thuột) hoặc nốt hương..."
                  autoFocus
                  className="h-11 w-full rounded-[var(--input-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--tnx-ivory-paper)]/6 pr-4 pl-10 text-[15px] text-[var(--color-text-on-dark)] transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-on-dark-muted)]/75 focus:border-[var(--color-highlight-on-dark)] sm:text-[14px]"
                />
              </div>
              <div className="flex items-center gap-2">
                {hasActiveSearch && (
                  <button
                    type="button"
                    onClick={handleClearQuery}
                    className="h-11 cursor-pointer rounded-[var(--btn-radius)] border border-[var(--color-border-dark-strong)] bg-transparent px-4 text-[14px] font-medium text-[var(--color-text-on-dark)] transition-[background-color,border-color,transform,translate,scale] duration-[var(--tnx-duration-fast)] hover:border-[var(--color-highlight-on-dark)] hover:bg-[var(--tnx-antique-brass)]/12 motion-safe:active:scale-[0.98]"
                  >
                    Xóa tìm kiếm
                  </button>
                )}
                <button
                  type="submit"
                  className="h-11 cursor-pointer rounded-[var(--btn-radius)] bg-[var(--tnx-ivory-paper)] px-5 text-[14px] font-medium text-[var(--tnx-lacquer-ink)] transition-[background-color,transform,translate,scale] duration-[var(--tnx-duration-fast)] hover:bg-[var(--tnx-linen-surface)] motion-safe:active:scale-[0.98]"
                >
                  Lọc sản phẩm
                </button>
              </div>
            </form>

            <div aria-live="polite" aria-atomic="true">
              {hasActiveSearch && (
                <div className="mt-3 border-t border-[var(--color-border-dark)] pt-3">
                  {quickSearchLoading ? (
                    <p className="text-[14px] text-[var(--color-text-on-dark-muted)]">
                      Đang tìm kiếm &ldquo;{trimmedQuery}&rdquo;...
                    </p>
                  ) : quickSearchError ? (
                    <p className="text-[14px] text-[var(--color-highlight-on-dark)]">
                      {quickSearchError}
                    </p>
                  ) : quickResults.length > 0 ? (
                    <>
                      <p className="sr-only">
                        Tìm thấy {quickResults.length} sản phẩm phù hợp với từ khóa{' '}
                        {trimmedQuery}.
                      </p>
                      <ul className="divide-y divide-[var(--color-border-dark)]">
                        {quickResults.map((product) => (
                          <li key={product.id}>
                            <Link
                              to={`/products/${product.slug}`}
                              onClick={() => setSearchOpen(false)}
                              className="flex min-h-[44px] items-center justify-between gap-4 py-2 text-sm text-[var(--color-text-on-dark)] transition-colors duration-[var(--tnx-duration-fast)] hover:text-[var(--color-highlight-on-dark)]"
                            >
                              <div>
                                <span className="font-medium">{product.name}</span>
                                <span className="ml-2 text-[var(--color-text-on-dark-muted)]">
                                  — {product.origin}
                                </span>
                              </div>
                              <span className="shrink-0 font-medium text-[var(--color-highlight-on-dark)] tabular-nums">
                                Từ {formatVnd(getLowestPrice(product))}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="text-[14px] text-[var(--color-text-on-dark-muted)]">
                      Chưa có dòng cà phê nào khớp với từ khóa &ldquo;{trimmedQuery}&rdquo;.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Menu di động Dark Espresso */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Điều hướng di động"
          className="tnx-panel-enter border-t border-[var(--color-border-dark)] bg-[var(--color-surface-dark-drawer)] lg:hidden"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-2 sm:px-6">
            <ul className="divide-y divide-[var(--color-border-dark)]">
              {NAV_LINKS.map((item) => {
                const current = getActiveState(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      onClick={() => handleNavClick(item.href)}
                      aria-current={current}
                      className={`flex min-h-[46px] w-full items-center text-[15px] font-medium transition-colors duration-[var(--tnx-duration-hover)] ${
                        current
                          ? 'text-[var(--color-highlight-on-dark)]'
                          : 'text-[var(--color-text-on-dark)] hover:text-[var(--color-highlight-on-dark)]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to="/account"
                  onClick={closeDrawers}
                  aria-current={location.pathname === '/account' ? 'page' : undefined}
                  className={`flex min-h-[46px] w-full items-center text-[15px] font-medium transition-colors duration-[var(--tnx-duration-hover)] ${
                    location.pathname === '/account'
                      ? 'text-[var(--color-highlight-on-dark)]'
                      : 'text-[var(--color-text-on-dark)] hover:text-[var(--color-highlight-on-dark)]'
                  }`}
                >
                  Tài khoản
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
}
