import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Coffee, RotateCcw, X } from 'lucide-react';
import { useRipple } from '../../hooks/useRipple';
import type { CategorySlug, CoffeeCategory, CoffeeProduct } from '../../types/coffee';
import { ProductCard, ProductCardSkeleton } from '../product/ProductCard';
import { Button } from '../ui/Button';
import { ScrollReveal } from '../ui/ScrollReveal';

interface FeaturedProductsSectionProps {
  products: CoffeeProduct[];
  categories: CoffeeCategory[];
  selectedCategory: CategorySlug | 'all';
  searchQuery: string;
  isLoading?: boolean;
  error?: string | null;
  onSelectCategory: (slug: CategorySlug | 'all') => void;
  onClearSearch: () => void;
  onResetFilters: () => void;
  onRetry?: () => void;
}

function FilterChip({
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
      className={`relative min-h-[44px] cursor-pointer overflow-hidden rounded-[var(--btn-radius)] border px-3.5 text-[13.5px] font-medium transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] motion-safe:active:scale-[0.98] lg:min-h-[40px] ${
        active
          ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
          : 'border-[var(--color-control-border)] bg-transparent text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)]'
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

export function FeaturedProductsSection({
  products,
  categories,
  selectedCategory,
  searchQuery,
  isLoading = false,
  error = null,
  onSelectCategory,
  onClearSearch,
  onResetFilters,
  onRetry,
}: FeaturedProductsSectionProps) {
  const trimmedSearch = searchQuery.trim();
  const hasActiveSearch = trimmedSearch !== '';
  const hasActiveFilter = selectedCategory !== 'all' || hasActiveSearch;
  const activeCategoryObj = categories.find((cat) => cat.slug === selectedCategory);

  return (
    <section
      id="san-pham"
      className="scroll-mt-16 border-b border-[var(--color-border)] bg-[var(--color-bg)] py-14 lg:scroll-mt-[76px] lg:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          {/* Phần đầu mục phòng trưng bày cà phê */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <h2 className="font-display text-[28px] leading-[1.18] font-medium text-[var(--color-text)] sm:text-[38px]">
                Hạt rang &amp; cà phê xay mộc
              </h2>
              <p className="mt-2.5 max-w-[54ch] text-[15px] leading-[1.65] text-[var(--color-text-muted)]">
                Tuyển chọn cà phê nguyên hạt và rang xay theo từng kiểu pha quen thuộc.
              </p>
            </div>

            <Link
              to="/products"
              className="tnx-inline-link group inline-flex min-h-[44px] items-center gap-1.5 self-start text-[14px] font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)] lg:min-h-0 lg:self-auto"
            >
              <span>Xem toàn bộ cửa hàng</span>
              <ArrowRight
                className="h-4 w-4 motion-safe:transition-transform motion-safe:duration-[var(--tnx-duration-hover)] motion-safe:group-hover:translate-x-0.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Bộ lọc danh mục duy nhất */}
          <div className="mt-8 border-y border-[var(--color-border)] py-4">
            <div
              className="flex flex-wrap items-center gap-2.5"
              role="group"
              aria-label="Lọc cà phê theo danh mục"
            >
              <FilterChip
                label="Tất cả"
                active={selectedCategory === 'all'}
                onClick={() => onSelectCategory('all')}
              />

              {categories.map((cat) => (
                <FilterChip
                  key={cat.id}
                  label={cat.name}
                  active={selectedCategory === cat.slug}
                  onClick={() => onSelectCategory(cat.slug)}
                />
              ))}
            </div>

            {activeCategoryObj && (
              <p className="tnx-soft-fade mt-3 text-[13px] text-[var(--color-text-muted)]">
                <span className="font-medium text-[var(--color-text)]">
                  {activeCategoryObj.name}:
                </span>{' '}
                {activeCategoryObj.shortDescription} ({activeCategoryObj.recommendedFor}).
              </p>
            )}
          </div>

          {/* Chỉ báo khi bộ lọc tìm kiếm từ Header đang hoạt động */}
          {hasActiveSearch && (
            <div className="tnx-soft-fade mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-primary-soft)] px-4 py-2.5 text-[13px]">
              <p className="text-[var(--color-text)]">
                Đang lọc theo từ khóa:{' '}
                <strong className="font-semibold">&ldquo;{trimmedSearch}&rdquo;</strong>
                {!isLoading && !error && (
                  <span className="ml-1.5 text-[var(--color-text-muted)]">
                    ({products.length} sản phẩm phù hợp)
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--color-primary)] bg-[var(--color-bg)] px-3 text-[13px] font-medium text-[var(--color-primary)] transition-[background-color,transform,translate,scale] duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-surface)] motion-safe:active:scale-[0.98] lg:min-h-[36px]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Xóa tìm kiếm
                </button>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--btn-radius)] px-2.5 text-[13px] font-medium text-[var(--color-text-muted)] underline underline-offset-4 hover:text-[var(--color-text)] lg:min-h-[36px]"
                  >
                    Đặt lại tất cả
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Trạng thái Loading / Error / Empty / Danh sách sản phẩm */}
          {isLoading ? (
            <div
              className="mt-10 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-4"
              role="status"
              aria-busy="true"
              aria-label="Đang tải danh sách sản phẩm cà phê"
            >
              <ProductCardSkeleton showDetailCta={false} />
              <ProductCardSkeleton showDetailCta={false} />
              <ProductCardSkeleton showDetailCta={false} />
              <ProductCardSkeleton showDetailCta={false} />
            </div>
          ) : error ? (
            <div
              role="alert"
              className="tnx-soft-fade mt-10 flex flex-col items-start justify-between gap-4 rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] p-6 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-display text-[19px] font-medium text-[var(--color-text)]">
                    Chưa thể tải danh sách cà phê
                  </h3>
                  <p className="mt-1 text-[14px] text-[var(--color-text-muted)]">{error}</p>
                </div>
              </div>
              {onRetry && (
                <Button variant="primary" size="sm" onClick={onRetry} className="shrink-0">
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Thử lại
                </Button>
              )}
            </div>
          ) : products.length === 0 ? (
            <div className="tnx-soft-fade mt-10 flex flex-col items-center rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-12 text-center">
              <Coffee
                className="h-8 w-8 text-[var(--color-text-muted)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="mt-4 font-display text-[20px] font-medium text-[var(--color-text)]">
                Chưa có dòng cà phê nào khớp bộ lọc này
              </h3>
              <p className="mt-2 max-w-[44ch] text-[14px] text-[var(--color-text-muted)]">
                Bạn có thể xóa bộ lọc hoặc thử từ khóa khác như &ldquo;Cầu Đất&rdquo;,
                &ldquo;Robusta&rdquo; hay &ldquo;Phin&rdquo;.
              </p>
              {hasActiveFilter && (
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  {hasActiveSearch && (
                    <Button variant="outline" size="sm" onClick={onClearSearch}>
                      <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Xóa tìm kiếm
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={onResetFilters}>
                    <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    Xóa bộ lọc
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="mt-10 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} showDetailCta={false} />
                ))}
              </div>
              <p className="mt-7 text-[12.5px] text-[var(--color-text-muted)]">
                Ảnh chụp hạt cà phê thật dùng làm ảnh minh họa đúng giống hạt (dữ liệu sản phẩm mẫu)
                —{' '}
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
        </ScrollReveal>
      </div>
    </section>
  );
}
