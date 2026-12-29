import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Button, ButtonLink } from '../components/ui/Button';
import { CoffeeImage } from '../components/ui/CoffeeImage';
import { FlavorProfileBar } from '../components/ui/FlavorProfileBar';
import { useCart } from '../context/CartContext';
import { useRipple } from '../hooks/useRipple';
import { isApiError } from '../services/apiClient';
import {
  fetchProductBySlug,
  fetchRelatedProducts,
  formatVnd,
  getBrewMethodLabel,
  getFormatLabel,
  getGrindOptionsForProduct,
  getOriginIdForProduct,
  isProductOutOfStock,
} from '../services/productService';
import type { CartActionResult } from '../types/cart';
import type { CoffeeProduct, GrindOptionId, ProductVariant } from '../types/coffee';

function RadioOptionButton({
  selected,
  disabled = false,
  onClick,
  children,
  className = '',
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const { ripples, handlePointerDown, handleKeyDown, removeRipple } = useRipple();

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      onPointerDown={(event) => {
        if (!disabled) handlePointerDown(event);
      }}
      onKeyDown={(event) => {
        if (!disabled) handleKeyDown(event);
      }}
      className={`relative min-h-[46px] overflow-hidden rounded-[var(--btn-radius)] border px-4 py-2.5 text-left transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] ${
        disabled
          ? 'cursor-not-allowed border-[var(--color-border)] bg-[var(--color-surface)]/70 text-[var(--color-text-muted)] opacity-60'
          : selected
            ? 'cursor-pointer border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-fg)] motion-safe:active:scale-[0.985]'
            : 'cursor-pointer border-[var(--color-control-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] motion-safe:active:scale-[0.985]'
      } ${className}`}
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
              backgroundColor: selected
                ? 'var(--tnx-ripple-on-primary)'
                : 'var(--tnx-ripple-on-light)',
            }}
          />
        ))}
      </span>
      <span className="relative z-10 block">{children}</span>
    </button>
  );
}

function ProductNotFound({ slug }: { slug?: string }) {
  return (
    <div className="flex flex-1 flex-col bg-[var(--color-bg)]">
      <div
        data-surface="dark"
        className="border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-5"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            surface="dark"
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Cửa hàng cà phê', to: '/products' },
              { label: 'Không tìm thấy sản phẩm' },
            ]}
          />
        </div>
      </div>

      <div className="flex flex-1 items-center py-14 lg:py-20">
        <div className="mx-auto w-full max-w-[760px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
            <div className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] bg-[var(--color-error-soft)] px-3 py-1 text-[12px] font-medium text-[var(--color-error)]">
              <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>404 · Không tìm thấy sản phẩm</span>
            </div>

            <h1 className="mt-4 font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text)] sm:text-[34px]">
              Không tìm thấy dòng cà phê bạn yêu cầu
            </h1>

            <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
              Đường dẫn sản phẩm{slug ? ` "${slug}"` : ''} không tồn tại trong danh mục hiện tại
              hoặc đã thay đổi. Bạn có thể quay lại cửa hàng để xem các dòng cà phê rang mộc sẵn có.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/products" variant="primary" size="md">
                Xem cửa hàng cà phê
              </ButtonLink>
              <ButtonLink to="/" variant="outline" size="md">
                Quay về Trang chủ
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div
      className="flex flex-1 flex-col bg-[var(--color-bg)]"
      role="status"
      aria-busy="true"
      aria-label="Đang tải chi tiết sản phẩm cà phê"
    >
      <div
        data-surface="dark"
        className="border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-3.5 lg:py-4"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            surface="dark"
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Cửa hàng cà phê', to: '/products' },
              { label: 'Đang tải...' },
            ]}
          />
        </div>
      </div>

      <section className="py-10 lg:py-16">
        <div className="mx-auto grid max-w-[1280px] items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <div className="lg:col-span-5">
            <div className="tnx-skeleton aspect-[4/5] w-full rounded-[var(--card-radius)]" />
            <div className="tnx-skeleton mt-4 h-3.5 w-3/4 rounded-[2px]" />
            <div className="mt-9 space-y-3 border-t border-[var(--color-border)] pt-6">
              <div className="tnx-skeleton h-5 w-44 rounded-[2px]" />
              <div className="tnx-skeleton h-10 w-full rounded-[2px]" />
              <div className="tnx-skeleton h-10 w-full rounded-[2px]" />
              <div className="tnx-skeleton h-10 w-full rounded-[2px]" />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="flex gap-2">
              <div className="tnx-skeleton h-6 w-24 rounded-[3px]" />
              <div className="tnx-skeleton h-6 w-36 rounded-[3px]" />
            </div>
            <div className="tnx-skeleton h-4 w-48 rounded-[2px]" />
            <div className="tnx-skeleton h-11 w-4/5 rounded-[2px]" />
            <div className="tnx-skeleton h-9 w-44 rounded-[2px]" />
            <div className="space-y-2 pt-2">
              <div className="tnx-skeleton h-4 w-full rounded-[2px]" />
              <div className="tnx-skeleton h-4 w-11/12 rounded-[2px]" />
            </div>
            <div className="grid gap-2.5 pt-4 sm:grid-cols-3">
              <div className="tnx-skeleton h-16 rounded-[var(--btn-radius)]" />
              <div className="tnx-skeleton h-16 rounded-[var(--btn-radius)]" />
              <div className="tnx-skeleton h-16 rounded-[var(--btn-radius)]" />
            </div>
            <div className="tnx-skeleton mt-4 h-12 w-full max-w-[260px] rounded-[var(--btn-radius)]" />
          </div>
        </div>
      </section>
    </div>
  );
}

function ProductLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col bg-[var(--color-bg)]">
      <div
        data-surface="dark"
        className="border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-5"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            surface="dark"
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Cửa hàng cà phê', to: '/products' },
              { label: 'Chưa thể tải sản phẩm' },
            ]}
          />
        </div>
      </div>

      <div className="flex flex-1 items-center py-14 lg:py-20">
        <div className="mx-auto w-full max-w-[760px] px-4 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="tnx-soft-fade rounded-[var(--card-radius)] border border-[var(--color-error)]/30 bg-[var(--color-error-soft)] p-6 sm:p-10"
          >
            <div className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] bg-[var(--color-bg)] px-3 py-1 text-[12px] font-medium text-[var(--color-error)]">
              <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Chưa thể kết nối máy chủ</span>
            </div>

            <h1 className="mt-4 font-display text-[28px] leading-[1.22] font-medium text-[var(--color-text)] sm:text-[34px]">
              Chưa thể tải thông tin dòng cà phê này
            </h1>

            <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
              {message}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button type="button" variant="primary" size="md" onClick={onRetry}>
                <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
              <ButtonLink to="/products" variant="outline" size="md">
                Quay lại cửa hàng
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductDetailContent({
  product,
  relatedProducts,
}: {
  product: CoffeeProduct;
  relatedProducts: readonly CoffeeProduct[];
}) {
  const { addItem, getVariantQuantityInCart, totalItems } = useCart();
  const outOfStock = isProductOutOfStock(product);
  const grindOptions = useMemo(() => getGrindOptionsForProduct(product), [product]);
  const originId = useMemo(() => getOriginIdForProduct(product), [product]);

  const initialVariant = useMemo<ProductVariant>(() => {
    return product.variants.find((v) => v.stockQuantity > 0) ?? product.variants[0];
  }, [product.variants]);

  const defaultGrindId = useMemo<GrindOptionId>(() => {
    return grindOptions.find((option) => option.isDefault)?.id ?? grindOptions[0]?.id ?? 'whole_bean';
  }, [grindOptions]);

  const [selectedVariantId, setSelectedVariantId] = useState<number>(initialVariant.id);
  const [selectedGrindId, setSelectedGrindId] = useState<GrindOptionId>(defaultGrindId);
  const [quantity, setQuantity] = useState<number>(1);
  const [cartFeedback, setCartFeedback] = useState<{
    tick: number;
    result: CartActionResult;
  } | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? initialVariant;
  const activeGrind =
    grindOptions.find((option) => option.id === selectedGrindId) ?? grindOptions[0];

  const maxStock = selectedVariant.stockQuantity;
  const variantOutOfStock = maxStock <= 0;
  const inCartForVariant = getVariantQuantityInCart(selectedVariant.id);
  const remainingAddable = Math.max(0, maxStock - inCartForVariant);
  const isAtCartLimit = !variantOutOfStock && remainingAddable <= 0;
  const effectiveQuantity = remainingAddable > 0 ? Math.min(quantity, remainingAddable) : 0;
  const isLowStock = maxStock > 0 && maxStock <= 5;
  const formatLabel = getFormatLabel(product.format);

  function handleSelectVariant(variant: ProductVariant) {
    if (variant.stockQuantity <= 0) return;
    setSelectedVariantId(variant.id);
    const remaining = Math.max(1, variant.stockQuantity - getVariantQuantityInCart(variant.id));
    setQuantity((prev) => Math.min(Math.max(1, prev), remaining));
    setCartFeedback(null);
  }

  function handleSelectGrind(grindId: GrindOptionId) {
    if (outOfStock) return;
    setSelectedGrindId(grindId);
    setCartFeedback(null);
  }

  function handleDecreaseQuantity() {
    setQuantity((prev) => Math.max(1, prev - 1));
    setCartFeedback(null);
  }

  function handleIncreaseQuantity() {
    if (remainingAddable <= 0) return;
    setQuantity((prev) => Math.min(remainingAddable, prev + 1));
    setCartFeedback(null);
  }

  function handleAddToCart() {
    if (outOfStock || variantOutOfStock || !activeGrind) return;
    const requestedQty = effectiveQuantity > 0 ? effectiveQuantity : 1;
    const result = addItem(
      {
        productId: product.id,
        variantId: selectedVariant.id,
        grindId: activeGrind.id,
        quantity: requestedQty,
      },
      product,
    );
    setCartFeedback((prev) => ({ tick: (prev?.tick ?? 0) + 1, result }));
    if (result.ok) {
      setQuantity(1);
    }
  }

  return (
    <div className="flex-1 bg-[var(--color-bg)]">
      {/* Dải Breadcrumb nền Espresso Đậm nối liền Header */}
      <div
        data-surface="dark"
        className="border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] py-3.5 lg:py-4"
      >
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            surface="dark"
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Cửa hàng cà phê', to: '/products' },
              { label: product.name },
            ]}
          />

          <Link
            to="/products"
            className="tnx-inline-link inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-[var(--color-highlight-on-dark)] hover:text-[var(--color-text-on-dark)] lg:min-h-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Tất cả sản phẩm</span>
          </Link>
        </div>
      </div>

      {/* Khối chi tiết Luxury Editorial: Ảnh lớn (5/12) & Trải nghiệm chọn mua (7/12) */}
      <section className="border-b border-[var(--color-border)] py-10 lg:py-16">
        <div className="mx-auto grid max-w-[1280px] items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          {/* Cột trái: Khung ảnh lớn 4:5 + Nguồn bản quyền + Bảng thông số hạt */}
          <div className="lg:col-span-5">
            <figure className="m-0">
              <div className="relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--tnx-lacquer-ink)]/10 bg-[var(--color-surface)]">
                <CoffeeImage
                  src={product.imageUrl}
                  alt={product.imageAlt}
                  width={product.imageWidth}
                  height={product.imageHeight}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  className={`aspect-[4/5] w-full object-cover ${
                    outOfStock ? 'opacity-90 saturate-[0.84]' : ''
                  }`}
                  fallbackClassName="aspect-[4/5] w-full"
                  fallbackTitle={product.name}
                  fallbackSubtitle={
                    outOfStock
                      ? 'Tạm hết hàng · Ảnh đang tạm gián đoạn'
                      : 'Ảnh minh họa hạt cà phê đang tạm gián đoạn'
                  }
                />
                {outOfStock && (
                  <span className="absolute top-3.5 left-3.5 rounded-[3px] bg-[var(--color-surface-dark-deep)]/85 px-3 py-1 text-[12px] font-medium text-[var(--color-text-on-dark)] backdrop-blur-xs">
                    Tạm hết hàng
                  </span>
                )}
              </div>
              <figcaption className="mt-3 text-[12px] leading-relaxed text-[var(--color-text-muted)]">
                {product.imageCaption} ·{' '}
                <Link
                  to="/image-sources"
                  className="text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-bright)]"
                >
                  Xem nguồn ảnh &amp; bản quyền
                </Link>
              </figcaption>
            </figure>

            {/* Bảng thông số nguồn gốc & sơ chế biên tập */}
            <div className="mt-9 border-t border-[var(--color-border)] pt-6">
              <h2 className="font-display text-[20px] font-medium text-[var(--color-text)]">
                Thông số hạt &amp; sơ chế
              </h2>
              <dl className="mt-4 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] text-[14px]">
                <div className="grid grid-cols-[124px_1fr] gap-3 py-3">
                  <dt className="text-[var(--color-text-muted)]">Vùng trồng</dt>
                  <dd className="font-medium text-[var(--color-text)]">
                    {originId ? (
                      <Link
                        to={`/products?origin=${originId}`}
                        className="tnx-inline-link inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:text-[var(--color-primary-bright)]"
                      >
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        <span>{product.origin}</span>
                      </Link>
                    ) : (
                      product.origin
                    )}
                  </dd>
                </div>

                <div className="grid grid-cols-[124px_1fr] gap-3 py-3">
                  <dt className="text-[var(--color-text-muted)]">Loại hạt</dt>
                  <dd className="font-medium text-[var(--color-text)]">{product.beanType}</dd>
                </div>

                <div className="grid grid-cols-[124px_1fr] gap-3 py-3">
                  <dt className="text-[var(--color-text-muted)]">Mức độ rang</dt>
                  <dd className="font-medium text-[var(--color-text)]">{product.roastLabel}</dd>
                </div>

                <div className="grid grid-cols-[124px_1fr] gap-3 py-3">
                  <dt className="text-[var(--color-text-muted)]">Sơ chế</dt>
                  <dd className="font-medium text-[var(--color-text)]">{product.processMethod}</dd>
                </div>

                <div className="grid grid-cols-[124px_1fr] gap-3 py-3">
                  <dt className="text-[var(--color-text-muted)]">Kiểu pha hợp</dt>
                  <dd className="flex flex-wrap gap-2">
                    {product.recommendedBrews.map((brew) => (
                      <Link
                        key={brew}
                        to={`/products?brew=${brew}`}
                        className="rounded-[var(--badge-radius)] border border-[var(--color-control-border)] bg-[var(--color-surface)] px-2.5 py-0.5 text-[12.5px] font-medium text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                      >
                        {getBrewMethodLabel(brew)}
                      </Link>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Cột phải: Vùng trồng, Tên, Giá nổi bật, Bộ chọn quy cách/độ xay/số lượng, CTA Ripple & Hồ sơ vị Đồng cổ */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span
                className={`rounded-[3px] px-2.5 py-1 font-medium ${
                  product.format === 'whole_bean'
                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    : 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)]'
                }`}
              >
                {formatLabel}
              </span>

              {outOfStock ? (
                <span className="rounded-[3px] bg-[var(--color-accent-soft)] px-2.5 py-1 font-medium text-[var(--color-accent)]">
                  Tạm hết hàng
                </span>
              ) : isLowStock ? (
                <span className="rounded-[3px] bg-[var(--color-warning-soft)] px-2.5 py-1 font-medium text-[var(--color-warning)]">
                  Sắp hết hàng (còn {maxStock} gói mẫu)
                </span>
              ) : (
                <span className="rounded-[3px] bg-[var(--color-success-soft)] px-2.5 py-1 font-medium text-[var(--color-success)]">
                  Còn hàng (tồn kho mẫu: {maxStock} gói)
                </span>
              )}
            </div>

            {/* Vùng trồng nổi bật ngay trên tên sản phẩm */}
            <p className="mt-4 flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--color-highlight)]">
              <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              {originId ? (
                <Link
                  to={`/products?origin=${originId}`}
                  className="tnx-inline-link text-[var(--color-highlight)] hover:text-[var(--color-primary)]"
                >
                  {product.origin}
                </Link>
              ) : (
                <span>{product.origin}</span>
              )}
              <span aria-hidden="true" className="text-[var(--color-border-strong)]">
                ·
              </span>
              <span className="text-[var(--color-text-muted)]">{product.roastLabel}</span>
            </p>

            <h1 className="mt-2 font-display text-[32px] leading-[1.14] font-medium tracking-[-0.015em] text-[var(--color-text)] sm:text-[42px]">
              {product.name}
            </h1>

            {/* Giá cập nhật động theo biến thể */}
            <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-[var(--color-border)] pb-5">
              <p
                aria-live="polite"
                className="text-[30px] font-semibold text-[var(--color-text)] tabular-nums sm:text-[34px]"
              >
                {formatVnd(selectedVariant.price)}
              </p>
              <span className="text-[13px] text-[var(--color-text-muted)] tabular-nums">
                Gói {selectedVariant.weightGrams}g · Mã {selectedVariant.sku}
              </span>
              <span className="text-[12px] text-[var(--color-text-muted)]">
                (Giá tham khảo mẫu)
              </span>
            </div>

            {/* Mô tả & Nốt hương */}
            <p className="mt-5 max-w-[60ch] text-[15.5px] leading-[1.76] text-[var(--color-text-muted)]">
              {product.shortDescription}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium text-[var(--color-text)]">Nốt hương:</span>
              {product.flavorNotes.map((note) => (
                <span
                  key={note}
                  className="rounded-[3px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[13px] text-[var(--color-text)]"
                >
                  {note}
                </span>
              ))}
            </div>

            {/* 1. Chọn khối lượng */}
            <div className="mt-7">
              <div className="flex items-baseline justify-between gap-2">
                <p
                  id="variant-selector-label"
                  className="text-[13.5px] font-semibold text-[var(--color-text)]"
                >
                  Chọn khối lượng đóng gói
                </p>
                <span className="text-[12.5px] text-[var(--color-text-muted)] tabular-nums">
                  Đang chọn: {selectedVariant.weightGrams}g
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby="variant-selector-label"
                className="mt-3 grid gap-2.5 sm:grid-cols-3"
              >
                {product.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id && variant.stockQuantity > 0;
                  const isDisabled = variant.stockQuantity <= 0;
                  return (
                    <RadioOptionButton
                      key={variant.id}
                      selected={isSelected}
                      disabled={isDisabled}
                      onClick={() => handleSelectVariant(variant)}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[15px] font-semibold tabular-nums">
                          {variant.weightGrams}g
                        </span>
                        <span className="text-[13.5px] font-medium tabular-nums">
                          {formatVnd(variant.price)}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-[12px] tabular-nums ${
                          isSelected
                            ? 'text-[var(--color-text-on-dark-muted)]'
                            : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        {isDisabled ? 'Tạm hết hàng' : `Còn ${variant.stockQuantity} gói (mẫu)`}
                      </p>
                    </RadioOptionButton>
                  );
                })}
              </div>
            </div>

            {/* 2. Chọn dạng hạt & độ xay */}
            {grindOptions.length > 0 && (
              <div className="mt-6">
                <p
                  id="grind-selector-label"
                  className="text-[13.5px] font-semibold text-[var(--color-text)]"
                >
                  Chọn dạng hạt &amp; độ xay
                </p>

                <div
                  role="radiogroup"
                  aria-labelledby="grind-selector-label"
                  className="mt-3 flex flex-wrap gap-2.5"
                >
                  {grindOptions.map((option) => (
                    <RadioOptionButton
                      key={option.id}
                      selected={activeGrind?.id === option.id && !outOfStock}
                      disabled={outOfStock}
                      onClick={() => handleSelectGrind(option.id)}
                    >
                      <span className="text-[13.5px] font-medium">{option.label}</span>
                    </RadioOptionButton>
                  ))}
                </div>

                {activeGrind && (
                  <p className="mt-2.5 text-[13px] leading-[1.6] text-[var(--color-text-muted)]">
                    {activeGrind.hint}
                  </p>
                )}
              </div>
            )}

            {/* 3. Chọn số lượng + Tạm tính */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="product-quantity-value"
                  className="text-[13.5px] font-semibold text-[var(--color-text)]"
                >
                  Số lượng
                </label>
                <span className="text-[12.5px] text-[var(--color-text-muted)] tabular-nums">
                  {variantOutOfStock
                    ? 'Không thể chọn số lượng do sản phẩm tạm hết hàng'
                    : isAtCartLimit
                      ? `Đã có đủ ${inCartForVariant}/${maxStock} gói quy cách này trong giỏ hàng`
                      : inCartForVariant > 0
                        ? `Trong giỏ: ${inCartForVariant} gói · Có thể thêm tối đa ${remainingAddable} gói nữa`
                        : `Tối đa ${maxStock} gói theo tồn kho mẫu`}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center rounded-[var(--btn-radius)] border border-[var(--color-control-border)] bg-[var(--color-bg)]">
                  <button
                    type="button"
                    onClick={handleDecreaseQuantity}
                    disabled={variantOutOfStock || isAtCartLimit || effectiveQuantity <= 1}
                    aria-label="Giảm số lượng"
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                  <output
                    id="product-quantity-value"
                    aria-live="polite"
                    className="min-w-[50px] text-center text-[15px] font-semibold text-[var(--color-text)] tabular-nums"
                  >
                    {variantOutOfStock || isAtCartLimit ? 0 : effectiveQuantity}
                  </output>
                  <button
                    type="button"
                    onClick={handleIncreaseQuantity}
                    disabled={
                      variantOutOfStock || isAtCartLimit || effectiveQuantity >= remainingAddable
                    }
                    aria-label="Tăng số lượng"
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-[var(--color-text)] transition-colors duration-[var(--tnx-duration-fast)] hover:bg-[var(--color-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>

                {!variantOutOfStock && effectiveQuantity > 1 && (
                  <p className="text-[14px] text-[var(--color-text-muted)] tabular-nums">
                    Tạm tính:{' '}
                    <strong className="font-semibold text-[var(--color-text)]">
                      {formatVnd(selectedVariant.price * effectiveQuantity)}
                    </strong>
                  </p>
                )}
              </div>
            </div>

            {/* 4. Nút Thêm vào giỏ hàng (Ripple Effect) + Phản hồi thực tế */}
            <div className="mt-8 border-t border-[var(--color-border)] pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={outOfStock || variantOutOfStock || isAtCartLimit}
                  onClick={handleAddToCart}
                  className="w-full sm:w-auto sm:min-w-[250px]"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {outOfStock || variantOutOfStock
                      ? 'Tạm hết hàng'
                      : isAtCartLimit
                        ? 'Đã đạt tối đa tồn kho trong giỏ'
                        : 'Thêm vào giỏ hàng'}
                  </span>
                </Button>

                {totalItems > 0 && (
                  <ButtonLink
                    to="/cart"
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto"
                  >
                    Xem giỏ hàng ({totalItems})
                  </ButtonLink>
                )}
              </div>

              {cartFeedback && (
                <div
                  key={cartFeedback.tick}
                  role={cartFeedback.result.ok ? 'status' : 'alert'}
                  aria-live="polite"
                  className={`tnx-soft-fade mt-4 flex items-start gap-3 rounded-[var(--tnx-radius-sm)] border p-4 text-[13.5px] leading-[1.65] text-[var(--color-text)] ${
                    cartFeedback.result.ok
                      ? 'border-[var(--color-success)]/35 bg-[var(--color-success-soft)]'
                      : 'border-[var(--color-error)]/35 bg-[var(--color-error-soft)]'
                  }`}
                >
                  {cartFeedback.result.ok ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex-1">
                    <p className="font-medium text-[var(--color-text)]">
                      {cartFeedback.result.message}
                    </p>
                    {cartFeedback.result.ok && (
                      <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
                        Giỏ hàng được lưu tự động trên trình duyệt và đồng bộ giá theo danh mục hiện
                        tại.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 5. Hồ sơ hương vị trên thẻ Nâu Espresso với thanh màu Đồng cổ */}
            <div
              data-surface="dark"
              className="mt-8 rounded-[var(--card-radius)] border border-[var(--color-border-dark)] bg-[var(--color-surface-dark)] p-6 text-[var(--color-text-on-dark)]"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-dark)] pb-3">
                <h2 className="font-display text-[19px] font-medium text-[var(--color-text-on-dark)]">
                  Hồ sơ hương vị đặc trưng
                </h2>
                <span className="text-[12px] text-[var(--color-highlight-on-dark)]">
                  {product.roastLabel}
                </span>
              </div>
              <FlavorProfileBar
                acidity={product.acidityScore}
                bitterness={product.bitternessScore}
                body={product.bodyScore}
                surface="dark"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Sản phẩm liên quan trên nền Be ấm đồng bộ phong cách biên tập */}
      {relatedProducts.length > 0 && (
        <section className="bg-[var(--color-surface)] py-14 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-[26px] leading-[1.2] font-medium text-[var(--color-text)] sm:text-[34px]">
                  Các dòng cà phê khác tại tiệm
                </h2>
                <p className="mt-2 text-[14.5px] text-[var(--color-text-muted)]">
                  Gợi ý theo kiểu pha và mức rang gần với dòng hạt bạn đang xem.
                </p>
              </div>
              <Link
                to="/products"
                className="tnx-inline-link group inline-flex min-h-[44px] items-center gap-1.5 self-start text-[14px] font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-bright)] sm:self-auto lg:min-h-0"
              >
                <span>Xem toàn bộ cửa hàng</span>
                <ArrowRight
                  className="h-4 w-4 motion-safe:transition-transform motion-safe:duration-[var(--tnx-duration-hover)] motion-safe:group-hover:translate-x-0.5"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </Link>
            </div>

            <div className="mt-9 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

type ProductDetailStatus = 'loading' | 'ready' | 'not_found' | 'error';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { catalogVersion, refreshCatalog } = useCart();

  const [status, setStatus] = useState<ProductDetailStatus>(slug ? 'loading' : 'not_found');
  const [product, setProduct] = useState<CoffeeProduct | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<CoffeeProduct[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!slug) {
      setStatus('not_found');
      setProduct(null);
      setRelatedProducts([]);
      setErrorMessage(null);
      return undefined;
    }

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;

    setStatus('loading');
    setErrorMessage(null);

    void Promise.allSettled([
      fetchProductBySlug(slug, { signal: controller.signal }),
      fetchRelatedProducts(slug, 3, { signal: controller.signal }),
    ]).then(([productOutcome, relatedOutcome]) => {
      if (requestId !== requestIdRef.current) return;

      if (productOutcome.status === 'rejected') {
        const err = productOutcome.reason;
        if (isApiError(err) && err.isAborted) return;
        setProduct(null);
        setRelatedProducts([]);
        setErrorMessage(
          isApiError(err)
            ? err.message
            : 'Chưa thể tải thông tin sản phẩm lúc này. Vui lòng nhấn Thử lại.',
        );
        setStatus('error');
        return;
      }

      const loadedProduct = productOutcome.value;
      if (!loadedProduct || loadedProduct.variants.length === 0) {
        setProduct(null);
        setRelatedProducts([]);
        setErrorMessage(null);
        setStatus('not_found');
        return;
      }

      setProduct(loadedProduct);
      setRelatedProducts(relatedOutcome.status === 'fulfilled' ? relatedOutcome.value : []);
      setErrorMessage(null);
      setStatus('ready');
    });

    return () => {
      controller.abort();
    };
  }, [slug, catalogVersion, retryTick]);

  function handleRetry() {
    setRetryTick((prev) => prev + 1);
    void refreshCatalog();
  }

  if (status === 'loading') {
    return <ProductDetailSkeleton />;
  }

  if (status === 'error') {
    return (
      <ProductLoadError
        message={
          errorMessage ?? 'Chưa thể tải thông tin sản phẩm lúc này. Vui lòng nhấn Thử lại.'
        }
        onRetry={handleRetry}
      />
    );
  }

  if (status === 'not_found' || !product) {
    return <ProductNotFound slug={slug} />;
  }

  return (
    <ProductDetailContent
      key={`${product.slug}-${catalogVersion}`}
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}
