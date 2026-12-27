import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTilt } from '../../hooks/useTilt';
import {
  formatVnd,
  getFormatLabel,
  getLowestPrice,
  isProductOutOfStock,
} from '../../services/productService';
import type { CoffeeProduct } from '../../types/coffee';
import { CoffeeImage } from '../ui/CoffeeImage';

interface ProductCardProps {
  product: CoffeeProduct;
  showDetailCta?: boolean;
}

/**
 * Thẻ sản phẩm cà phê dùng chung cho Trang chủ, Trang Cửa hàng (/products) và Sản phẩm liên quan.
 * - Tích hợp 3D Tilt Product Card (Hiệu ứng A — góc tối đa 6°, ánh sáng Đồng cổ, tắt trên touch/reduced-motion).
 * - Khung ảnh mảnh nhẹ, giữ tỷ lệ 4:5 không méo cho bộ ảnh hạt cà phê thật.
 * - Bấm trực tiếp vào hình ảnh hoặc tên sản phẩm đều mở trang chi tiết; giữ 1 điểm dừng Tab chuẩn Accessibility.
 */
export function ProductCard({ product, showDetailCta = true }: ProductCardProps) {
  const outOfStock = isProductOutOfStock(product);
  const lowestPrice = getLowestPrice(product);
  const formatLabel = getFormatLabel(product.format);
  const detailPath = `/products/${product.slug}`;

  const { containerRef, surfaceRef, handlePointerMove, handlePointerLeave } =
    useTilt<HTMLElement, HTMLDivElement>({ maxTiltDeg: 6 });

  return (
    <article
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onBlur={handlePointerLeave}
      className="tnx-tilt-slot group relative flex w-full flex-col"
    >
      <div
        ref={surfaceRef}
        className="tnx-tilt-surface flex flex-1 flex-col rounded-[var(--card-radius)] p-2 -m-2 transition-colors duration-[var(--tnx-duration-hover)] motion-safe:active:scale-[0.988]"
      >
        {/* Ánh sáng Đồng cổ phản hồi theo tọa độ con trỏ (Desktop only) */}
        <div className="tnx-tilt-sheen" aria-hidden="true" />

        <Link
          to={detailPath}
          tabIndex={-1}
          aria-label={product.name}
          className="tnx-tilt-layer-img relative block overflow-hidden rounded-[var(--card-radius)] border border-[var(--tnx-lacquer-ink)]/10 bg-[var(--color-surface)] transition-colors duration-[var(--tnx-duration-hover)] group-hover:border-[var(--color-primary)]/40"
        >
          <CoffeeImage
            src={product.imageUrl}
            alt={product.imageAlt}
            width={product.imageWidth}
            height={product.imageHeight}
            loading="lazy"
            decoding="async"
            className={`aspect-[4/5] w-full object-cover motion-safe:transition-transform motion-safe:duration-[560ms] motion-safe:ease-[var(--tnx-ease-out-expo)] ${
              outOfStock
                ? 'opacity-90 saturate-[0.84] motion-safe:group-hover:scale-[1.025]'
                : 'motion-safe:group-hover:scale-[1.045]'
            }`}
            fallbackClassName="aspect-[4/5] w-full border border-[var(--color-border)]"
            fallbackTitle={product.name}
            fallbackSubtitle={
              outOfStock
                ? 'Tạm hết hàng · Ảnh đang tạm gián đoạn'
                : 'Ảnh minh họa hạt cà phê đang tạm gián đoạn'
            }
          />
          {outOfStock ? (
            <span className="absolute top-3 left-3 rounded-[3px] bg-[var(--color-surface-dark-deep)]/82 px-2.5 py-1 text-[11.5px] font-medium tracking-[0.01em] text-[var(--color-text-on-dark)] backdrop-blur-xs">
              Tạm hết hàng
            </span>
          ) : (
            product.badgeText && (
              <span className="absolute top-3 left-3 rounded-[3px] bg-[var(--color-accent)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-text-on-dark)]">
                {product.badgeText}
              </span>
            )
          )}
        </Link>

        <div className="tnx-tilt-layer-meta mt-3.5 flex flex-1 flex-col">
          <p className="text-[12.5px] text-[var(--color-text-muted)]">
            {product.origin} · {formatLabel}
          </p>

          <h3 className="mt-1.5 font-display text-[19.5px] leading-[1.3] font-medium text-[var(--color-text)]">
            <Link
              to={detailPath}
              className="inline-flex items-baseline gap-1 rounded-[2px] transition-colors duration-[var(--tnx-duration-hover)] group-hover:text-[var(--color-primary-bright)] hover:text-[var(--color-primary-bright)]"
            >
              <span>{product.name}</span>
            </Link>
          </h3>

          <div className="tnx-tilt-layer-footer mt-auto pt-3.5">
            <div className="flex items-baseline justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-[14px]">
              <span className="font-semibold text-[var(--color-text)] tabular-nums">
                Từ {formatVnd(lowestPrice)}
              </span>
              {showDetailCta && (
                <Link
                  to={detailPath}
                  tabIndex={-1}
                  className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[var(--color-primary)] transition-colors duration-[var(--tnx-duration-hover)] hover:text-[var(--color-primary-bright)]"
                >
                  <span>Xem chi tiết</span>
                  <ChevronRight
                    className="h-3.5 w-3.5 motion-safe:transition-transform motion-safe:duration-[var(--tnx-duration-hover)] motion-safe:group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ showDetailCta = true }: { showDetailCta?: boolean }) {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <div className="aspect-[4/5] w-full rounded-[var(--card-radius)] bg-[var(--tnx-parchment-tint)] motion-safe:animate-pulse" />
      <div className="mt-3.5 space-y-2">
        <div className="h-3.5 w-3/5 rounded-[var(--tnx-radius-xs)] bg-[var(--tnx-parchment-tint)] motion-safe:animate-pulse" />
        <div className="h-5 w-4/5 rounded-[var(--tnx-radius-xs)] bg-[var(--tnx-parchment-tint)] motion-safe:animate-pulse" />
        <div className="mt-4 flex justify-between border-t border-[var(--color-border)] pt-3">
          <div className="h-4 w-24 rounded-[var(--tnx-radius-xs)] bg-[var(--tnx-parchment-tint)] motion-safe:animate-pulse" />
          {showDetailCta && (
            <div className="h-3.5 w-20 rounded-[var(--tnx-radius-xs)] bg-[var(--tnx-parchment-tint)] motion-safe:animate-pulse" />
          )}
        </div>
      </div>
    </div>
  );
}
