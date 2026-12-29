import { useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Compass } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { PageBanner } from '../components/ui/PageBanner';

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
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q');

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
        title={title}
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

            <div className="space-y-3">
              <p className="font-display text-[22px] font-medium text-[var(--color-text)]">
                Gợi ý đường dẫn nhanh tại TIỆM NGÀY XƯA
              </p>
              <p className="max-w-[58ch] text-[15px] leading-[1.7] text-[var(--color-text-muted)]">
                Bạn có thể quay về Trang chủ để xem toàn cảnh không gian tiệm, hoặc vào thẳng Cửa
                hàng để lọc các dòng cà phê hạt nguyên chất và rang xay.
              </p>
            </div>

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
