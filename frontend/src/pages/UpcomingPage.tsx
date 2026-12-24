import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Compass } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { CoffeeImage } from '../components/ui/CoffeeImage';
import { FlavorProfileBar } from '../components/ui/FlavorProfileBar';
import { PageBanner } from '../components/ui/PageBanner';
import {
  formatVnd,
  getFormatLabel,
  getProductBySlug,
  isProductOutOfStock,
} from '../services/productService';

interface UpcomingPageProps {
  title: string;
  phaseLabel: string;
  description: string;
  isNotFound?: boolean;
}

/**
 * Trang 404 (Không tìm thấy trang) và trang dự phòng trung thực.
 * Đồng bộ phong cách Dark Cinematic Luxury với Banner Espresso Đậm và khung khôi phục trên nền Kem.
 */
export function UpcomingPage({
  title,
  phaseLabel,
  description,
  isNotFound = false,
}: UpcomingPageProps) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q');

  const previewProduct = slug ? getProductBySlug(slug) : undefined;
  const outOfStock = previewProduct ? isProductOutOfStock(previewProduct) : false;

  return (
    <div className="flex flex-1 flex-col bg-[var(--color-bg)]">
      <PageBanner
        maxWidth="reading"
        breadcrumbs={[
          { label: 'Trang chủ', to: '/' },
          { label: isNotFound ? '404 · Không tìm thấy trang' : phaseLabel },
        ]}
        badge={
          <span className="inline-flex items-center gap-2 rounded-[var(--badge-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--color-surface-dark)]/70 px-3 py-1 text-[12px] font-medium text-[var(--color-highlight-on-dark)]">
            {isNotFound ? (
              <Compass className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{isNotFound ? '404 · Không tìm thấy trang' : phaseLabel}</span>
          </span>
        }
        title={previewProduct ? previewProduct.name : title}
        description={description}
      />

      <section className="flex flex-1 items-center py-12 lg:py-16">
        <div className="mx-auto w-full max-w-[960px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
            {query && (
              <p className="mb-5 text-[14px] text-[var(--color-text)]">
                Từ khóa bạn vừa nhập: <strong>&ldquo;{query}&rdquo;</strong>
              </p>
            )}

            {previewProduct ? (
              <div className="grid gap-6 rounded-[var(--tnx-radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-5 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <figure className="m-0">
                    <CoffeeImage
                      src={previewProduct.imageUrl}
                      alt={previewProduct.imageAlt}
                      width={previewProduct.imageWidth}
                      height={previewProduct.imageHeight}
                      decoding="async"
                      className="aspect-[4/5] w-full rounded-[var(--tnx-radius-xs)] border border-[var(--tnx-lacquer-ink)]/10 object-cover"
                      fallbackClassName="aspect-[4/5] w-full rounded-[var(--tnx-radius-xs)] border border-[var(--color-border)]"
                      fallbackTitle={previewProduct.name}
                      fallbackSubtitle={
                        outOfStock
                          ? 'Tạm hết hàng · Ảnh đang tạm gián đoạn'
                          : 'Ảnh minh họa hạt cà phê đang tạm gián đoạn'
                      }
                    />
                    <figcaption className="mt-2 text-[11.5px] text-[var(--color-text-muted)]">
                      {previewProduct.imageCaption}
                    </figcaption>
                  </figure>
                </div>
                <div className="flex flex-col justify-between sm:col-span-7">
                  <div>
                    <p className="text-[13px] text-[var(--color-text-muted)]">
                      {getFormatLabel(previewProduct.format)} · {previewProduct.origin} ·{' '}
                      {previewProduct.roastLabel}
                    </p>
                    <p className="mt-2 text-[14px] text-[var(--color-text)]">
                      {previewProduct.shortDescription}
                    </p>
                    <p className="mt-2 text-[13px] text-[var(--color-text-muted)]">
                      <strong>Giống hạt:</strong> {previewProduct.beanType} ·{' '}
                      <strong>Sơ chế:</strong> {previewProduct.processMethod}
                    </p>

                    <div className="mt-4">
                      <FlavorProfileBar
                        acidity={previewProduct.acidityScore}
                        bitterness={previewProduct.bitternessScore}
                        body={previewProduct.bodyScore}
                        compact
                      />
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[var(--color-border)] pt-3">
                    <p className="text-[12px] font-medium text-[var(--color-text-muted)]">
                      Quy cách và giá tham khảo (dữ liệu mẫu):
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[13px] tabular-nums">
                      {previewProduct.variants.map((variant) => (
                        <li key={variant.id} className="flex justify-between">
                          <span>Gói {variant.weightGrams}g</span>
                          <span className="font-medium text-[var(--color-text)]">
                            {formatVnd(variant.price)}{' '}
                            {variant.stockQuantity <= 0 && (
                              <span className="text-[var(--color-error)]">(Tạm hết hàng)</span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {outOfStock && (
                      <p className="mt-2 text-[12px] text-[var(--color-error)]">
                        Dòng hạt mẫu này hiện đang ở trạng thái tạm hết hàng.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="font-display text-[22px] font-medium text-[var(--color-text)]">
                  Gợi ý đường dẫn nhanh tại TIỆM NGÀY XƯA
                </p>
                <p className="max-w-[58ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                  Bạn có thể quay về Trang chủ để xem toàn cảnh không gian tiệm, hoặc vào thẳng Cửa
                  hàng để lọc các dòng cà phê hạt nguyên chất và rang xay.
                </p>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/products" variant="primary" size="md">
                <span>Khám phá Cửa hàng</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink to="/" variant="outline" size="md">
                Quay về Trang chủ
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
