import { useRef, useState, type KeyboardEvent } from 'react';
import {
  formatVnd,
  getFormatLabel,
  getLowestPrice,
  getProductBySlug,
} from '../../services/productService';
import type { BrewMethodId, TasteGuideProfile } from '../../types/coffee';
import { BrewMethodIcon } from '../ui/BrewMethodIcon';
import { ButtonLink } from '../ui/Button';
import { CoffeeImage } from '../ui/CoffeeImage';
import { FlavorProfileBar } from '../ui/FlavorProfileBar';
import { ScrollReveal } from '../ui/ScrollReveal';

interface TasteGuideSectionProps {
  guides: TasteGuideProfile[];
}

export function TasteGuideSection({ guides }: TasteGuideSectionProps) {
  const [selectedId, setSelectedId] = useState<BrewMethodId>(guides[0]?.id ?? 'phin');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeGuide = guides.find((guide) => guide.id === selectedId) ?? guides[0];
  const recommendedProduct = activeGuide
    ? getProductBySlug(activeGuide.recommendedProductSlug)
    : undefined;

  if (!activeGuide) return null;

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null;

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % guides.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + guides.length) % guides.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = guides.length - 1;
    }

    if (nextIndex === null) return;

    event.preventDefault();
    const nextGuide = guides[nextIndex];
    if (nextGuide) {
      setSelectedId(nextGuide.id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <section
      id="chon-gu"
      data-surface="dark"
      className="scroll-mt-16 border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark)] py-16 text-[var(--color-text-on-dark)] lg:scroll-mt-[76px] lg:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="max-w-[58ch]">
            <h2 className="font-display text-[28px] leading-[1.18] font-medium text-[var(--color-text-on-dark)] sm:text-[38px]">
              Chọn gu theo dụng cụ pha
            </h2>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[var(--color-text-on-dark-muted)]">
              Chọn phương pháp pha bạn quen dùng để xem hồ sơ hương vị và dòng hạt phù hợp.
            </p>
          </div>

          <div className="mt-10 grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Cột trái: Danh sách phương pháp pha kiểu thực đơn biên tập (WAI-ARIA Tabs) */}
            <div
              className="border-t border-[var(--color-border-dark)] lg:col-span-5"
              role="tablist"
              aria-label="Chọn phương pháp pha cà phê"
            >
              {guides.map((guide, index) => {
                const isSelected = guide.id === activeGuide.id;
                return (
                  <button
                    key={guide.id}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    id={`taste-tab-${guide.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`taste-panel-${guide.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setSelectedId(guide.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={`flex min-h-[64px] w-full cursor-pointer items-start gap-4 border-b border-[var(--color-border-dark)] py-5 text-left transition-[background-color,padding-left,box-shadow] duration-[220ms] ease-[var(--tnx-ease-out-expo)] ${
                      isSelected
                        ? 'bg-[var(--tnx-antique-brass)]/10 pr-4 pl-5 shadow-[inset_2.5px_0_0_var(--color-highlight-on-dark)]'
                        : 'bg-transparent px-3.5 hover:bg-[var(--tnx-ivory-paper)]/[0.03] hover:pl-4.5'
                    }`}
                  >
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-[var(--tnx-duration-hover)] ${
                        isSelected
                          ? 'border-[var(--color-highlight-on-dark)] bg-[var(--tnx-antique-brass)]/14 text-[var(--color-highlight-on-dark)]'
                          : 'border-[var(--color-border-dark)] text-[var(--color-text-on-dark)]/75'
                      }`}
                    >
                      <BrewMethodIcon method={guide.id} className="h-6 w-6" />
                    </span>

                    <span>
                      <span
                        className={`block font-display text-[19px] font-medium transition-colors duration-[var(--tnx-duration-hover)] ${
                          isSelected
                            ? 'text-[var(--color-highlight-on-dark)]'
                            : 'text-[var(--color-text-on-dark)]'
                        }`}
                      >
                        {guide.title}
                      </span>
                      <span className="mt-1 block text-[13px] text-[var(--color-text-on-dark-muted)]">
                        {guide.subtitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Cột phải: Editorial Tasting Sheet thoáng, không khung hộp dashboard */}
            <div
              id={`taste-panel-${activeGuide.id}`}
              role="tabpanel"
              aria-labelledby={`taste-tab-${activeGuide.id}`}
              tabIndex={0}
              className="flex flex-col justify-between pt-1 lg:col-span-7 lg:min-h-[410px] lg:pl-2"
            >
              <div>
                <div key={activeGuide.id} className="tnx-panel-swap">
                  <div className="flex items-center gap-4">
                    <div
                      aria-hidden="true"
                      className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border border-[var(--color-border-dark-strong)] bg-[var(--tnx-antique-brass)]/10 text-[var(--color-highlight-on-dark)]"
                    >
                      <BrewMethodIcon method={activeGuide.id} className="h-7 w-7" />
                    </div>
                    <div>
                      <h3 className="font-display text-[25px] leading-[1.2] font-medium text-[var(--color-text-on-dark)] sm:text-[27px]">
                        {activeGuide.title}
                      </h3>
                      <p className="mt-1 text-[13.5px] text-[var(--color-highlight-on-dark)]">
                        {activeGuide.vesselNote}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 max-w-[54ch] text-[15.5px] leading-[1.7] text-[var(--color-text-on-dark-muted)]">
                    {activeGuide.flavorSummary}
                  </p>

                  <dl className="mt-6 grid gap-5 border-y border-[var(--color-border-dark)] py-4.5 text-[14px] sm:grid-cols-2">
                    <div>
                      <dt className="text-[12px] text-[var(--color-highlight-on-dark)]">
                        Mức rang gợi ý
                      </dt>
                      <dd className="mt-1 font-medium text-[var(--color-text-on-dark)]">
                        {activeGuide.roastRecommendation}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[12px] text-[var(--color-highlight-on-dark)]">
                        Cỡ xay khuyến nghị
                      </dt>
                      <dd className="mt-1 font-medium text-[var(--color-text-on-dark)]">
                        {activeGuide.grindRecommendation}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Giữ nguyên instance FlavorProfileBar để thanh Đồng cổ trượt scaleX mượt khi đổi tab */}
                <div className="mt-6">
                  <FlavorProfileBar
                    acidity={activeGuide.acidity}
                    bitterness={activeGuide.bitterness}
                    body={activeGuide.body}
                    surface="dark"
                  />
                </div>
              </div>

              {recommendedProduct && (
                <div
                  key={`${activeGuide.id}-${recommendedProduct.slug}`}
                  className="tnx-panel-swap mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-dark)] pt-6"
                >
                  <div className="flex items-center gap-4">
                    <CoffeeImage
                      src={recommendedProduct.imageUrl}
                      alt={recommendedProduct.imageAlt}
                      width={recommendedProduct.imageWidth}
                      height={recommendedProduct.imageHeight}
                      loading="lazy"
                      decoding="async"
                      compactFallback
                      className="aspect-[4/5] w-14 shrink-0 rounded-[3px] border border-[var(--color-border-dark-strong)] object-cover"
                      fallbackClassName="aspect-[4/5] w-14 shrink-0 rounded-[3px] border border-[var(--color-border-dark-strong)]"
                    />
                    <div>
                      <p className="text-[12px] text-[var(--color-highlight-on-dark)]">
                        Dòng hạt gợi ý
                      </p>
                      <p className="mt-0.5 font-display text-[19px] font-medium text-[var(--color-text-on-dark)]">
                        {recommendedProduct.name}
                      </p>
                      <p className="text-[13px] text-[var(--color-text-on-dark-muted)] tabular-nums">
                        Từ {formatVnd(getLowestPrice(recommendedProduct))} ·{' '}
                        {getFormatLabel(recommendedProduct.format)}
                      </p>
                    </div>
                  </div>

                  <ButtonLink
                    to={`/products/${recommendedProduct.slug}`}
                    variant="ivory"
                    size="md"
                  >
                    Xem chi tiết
                  </ButtonLink>
                </div>
              )}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
