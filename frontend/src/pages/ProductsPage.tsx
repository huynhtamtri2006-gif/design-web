import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Coffee,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Button } from '../components/ui/Button';
import { useCart } from '../context/CartContext';
import { useRipple } from '../hooks/useRipple';
import { isApiError } from '../services/apiClient';
import {
  fetchProducts,
  getBeanTypeLabel,
  getBrewMethodLabel,
  getFormatLabel,
  getOriginFilterOptions,
  getOriginRegionLabel,
  getRoastLabel,
} from '../services/productService';
import type {
  BeanTypeFilter,
  BrewMethodId,
  CatalogFilters,
  CatalogSortOption,
  CoffeeFormat,
  CoffeeProduct,
  OriginCode,
  RoastLevel,
} from '../types/coffee';
import {
  DEFAULT_CATALOG_FILTERS,
  buildCatalogSearchParams,
  countActiveCatalogFilters,
  parseCatalogSearchParams,
} from '../utils/catalogQuery';

const FORMAT_OPTIONS: Array<{ value: CoffeeFormat; label: string }> = [
  { value: 'whole_bean', label: 'Nguyên hạt' },
  { value: 'ground', label: 'Rang xay sẵn' },
];

const BREW_OPTIONS: Array<{ value: BrewMethodId; label: string }> = [
  { value: 'phin', label: 'Phin' },
  { value: 'espresso', label: 'Pha máy' },
  { value: 'pour_over', label: 'Pha giấy lọc' },
  { value: 'cold_brew', label: 'Ủ lạnh' },
];

const BEAN_OPTIONS: Array<{ value: BeanTypeFilter; label: string }> = [
  { value: 'robusta', label: '100% Robusta' },
  { value: 'arabica', label: '100% Arabica' },
  { value: 'blend', label: 'Phối trộn' },
];

const ROAST_OPTIONS: Array<{ value: RoastLevel; label: string }> = [
  { value: 'light', label: 'Rang sáng' },
  { value: 'medium', label: 'Rang vừa' },
  { value: 'dark', label: 'Rang đậm' },
];

function FilterOptionChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  const { ripples, handlePointerDown, handleKeyDown, removeRipple } = useRipple();

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      aria-pressed={active}
      className={`relative min-h-[44px] cursor-pointer overflow-hidden rounded-[var(--btn-radius)] border px-3 text-left text-[13px] font-medium transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] motion-safe:active:scale-[0.98] lg:min-h-[36px] ${
        active
          ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
          : 'border-[var(--color-control-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)]'
      }`}
    >
      <span className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            onAnimationEnd={() => removeRipple(ripple.id)}
            className="tnx-ripple-wave"
            style={{
              left: `${ripple.x}px`,
              top: `${ripple.y}px`,
              width: `${ripple.size}px`,
              height: `${ripple.size}px`,
              backgroundColor: active
                ? 'var(--tnx-ripple-on-primary)'
                : 'var(--tnx-ripple-on-light)',
            }}
          />
        ))}
      </span>
      <span className="relative z-10">{label}</span>
    </button>
  );
}

