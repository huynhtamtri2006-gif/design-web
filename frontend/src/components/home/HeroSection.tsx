import { useEffect, useRef } from 'react';
import { Button, ButtonLink } from '../ui/Button';
import { CoffeeImage } from '../ui/CoffeeImage';

interface HeroSectionProps {
  onExploreProducts: () => void;
}

export function HeroSection({ onExploreProducts }: HeroSectionProps) {
  const parallaxWrapRef = useRef<HTMLDivElement>(null);

  /* Parallax nhẹ trên màn hình desktop, tắt hoàn toàn trên mobile và khi bật prefers-reduced-motion */
  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let ticking = false;
    function updateParallax() {
      ticking = false;
      const el = parallaxWrapRef.current;
      if (!el) return;
      if (window.innerWidth < 1024) {
        el.style.transform = '';
        return;
      }
      const scrollY = window.scrollY || 0;
      if (scrollY <= 860) {
        const offset = Math.min(48, Math.round(scrollY * 0.06));
        el.style.transform = `translate3d(0, ${offset}px, 0)`;
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateParallax);
      }
    }

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <section
      data-surface="dark"
      className="relative flex min-h-[530px] items-center overflow-hidden border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] lg:min-h-[620px]"
    >
      {/* Ảnh phin cà phê lệch phải (Desktop) / đặt trên cùng (Mobile) — ưu tiên tải LCP */}
      <div className="pointer-events-none absolute top-0 right-0 h-[232px] w-full overflow-hidden sm:h-[280px] lg:bottom-0 lg:h-full lg:w-[66%]">
        <div ref={parallaxWrapRef} className="h-full w-full will-change-transform">
          <CoffeeImage
            src="/images/hero-phin.webp"
            alt="Phin cà phê Việt Nam nhỏ giọt chậm rãi trên bàn gỗ trong ánh nắng sáng sớm"
            width={1080}
            height={810}
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            className="tnx-hero-cinematic-img h-full w-full scale-[1.03] object-cover object-[54%_42%] brightness-[0.96] contrast-[1.05] saturate-[1.04]"
            fallbackClassName="h-full w-full bg-[var(--color-surface-dark)]"
            fallbackTitle="TIỆM NGÀY XƯA"
            fallbackSubtitle="Hình ảnh phin cà phê đang tạm gián đoạn."
          />
        </div>
      </div>

      {/* Lớp chuyển sáng Chiaroscuro nhẹ + ánh vàng ấm cho Desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            'radial-gradient(ellipse 52% 68% at 72% 48%, rgb(214 168 102 / 0.16) 0%, rgb(196 164 119 / 0.05) 45%, transparent 72%), linear-gradient(90deg, var(--color-surface-dark-deep) 0%, var(--color-surface-dark-deep) 31%, rgb(24 17 14 / 0.84) 47%, rgb(24 17 14 / 0.26) 66%, rgb(24 17 14 / 0.05) 86%, rgb(24 17 14 / 0.16) 100%), linear-gradient(180deg, rgb(24 17 14 / 0.22) 0%, transparent 24%, transparent 78%, rgb(24 17 14 / 0.56) 100%)',
        }}
      />

      {/* Lớp chuyển sáng dọc ấm cho Mobile / Tablet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 52% 20%, rgb(214 168 102 / 0.16), transparent 72%), linear-gradient(180deg, rgb(24 17 14 / 0.10) 0%, rgb(24 17 14 / 0.58) 174px, var(--color-surface-dark-deep) 230px, var(--color-surface-dark-deep) 100%)',
        }}
      />

      {/* Khối nội dung căn trái thẳng hàng tuyệt đối với container chính 1280px */}
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[540px] pt-[186px] pb-11 sm:pt-[228px] sm:pb-14 lg:py-24">
          <div
            aria-hidden="true"
            className="mb-4 h-[1.5px] w-11 bg-[var(--color-highlight-on-dark)] lg:mb-6"
          />

          <h1
            className="tnx-hero-enter font-display text-[35px] leading-[1.1] font-medium tracking-[-0.02em] text-[var(--color-text-on-dark)] sm:text-[48px] lg:text-[64px]"
            style={{ animationDelay: '0ms' }}
          >
            Một chút xưa,
            <br />
            <em className="font-medium italic text-[var(--color-highlight-on-dark)]">
              một chút thơm.
            </em>
          </h1>

          <p
            className="tnx-hero-enter mt-3.5 max-w-[42ch] text-[14.5px] leading-[1.72] text-[var(--color-text-on-dark-muted)] sm:mt-5 sm:text-[16px]"
            style={{ animationDelay: '80ms' }}
          >
            Cà phê hạt nguyên chất và rang xay mộc từ bốn vùng trồng tiêu biểu của Việt Nam — rang
            vừa tầm giữ vị thật cho từng cách pha.
          </p>

          <div
            className="tnx-hero-enter mt-5 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
            style={{ animationDelay: '155ms' }}
          >
            <Button
              variant="ivory"
              size="lg"
              onClick={onExploreProducts}
              className="w-full sm:w-auto"
            >
              Khám phá sản phẩm
            </Button>
            <ButtonLink
              to="/#chon-gu"
              variant="outline-dark"
              size="lg"
              className="w-full sm:w-auto"
            >
              Tìm gu cà phê
            </ButtonLink>
          </div>

          <p
            className="tnx-hero-enter mt-5 text-[12.5px] tracking-[0.02em] text-[var(--color-text-on-dark-muted)]/80 sm:mt-9"
            style={{ animationDelay: '220ms' }}
          >
            Nguyên hạt &amp; rang xay · Rang mộc không tẩm ướp
          </p>
        </div>
      </div>

      {/* Chỉ dẫn cuộn dọc tinh tế trên Desktop */}
      <a
        href="#san-pham"
        aria-label="Cuộn xuống danh sách sản phẩm nổi bật"
        className="absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1.5 text-[10.5px] tracking-[0.18em] text-[var(--color-highlight-on-dark)] opacity-85 transition-opacity duration-[var(--tnx-duration-hover)] hover:opacity-100 lg:inline-flex"
      >
        <span>CUỘN KHÁM PHÁ</span>
        <span
          aria-hidden="true"
          className="h-6 w-px bg-gradient-to-b from-[var(--color-highlight-on-dark)] to-transparent"
        />
      </a>
    </section>
  );
}
