import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import {
  formatVnd,
  getFormatLabel,
  recommendCoffeeByTaste,
} from '../../services/productService';
import type {
  BrewMethodId,
  CoffeeProduct,
  SensoryScore,
  TasteGuideProfile,
  TastePreferenceVector,
} from '../../types/coffee';
import { BrewMethodIcon } from '../ui/BrewMethodIcon';
import { Button, ButtonLink } from '../ui/Button';
import { CoffeeImage } from '../ui/CoffeeImage';
import { ScrollReveal } from '../ui/ScrollReveal';

interface TasteGuideSectionProps {
  guides: TasteGuideProfile[];
  products: readonly CoffeeProduct[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const SCORE_STEPS: readonly SensoryScore[] = [1, 2, 3, 4, 5];

function scoreFromClientX(trackEl: HTMLDivElement, clientX: number): SensoryScore {
  const rect = trackEl.getBoundingClientRect();
  if (rect.width <= 0) return 3;
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  const raw = Math.ceil(ratio * 5);
  return Math.min(5, Math.max(1, raw || 1)) as SensoryScore;
}

interface InteractiveTasteBarProps {
  id: string;
  label: string;
  value: SensoryScore;
  defaultValue: SensoryScore;
  onChange: (next: SensoryScore) => void;
}

/**
 * Thanh điều chỉnh cảm quan 5 đoạn tương tác chuẩn Dark Cinematic Luxury.
 * Hỗ trợ bấm trực tiếp từng đoạn, kéo chuột/cảm ứng (Pointer Capture) và bàn phím WAI-ARIA slider.
 */
function InteractiveTasteBar({
  id,
  label,
  value,
  defaultValue,
  onChange,
}: InteractiveTasteBarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const isModified = value !== defaultValue;

  function applyPointerPosition(clientX: number) {
    const track = trackRef.current;
    if (!track) return;
    const nextScore = scoreFromClientX(track, clientX);
    if (nextScore !== value) {
      onChange(nextScore);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.focus();
    applyPointerPosition(event.clientX);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    applyPointerPosition(event.clientX);
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      next = Math.min(5, value + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      next = Math.max(1, value - 1);
    } else if (event.key === 'Home') {
      next = 1;
    } else if (event.key === 'End') {
      next = 5;
    } else if (event.key >= '1' && event.key <= '5') {
      next = Number(event.key);
    }

    if (next !== null) {
      event.preventDefault();
      onChange(next as SensoryScore);
    }
  }

  return (
    <div className="grid grid-cols-[76px_1fr_36px] items-center gap-3 sm:grid-cols-[84px_1fr_40px] sm:gap-3.5">
      <span
        id={`${id}-label`}
        className="text-[13.5px] font-medium text-[var(--color-text-on-dark-muted)]"
      >
        {label}
      </span>

      <div
        ref={trackRef}
        id={id}
        role="slider"
        tabIndex={0}
        aria-labelledby={`${id}-label`}
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={value}
        aria-valuetext={`${value} trên 5`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="group flex min-h-[44px] cursor-pointer touch-none items-center rounded-[var(--tnx-radius-xs)] px-0.5 select-none"
      >
        <div className="grid w-full grid-cols-5 gap-1.5" aria-hidden="true">
          {SCORE_STEPS.map((step) => {
            const filled = step <= value;
            const isCurrentTip = step === value;
            return (
              <span
                key={step}
                className={`relative block h-2.5 overflow-hidden rounded-[2px] border transition-colors duration-[var(--tnx-duration-fast)] ${
                  filled
                    ? 'border-[var(--color-highlight-on-dark)]/50 bg-[var(--tnx-ivory-paper)]/15'
                    : 'border-[var(--color-border-dark)] bg-[var(--tnx-ivory-paper)]/10 group-hover:border-[var(--color-border-dark-strong)]'
                }`}
              >
                <span
                  className={`block h-full w-full origin-left motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-[var(--tnx-ease-out-expo)] ${
                    isCurrentTip
                      ? 'bg-[var(--tnx-brass-shimmer)]'
                      : 'bg-[var(--color-highlight-on-dark)]'
                  }`}
                  style={{
                    transform: filled ? 'scaleX(1)' : 'scaleX(0)',
                  }}
                />
              </span>
            );
          })}
        </div>
      </div>

      <span
        className={`text-right text-[13px] font-medium tabular-nums transition-colors duration-[var(--tnx-duration-fast)] ${
          isModified
            ? 'text-[var(--tnx-brass-shimmer)]'
            : 'text-[var(--color-text-on-dark-muted)]'
        }`}
      >
        {value}/5
      </span>
    </div>
  );
}

export function TasteGuideSection({
  guides,
  products,
  isLoading = false,
  error = null,
  onRetry,
}: TasteGuideSectionProps) {
  const defaultGuide = guides[0];
  const [selectedId, setSelectedId] = useState<BrewMethodId>(defaultGuide?.id ?? 'phin');
  const [taste, setTaste] = useState<TastePreferenceVector>(() => ({
    acidity: defaultGuide?.acidity ?? 1,
    bitterness: defaultGuide?.bitterness ?? 4,
    body: defaultGuide?.body ?? 5,
  }));
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeGuide = guides.find((guide) => guide.id === selectedId) ?? guides[0];

  const catalogProducts = useMemo(() => [...products], [products]);

  const recommendationResult = useMemo(() => {
    if (!activeGuide) {
      return {
        recommendation: null,
        rankedCandidates: [],
        hasBrewMatch: false,
        reason: 'empty_catalog' as const,
      };
    }
    return recommendCoffeeByTaste({
      brewMethod: activeGuide.id,
      taste,
      products: catalogProducts,
    });
  }, [activeGuide, taste, catalogProducts]);

  if (!activeGuide) return null;

  const isCustomTaste =
    taste.acidity !== activeGuide.acidity ||
    taste.bitterness !== activeGuide.bitterness ||
    taste.body !== activeGuide.body;

  function selectBrewGuide(guide: TasteGuideProfile) {
    setSelectedId(guide.id);
    setTaste({
      acidity: guide.acidity,
      bitterness: guide.bitterness,
      body: guide.body,
    });
  }

  function handleResetTaste() {
    if (!activeGuide) return;
    setTaste({
      acidity: activeGuide.acidity,
      bitterness: activeGuide.bitterness,
      body: activeGuide.body,
    });
  }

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
      selectBrewGuide(nextGuide);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  const matchedCandidate = recommendationResult.recommendation;
  const recommendedProduct = matchedCandidate?.product;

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
              Chọn phương pháp pha quen dùng rồi điều chỉnh độ chua, độ đắng và độ đậm (1–5) để tìm
              dòng cà phê gần nhất với khẩu vị của bạn.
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
                    onClick={() => selectBrewGuide(guide)}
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

            {/* Cột phải: Editorial Tasting Sheet tương tác */}
            <div
              id={`taste-panel-${activeGuide.id}`}
              role="tabpanel"
              aria-labelledby={`taste-tab-${activeGuide.id}`}
              tabIndex={0}
              className="flex flex-col justify-between pt-1 lg:col-span-7 lg:min-h-[430px] lg:pl-2"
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

                {/* Bộ 3 thanh điều chỉnh khẩu vị tương tác 5 đoạn (chuột, cảm ứng, bàn phím) */}
                <div className="mt-6">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12.5px] font-medium text-[var(--color-highlight-on-dark)]">
                      Điều chỉnh khẩu vị mong muốn (bấm, kéo hoặc dùng phím mũi tên)
                    </p>
                    <button
                      type="button"
                      onClick={handleResetTaste}
                      disabled={!isCustomTaste}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--btn-radius)] border px-3 text-[12.5px] font-medium transition-[background-color,border-color,color,opacity] duration-[var(--tnx-duration-fast)] lg:min-h-[34px] ${
                        isCustomTaste
                          ? 'cursor-pointer border-[var(--color-border-dark-strong)] bg-[var(--tnx-antique-brass)]/10 text-[var(--color-highlight-on-dark)] hover:border-[var(--color-highlight-on-dark)] hover:bg-[var(--tnx-antique-brass)]/18'
                          : 'cursor-not-allowed border-[var(--color-border-dark)] text-[var(--color-text-on-dark-subtle)] opacity-55'
                      }`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                      <span>Đặt lại khẩu vị</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    <InteractiveTasteBar
                      id="taste-slider-acidity"
                      label="Độ chua"
                      value={taste.acidity}
                      defaultValue={activeGuide.acidity}
                      onChange={(acidity) => setTaste((prev) => ({ ...prev, acidity }))}
                    />
                    <InteractiveTasteBar
                      id="taste-slider-bitterness"
                      label="Độ đắng"
                      value={taste.bitterness}
                      defaultValue={activeGuide.bitterness}
                      onChange={(bitterness) => setTaste((prev) => ({ ...prev, bitterness }))}
                    />
                    <InteractiveTasteBar
                      id="taste-slider-body"
                      label="Độ đậm"
                      value={taste.body}
                      defaultValue={activeGuide.body}
                      onChange={(body) => setTaste((prev) => ({ ...prev, body }))}
                    />
                  </div>
                </div>
              </div>

              {/* Khu vực kết quả gợi ý cập nhật tức thì (Loading / Error / Matched / Empty) */}
              <div aria-live="polite" aria-atomic="true" className="mt-7 border-t border-[var(--color-border-dark)] pt-6">
                {isLoading ? (
                  <div
                    role="status"
                    aria-busy="true"
                    className="flex items-center gap-4 rounded-[var(--card-radius)] border border-[var(--color-border-dark)] bg-[var(--tnx-ivory-paper)]/[0.03] p-4"
                  >
                    <div className="aspect-[4/5] w-16 shrink-0 rounded-[3px] bg-[var(--tnx-ivory-paper)]/10 motion-safe:animate-pulse" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-3.5 w-32 rounded-[2px] bg-[var(--tnx-ivory-paper)]/10 motion-safe:animate-pulse" />
                      <div className="h-5 w-48 rounded-[2px] bg-[var(--tnx-ivory-paper)]/12 motion-safe:animate-pulse" />
                      <div className="h-3.5 w-40 rounded-[2px] bg-[var(--tnx-ivory-paper)]/8 motion-safe:animate-pulse" />
                    </div>
                  </div>
                ) : error ? (
                  <div
                    role="alert"
                    className="tnx-soft-fade flex flex-col items-start justify-between gap-4 rounded-[var(--card-radius)] border border-[var(--color-accent-on-dark)]/40 bg-[var(--color-accent)]/15 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <AlertCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-highlight-on-dark)]"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-display text-[17px] font-medium text-[var(--color-text-on-dark)]">
                          Chưa thể tải danh mục gợi ý gu cà phê
                        </p>
                        <p className="mt-1 text-[13.5px] leading-[1.6] text-[var(--color-text-on-dark-muted)]">
                          {error}
                        </p>
                      </div>
                    </div>
                    {onRetry && (
                      <Button variant="ivory" size="sm" onClick={onRetry} className="shrink-0">
                        <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        Thử lại
                      </Button>
                    )}
                  </div>
                ) : matchedCandidate && recommendedProduct ? (
                  <div
                    key={`${activeGuide.id}-${recommendedProduct.slug}`}
                    className="tnx-panel-swap flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-4">
                      <CoffeeImage
                        src={recommendedProduct.imageUrl}
                        alt={recommendedProduct.imageAlt}
                        width={recommendedProduct.imageWidth}
                        height={recommendedProduct.imageHeight}
                        loading="lazy"
                        decoding="async"
                        compactFallback
                        className="aspect-[4/5] w-16 shrink-0 rounded-[3px] border border-[var(--color-border-dark-strong)] object-cover"
                        fallbackClassName="aspect-[4/5] w-16 shrink-0 rounded-[3px] border border-[var(--color-border-dark-strong)]"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[12px] text-[var(--color-highlight-on-dark)]">
                            Dòng hạt phù hợp nhất
                          </p>
                          <span
                            className={`inline-flex items-center rounded-[var(--badge-radius)] px-2 py-0.5 text-[11.5px] font-medium ${
                              matchedCandidate.isOutOfStock
                                ? 'border border-[var(--color-accent-on-dark)]/45 bg-[var(--color-accent)]/25 text-[var(--color-text-on-dark)]'
                                : 'border border-[var(--color-highlight-on-dark)]/35 bg-[var(--tnx-shutter-green)]/55 text-[var(--color-text-on-dark)]'
                            }`}
                          >
                            {matchedCandidate.isOutOfStock ? 'Tạm hết hàng' : 'Còn hàng'}
                          </span>
                        </div>

                        <p className="mt-1 font-display text-[20px] leading-[1.28] font-medium text-[var(--color-text-on-dark)]">
                          {recommendedProduct.name}
                        </p>

                        <p className="mt-0.5 text-[13.5px] text-[var(--color-text-on-dark-muted)] tabular-nums">
                          Từ {formatVnd(matchedCandidate.lowestPrice)} ·{' '}
                          {getFormatLabel(recommendedProduct.format)}
                        </p>

                        <p className="mt-1.5 text-[12.5px] text-[var(--color-text-on-dark-subtle)] tabular-nums">
                          Hồ sơ sản phẩm: Chua {recommendedProduct.acidityScore}/5 · Đắng{' '}
                          {recommendedProduct.bitternessScore}/5 · Đậm{' '}
                          {recommendedProduct.bodyScore}/5
                        </p>
                      </div>
                    </div>

                    <ButtonLink
                      to={`/products/${recommendedProduct.slug}`}
                      variant="ivory"
                      size="md"
                      className="w-full shrink-0 sm:w-auto"
                    >
                      Xem chi tiết
                    </ButtonLink>
                  </div>
                ) : (
                  <div
                    role="status"
                    className="tnx-soft-fade flex items-start gap-3 rounded-[var(--card-radius)] border border-[var(--color-border-dark-strong)] bg-[var(--tnx-ivory-paper)]/[0.04] p-4"
                  >
                    <AlertCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-highlight-on-dark)]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-[17px] font-medium text-[var(--color-text-on-dark)]">
                        Chưa có dòng cà phê phù hợp với phương pháp pha này
                      </p>
                      <p className="mt-1 text-[13.5px] leading-[1.6] text-[var(--color-text-on-dark-muted)]">
                        Danh mục hiện tại chưa có sản phẩm đang mở bán hỗ trợ kiểu pha{' '}
                        <span className="text-[var(--color-text-on-dark)]">
                          {activeGuide.title}
                        </span>
                        . Bạn có thể chọn phương pháp pha khác hoặc xem toàn bộ cửa hàng.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