const CATALOG_SEARCH_DEBOUNCE_MS = 200;

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { catalogTotal, catalogVersion, refreshCatalog } = useCart();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [products, setProducts] = useState<CoffeeProduct[]>([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement>(null);
  const hasInteractedFilterRef = useRef(false);
  const requestIdRef = useRef(0);
  const prevQueryRef = useRef<string | null>(null);

  const parsed = useMemo(() => parseCatalogSearchParams(searchParams), [searchParams]);
  const { filters, invalidParams } = parsed;

  const originOptions = useMemo(() => getOriginFilterOptions(), []);
  const activeFilterCount = useMemo(() => countActiveCatalogFilters(filters), [filters]);

  const filterSignature = useMemo(
    () =>
      [
        filters.format,
        filters.brew,
        filters.origin,
        filters.beanType,
        filters.roast,
        filters.stock,
        filters.sort,
        filters.query.trim().toLowerCase(),
      ].join('|'),
    [filters],
  );

  // Gọi Product REST API (`GET /api/v1/products`) với AbortController + requestId + debounce 200ms khi gõ từ khóa
  useEffect(() => {
    const controller = new AbortController();
    const requestId = ++requestIdRef.current;

    const isQueryTypingChange =
      prevQueryRef.current !== null && prevQueryRef.current !== filters.query;
    prevQueryRef.current = filters.query;
    const delayMs = isQueryTypingChange ? CATALOG_SEARCH_DEBOUNCE_MS : 0;

    setIsLoading(true);
    setLoadError(null);

    const timer = window.setTimeout(() => {
      void fetchProducts(
        {
          q: filters.query.trim() || undefined,
          origin: filters.origin,
          bean: filters.beanType,
          format: filters.format,
          roast: filters.roast,
          brew: filters.brew,
          stock: filters.stock,
          sort: filters.sort,
          limit: 50,
        },
        { signal: controller.signal },
      )
        .then((result) => {
          if (requestId !== requestIdRef.current) return;
          setProducts(result.items);
          setProductsTotal(result.total);
          setLoadError(null);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (requestId !== requestIdRef.current) return;
          if (isApiError(err) && err.isAborted) return;
          setProducts([]);
          setProductsTotal(0);
          setLoadError(
            isApiError(err)
              ? err.message
              : 'Chưa thể nạp danh sách cà phê lúc này. Vui lòng nhấn Thử lại hoặc tải lại trang.',
          );
          setIsLoading(false);
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, catalogVersion, retryTick]);

  const totalCatalogCount = catalogTotal > 0 ? catalogTotal : productsTotal;

  /* Đóng ngăn kéo bộ lọc mobile bằng Escape, quản lý focus trap (Tab/Shift+Tab) và khóa cuộn nền */
  useEffect(() => {
    if (!mobileFiltersOpen) return undefined;

    const focusTimer = window.requestAnimationFrame(() => {
      drawerCloseBtnRef.current?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileFiltersOpen(false);
        mobileToggleRef.current?.focus();
        return;
      }

      if (event.key === 'Tab' && drawerPanelRef.current) {
        const focusable = drawerPanelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileFiltersOpen]);

  const updateFilters = useCallback(
    (patch: Partial<CatalogFilters>, options?: { replace?: boolean }) => {
      hasInteractedFilterRef.current = true;
      const nextFilters: CatalogFilters = { ...filters, ...patch };
      const nextParams = buildCatalogSearchParams(nextFilters);
      setSearchParams(nextParams, { replace: options?.replace ?? false });
    },
    [filters, setSearchParams],
  );

  function handleToggleFilter<K extends 'origin' | 'beanType' | 'format' | 'roast' | 'brew'>(
    key: K,
    value: Exclude<CatalogFilters[K], 'all'>,
  ) {
    const nextValue = filters[key] === value ? 'all' : value;
    updateFilters({ [key]: nextValue } as Partial<CatalogFilters>);
  }

  function handleResetAll() {
    hasInteractedFilterRef.current = true;
    setSearchParams(new URLSearchParams(), { replace: false });
  }

  function handleCleanInvalidParams() {
    const cleanParams = buildCatalogSearchParams(filters);
    setSearchParams(cleanParams, { replace: true });
  }

  function handleRetry() {
    setRetryTick((prev) => prev + 1);
    if (catalogTotal === 0) {
      void refreshCatalog();
    }
  }

  function closeMobileDrawer() {
    setMobileFiltersOpen(false);
    mobileToggleRef.current?.focus();
  }

  const hasAnyActiveCondition =
    activeFilterCount > 0 || filters.query.trim() !== '' || filters.sort !== 'default';

  const activeFilterChips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (filters.format !== 'all') {
    activeFilterChips.push({
      id: 'format',
      label: `Dạng: ${getFormatLabel(filters.format)}`,
      onRemove: () => updateFilters({ format: 'all' }),
    });
  }
  if (filters.brew !== 'all') {
    activeFilterChips.push({
      id: 'brew',
      label: `Pha: ${getBrewMethodLabel(filters.brew)}`,
      onRemove: () => updateFilters({ brew: 'all' }),
    });
  }
  if (filters.origin !== 'all') {
    activeFilterChips.push({
      id: 'origin',
      label: `Vùng: ${getOriginRegionLabel(filters.origin)}`,
      onRemove: () => updateFilters({ origin: 'all' }),
    });
  }
  if (filters.beanType !== 'all') {
    activeFilterChips.push({
      id: 'beanType',
      label: `Hạt: ${getBeanTypeLabel(filters.beanType)}`,
      onRemove: () => updateFilters({ beanType: 'all' }),
    });
  }
  if (filters.roast !== 'all') {
    activeFilterChips.push({
      id: 'roast',
      label: `Rang: ${getRoastLabel(filters.roast)}`,
      onRemove: () => updateFilters({ roast: 'all' }),
    });
  }
  if (filters.stock === 'in_stock') {
    activeFilterChips.push({
      id: 'stock',
      label: 'Chỉ còn hàng',
      onRemove: () => updateFilters({ stock: 'all' }),
    });
  }

  const filterSections = (
    <div className="divide-y divide-[var(--color-border)]">
      {/* 1. Dạng cà phê */}
      <fieldset className="pb-5">
        <legend className="text-[13px] font-semibold text-[var(--color-text)]">Dạng cà phê</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {FORMAT_OPTIONS.map((opt) => (
            <FilterOptionChip
              key={opt.value}
              label={opt.label}
              active={filters.format === opt.value}
              onClick={() => handleToggleFilter('format', opt.value)}
            />
          ))}
        </div>
      </fieldset>

      {/* 2. Phương pháp pha */}
      <fieldset className="py-5">
        <legend className="text-[13px] font-semibold text-[var(--color-text)]">
          Phương pháp pha
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {BREW_OPTIONS.map((opt) => (
            <FilterOptionChip
              key={opt.value}
              label={opt.label}
              active={filters.brew === opt.value}
              onClick={() => handleToggleFilter('brew', opt.value)}
            />
          ))}
        </div>
      </fieldset>

      {/* 3. Vùng trồng */}
      <fieldset className="py-5">
        <legend className="text-[13px] font-semibold text-[var(--color-text)]">Vùng trồng</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {originOptions.map((opt) => (
            <FilterOptionChip
              key={opt.value}
              label={opt.label}
              active={filters.origin === opt.value}
              onClick={() => handleToggleFilter('origin', opt.value as OriginCode)}
            />
          ))}
        </div>
      </fieldset>

      {/* 4. Loại hạt */}
      <fieldset className="py-5">
        <legend className="text-[13px] font-semibold text-[var(--color-text)]">Loại hạt</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {BEAN_OPTIONS.map((opt) => (
            <FilterOptionChip
              key={opt.value}
              label={opt.label}
              active={filters.beanType === opt.value}
              onClick={() => handleToggleFilter('beanType', opt.value)}
            />
          ))}
        </div>
      </fieldset>

      {/* 5. Mức rang */}
      <fieldset className="py-5">
        <legend className="text-[13px] font-semibold text-[var(--color-text)]">Mức rang</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {ROAST_OPTIONS.map((opt) => (
            <FilterOptionChip
              key={opt.value}
              label={opt.label}
              active={filters.roast === opt.value}
              onClick={() => handleToggleFilter('roast', opt.value)}
            />
          ))}
        </div>
      </fieldset>

      {/* 6. Tình trạng còn hàng */}
      <div className="pt-5">
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[14px] text-[var(--color-text)] lg:min-h-[36px]">
          <input
            type="checkbox"
            checked={filters.stock === 'in_stock'}
            onChange={(e) =>
              updateFilters({ stock: e.target.checked ? 'in_stock' : DEFAULT_CATALOG_FILTERS.stock })
            }
            className="h-4 w-4 rounded-[2px] border border-[var(--color-control-border)] accent-[var(--color-primary)]"
          />
          <span>Chỉ hiện sản phẩm còn hàng</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Banner mở đầu nền Espresso Đậm đồng bộ Header Dark Cinematic */}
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
        <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            surface="dark"
            items={[{ label: 'Trang chủ', to: '/' }, { label: 'Cửa hàng cà phê' }]}
          />

          <div className="mt-5 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <div
                aria-hidden="true"
                className="mb-4 h-[1.5px] w-9 bg-[var(--color-highlight-on-dark)]"
              />
              <h1 className="font-display text-[32px] leading-[1.15] font-medium tracking-[-0.015em] text-[var(--color-text-on-dark)] sm:text-[42px] lg:text-[46px]">
                Cửa hàng cà phê rang mộc
              </h1>
              <p className="mt-3 max-w-[58ch] text-[15px] leading-[1.7] text-[var(--color-text-on-dark-muted)]">
                Cà phê hạt nguyên chất và rang xay sẵn từ các vùng trồng Việt Nam — chọn lọc theo
                dạng hạt, kiểu pha, mức rang hoặc vùng đất bạn yêu thích.
              </p>
            </div>

            <p
              aria-live="polite"
              className="text-[14px] text-[var(--color-text-on-dark-muted)] tabular-nums"
            >
              {isLoading ? (
                'Đang tải danh mục cà phê...'
              ) : loadError ? (
                'Chưa thể tải số lượng sản phẩm'
              ) : (
                <>
                  Hiển thị{' '}
                  <strong className="font-semibold text-[var(--color-highlight-on-dark)]">
                    {productsTotal}
                  </strong>{' '}
                  / {totalCatalogCount} dòng cà phê
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Thanh tìm kiếm, sắp xếp & nút mở bộ lọc trên nền Be ấm */}
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)] py-4">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="flex-1 lg:max-w-[520px]">
            <label
              htmlFor="catalog-search-input"
              className="mb-1.5 block text-[12px] font-medium text-[var(--color-text-muted)]"
            >
              Tìm kiếm cà phê
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                id="catalog-search-input"
                type="search"
                value={filters.query}
                onChange={(e) => updateFilters({ query: e.target.value }, { replace: true })}
                placeholder="Tên sản phẩm, vùng trồng, nguyên hạt, phin, hương vị..."
                className="h-11 w-full rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] pr-10 pl-10 text-[15px] text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--input-focus-border)] sm:text-[14px]"
              />
              {filters.query.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => updateFilters({ query: '' })}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] lg:right-1 lg:h-9 lg:w-9"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            {/* Nút mở ngăn kéo bộ lọc trên mobile & tablet */}
            <div className="lg:hidden">
              <button
                ref={mobileToggleRef}
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="mobile-catalog-filters"
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[var(--btn-radius)] border border-[var(--color-control-border)] bg-[var(--color-bg)] px-4 text-[14px] font-medium text-[var(--color-text)] transition-[background-color,border-color,transform,translate,scale] duration-[var(--tnx-duration-fast)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface-hover)] motion-safe:active:scale-[0.98]"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Bộ lọc</span>
                {activeFilterCount > 0 && (
                  <span className="rounded-[var(--badge-radius)] bg-[var(--color-primary)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--color-primary-fg)] tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="min-w-[190px] flex-1 sm:flex-none">
              <label
                htmlFor="catalog-sort-select"
                className="mb-1.5 block text-[12px] font-medium text-[var(--color-text-muted)]"
              >
                Sắp xếp theo giá
              </label>
              <select
                id="catalog-sort-select"
                value={filters.sort}
                onChange={(e) => updateFilters({ sort: e.target.value as CatalogSortOption })}
                className="h-11 w-full cursor-pointer rounded-[var(--input-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 text-[14px] text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] focus:border-[var(--input-focus-border)]"
              >
                <option value="default">Mặc định</option>
                <option value="price_asc">Giá thấp đến cao</option>
                <option value="price_desc">Giá cao đến thấp</option>
              </select>
            </div>

            {hasAnyActiveCondition && (
              <Button variant="outline" size="md" onClick={handleResetAll}>
                <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Đặt lại bộ lọc
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Ngăn kéo bộ lọc cải tiến trên mobile/tablet (overlay trượt nhẹ + nền mờ + chân cố định) */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc sản phẩm"
          id="mobile-catalog-filters"
        >
          <div
            aria-hidden="true"
            onClick={closeMobileDrawer}
            className="fixed inset-0 bg-[var(--color-surface-dark-deep)]/60 backdrop-blur-xs"
          />

          <div
            ref={drawerPanelRef}
            className="tnx-panel-enter relative z-10 flex h-full w-full max-w-[360px] flex-col bg-[var(--color-bg)] shadow-xl"
          >
            <div
              data-surface="dark"
              className="flex items-center justify-between border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] px-5 py-4 text-[var(--color-text-on-dark)]"
            >
              <div>
                <p className="font-display text-[19px] font-medium">Lọc theo tiêu chí</p>
                <p className="text-[12px] text-[var(--color-text-on-dark-muted)] tabular-nums">
                  {isLoading
                    ? 'Đang cập nhật kết quả...'
                    : `${productsTotal} / ${totalCatalogCount} sản phẩm phù hợp`}
                </p>
              </div>
              <button
                ref={drawerCloseBtnRef}
                type="button"
                onClick={closeMobileDrawer}
                aria-label="Đóng bảng bộ lọc"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-on-dark)] hover:bg-[var(--tnx-antique-brass)]/15 hover:text-[var(--color-highlight-on-dark)]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">{filterSections}</div>

            <div className="flex flex-wrap gap-2.5 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4">
              <Button variant="primary" size="md" onClick={closeMobileDrawer} className="flex-1">
                {isLoading ? 'Đang tải...' : `Xem ${productsTotal} sản phẩm`}
              </Button>
              {hasAnyActiveCondition && (
                <Button variant="outline" size="md" onClick={handleResetAll}>
                  Đặt lại
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Khu vực danh sách sản phẩm trên nền Kem cổ điển */}
      <section className="py-12 lg:py-16">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          {/* Thanh lọc biên tập Desktop (3/12) */}
          <aside
            aria-label="Bộ lọc cửa hàng"
            className="hidden border-r border-[var(--color-border)] pr-8 lg:col-span-3 lg:block"
          >
            <div className="sticky top-[96px]">
              <div className="mb-5 flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                <h2 className="font-display text-[20px] font-medium text-[var(--color-text)]">
                  Bộ lọc
                </h2>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="cursor-pointer text-[13px] font-medium text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-bright)]"
                  >
                    Xóa ({activeFilterCount})
                  </button>
                )}
              </div>
              {filterSections}
            </div>
          </aside>

          {/* Cột danh sách kết quả (9/12) */}
          <div className="lg:col-span-9">
            {/* Thông báo khi URL query chứa tham số không hợp lệ */}
            {invalidParams.length > 0 && (
              <div
                role="status"
                className="tnx-soft-fade mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-warning)]/35 bg-[var(--color-warning-soft)] px-4 py-3 text-[13px] text-[var(--color-text)]"
              >
                <p>
                  Một số tham số lọc trong đường dẫn không hợp lệ đã được bỏ qua (
                  <span className="font-medium">{invalidParams.join(', ')}</span>).
                </p>
                <button
                  type="button"
                  onClick={handleCleanInvalidParams}
                  className="inline-flex min-h-[44px] cursor-pointer items-center font-medium text-[var(--color-warning)] underline underline-offset-4 hover:text-[var(--color-text)] lg:min-h-0"
                >
                  Làm sạch đường dẫn
                </button>
              </div>
            )}

            {/* Dải các tiêu chí đang lọc */}
            {(activeFilterChips.length > 0 || filters.query.trim() !== '') && (
              <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] pb-4 text-[13px]">
                <span className="text-[var(--color-text-muted)]">Đang lọc:</span>
                {filters.query.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => updateFilters({ query: '' })}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 font-medium text-[var(--color-primary)] hover:bg-[var(--color-surface)] lg:min-h-[32px]"
                  >
                    <span>Từ khóa: &ldquo;{filters.query.trim()}&rdquo;</span>
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                )}
                {activeFilterChips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--color-control-border)] bg-[var(--color-surface)] px-3 font-medium text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] lg:min-h-[32px]"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {/* Trạng thái Loading / Error / Empty / Danh sách sản phẩm có chuyển đổi nhẹ */}
            {isLoading ? (
              <div
                className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3"
                role="status"
                aria-busy="true"
                aria-label="Đang tải danh sách sản phẩm cửa hàng"
              >
                <ProductCardSkeleton />
                <ProductCardSkeleton />
                <ProductCardSkeleton />
              </div>
            ) : loadError ? (
              <div
                role="alert"
                className="tnx-soft-fade flex flex-col items-start justify-between gap-4 rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] p-6 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-[19px] font-medium text-[var(--color-text)]">
                      Chưa thể tải danh sách cà phê
                    </h2>
                    <p className="mt-1 text-[14px] text-[var(--color-text-muted)]">{loadError}</p>
                  </div>
                </div>
                <Button variant="primary" size="sm" onClick={handleRetry} className="shrink-0">
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Thử lại
                </Button>
              </div>
            ) : products.length === 0 ? (
              <div className="tnx-soft-fade flex flex-col items-center rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-14 text-center">
                <Coffee
                  className="h-8 w-8 text-[var(--color-text-muted)]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h2 className="mt-4 font-display text-[22px] font-medium text-[var(--color-text)]">
                  Không tìm thấy dòng cà phê phù hợp
                </h2>
                <p className="mt-2 max-w-[46ch] text-[14px] leading-[1.65] text-[var(--color-text-muted)]">
                  Thử bỏ bớt một vài tiêu chí lọc hoặc đổi sang từ khóa khác như &ldquo;Cầu
                  Đất&rdquo;, &ldquo;Robusta&rdquo;, &ldquo;Phin&rdquo; hoặc &ldquo;Nguyên
                  hạt&rdquo;.
                </p>
                {hasAnyActiveCondition && (
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {filters.query.trim() !== '' && (
                      <Button
                        variant="outline"
                        size="md"
                        onClick={() => updateFilters({ query: '' })}
                      >
                        <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        Xóa tìm kiếm
                      </Button>
                    )}
                    <Button variant="primary" size="md" onClick={handleResetAll}>
                      <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Đặt lại tất cả bộ lọc
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div
                  key={hasInteractedFilterRef.current ? filterSignature : 'initial'}
                  className={`grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 ${
                    hasInteractedFilterRef.current ? 'tnx-panel-swap' : ''
                  }`}
                >
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                <p className="mt-8 border-t border-[var(--color-border)] pt-4 text-[12.5px] text-[var(--color-text-muted)]">
                  Ảnh chụp hạt cà phê thật dùng làm ảnh minh họa đúng giống hạt (dữ liệu sản phẩm
                  mẫu) —{' '}
                  <Link
                    to="/image-sources"
                    className="text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-bright)]"
                  >
                    xem nguồn ảnh &amp; bản quyền
                  </Link>
                  .
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
