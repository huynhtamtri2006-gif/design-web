import { useRef, useState, type KeyboardEvent } from 'react';
import type { CoffeeOriginRegion, OriginRegionId } from '../../types/coffee';
import { ButtonLink } from '../ui/Button';
import { CoffeeImage } from '../ui/CoffeeImage';
import { ScrollReveal } from '../ui/ScrollReveal';

interface OriginRegionsSectionProps {
  regions: CoffeeOriginRegion[];
}

export function OriginRegionsSection({ regions }: OriginRegionsSectionProps) {
  const [selectedId, setSelectedId] = useState<OriginRegionId>(regions[0]?.id ?? 'cau-dat');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeRegion = regions.find((region) => region.id === selectedId) ?? regions[0];

  if (!activeRegion) return null;

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null;

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % regions.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + regions.length) % regions.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = regions.length - 1;
    }

    if (nextIndex === null) return;

    event.preventDefault();
    const nextRegion = regions[nextIndex];
    if (nextRegion) {
      setSelectedId(nextRegion.id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <section
      id="vung-nguyen-lieu"
      className="scroll-mt-16 border-b border-[var(--color-border)] bg-[var(--color-surface)] py-16 text-[var(--color-text)] lg:scroll-mt-[76px] lg:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="max-w-[58ch]">
            <h2 className="font-display text-[28px] leading-[1.18] font-medium text-[var(--color-text)] sm:text-[38px]">
              Bốn vùng trồng cà phê Việt Nam
            </h2>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[var(--color-text-muted)]">
              Chọn từng vùng nguyên liệu để khám phá khí hậu, giống hạt và hương vị bản địa.
            </p>
          </div>

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Cột trái: Danh sách 4 vùng trồng tương tác (WAI-ARIA Tabs) */}
            <div
              className="border-t border-[var(--color-border)] lg:col-span-5"
              role="tablist"
              aria-label="Bốn vùng trồng cà phê Việt Nam"
            >
              {regions.map((region, index) => {
                const isSelected = region.id === activeRegion.id;
                return (
                  <button
                    key={region.id}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    id={`origin-tab-${region.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`origin-panel-${region.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setSelectedId(region.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={`flex min-h-[60px] w-full cursor-pointer items-baseline justify-between gap-4 border-b border-[var(--color-border)] py-5 text-left transition-[background-color,padding-left,box-shadow] duration-[220ms] ease-[var(--tnx-ease-out-expo)] ${
                      isSelected
                        ? 'bg-[var(--color-bg)] pr-4 pl-5 shadow-[inset_3px_0_0_var(--color-primary)]'
                        : 'bg-transparent px-3.5 hover:bg-[var(--color-bg)]/55 hover:pl-4.5'
                    }`}
                  >
                    <span
                      className={`font-display text-[22px] font-medium transition-colors duration-[var(--tnx-duration-hover)] ${
                        isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'
                      }`}
                    >
                      {region.regionName}
                    </span>
                    <span className="shrink-0 text-[13px] text-[var(--color-text-muted)]">
                      {region.province}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Cột phải: Khung ảnh cảnh quan 16:10 + thông tin vùng trồng kèm Origin Crossfade */}
            <div
              id={`origin-panel-${activeRegion.id}`}
              role="tabpanel"
              aria-labelledby={`origin-tab-${activeRegion.id}`}
              tabIndex={0}
              className="overflow-hidden rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-bg)] lg:col-span-7"
            >
              <div key={activeRegion.id} className="tnx-panel-swap">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--tnx-parchment-tint)]">
                  <CoffeeImage
                    src={activeRegion.imageUrl}
                    alt={activeRegion.imageAlt}
                    width={activeRegion.imageWidth}
                    height={activeRegion.imageHeight}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                    fallbackClassName="h-full w-full"
                    fallbackTitle={activeRegion.regionName}
                    fallbackSubtitle="Ảnh cảnh quan địa phương đang tạm gián đoạn."
                  />
                </div>

                <div className="p-5 sm:p-7">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="font-display text-[26px] leading-[1.2] font-medium text-[var(--color-text)] sm:text-[28px]">
                      {activeRegion.regionName}
                    </h3>
                    <span className="text-[13px] font-semibold text-[var(--color-primary)]">
                      {activeRegion.province}
                    </span>
                  </div>

                  <p className="mt-2 text-[13px] font-semibold text-[var(--color-highlight)]">
                    {activeRegion.signatureBeans}
                  </p>

                  <p className="mt-3 text-[14.5px] leading-[1.7] text-[var(--color-text-muted)]">
                    {activeRegion.storyNote}
                  </p>

                  <p className="mt-3 text-[13.5px] leading-[1.6] text-[var(--color-text)]">
                    <strong className="font-semibold">Đặc trưng vị: </strong>
                    <span className="text-[var(--color-text-muted)]">
                      {activeRegion.tastingCharacter}
                    </span>
                  </p>

                  <div className="mt-5">
                    <ButtonLink to={`/products?origin=${activeRegion.id}`} variant="primary" size="md">
                      Xem cà phê vùng {activeRegion.regionName}
                    </ButtonLink>
                  </div>

                  <p className="mt-4 text-[12px] leading-relaxed text-[var(--color-text-muted)]">
                    {activeRegion.imageCaption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
