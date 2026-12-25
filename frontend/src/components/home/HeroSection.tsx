import { useEffect, useRef } from 'react';
import { Button, ButtonLink } from '../ui/Button';
import { CoffeeImage } from '../ui/CoffeeImage';

interface HeroSectionProps {
  onExploreProducts: () => void;
}

/**
 * HeroSection — Dark Cinematic Luxury kết hợp Cinematic Multi-layer Parallax (Giai đoạn 3E.2 — Hiệu ứng B).
 * - Phân tách 3 lớp độc lập: ảnh phin cà phê (nền), lớp ánh sáng vàng ấm (khí quyển) và khối chữ/CTA (tiền cảnh ≤ 3.5px).
 * - Phản hồi theo chuột và mức cuộn trang qua 1 vòng rAF có điều kiện; tự dừng khi Hero khuất viewport hoặc tab ẩn.
 * - Tắt hoàn toàn trên mobile/thiết bị cảm ứng và prefers-reduced-motion; không dùng scroll hijacking, không cản LCP.
 */
export function HeroSection({ onExploreProducts }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const photoLayerRef = useRef<HTMLDivElement>(null);
  const glowLayerRef = useRef<HTMLDivElement>(null);
  const contentLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const sectionNode = sectionRef.current;
    if (!sectionNode) return undefined;
    const sectionEl: HTMLElement = sectionNode;

    const finePointerMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
    let isDesktopFine = window.innerWidth >= 1024 && finePointerMedia.matches;
    let isInViewport = true;
    let isTabVisible = !document.hidden;

    const target = { mx: 0, my: 0, sy: 0 };
    const current = { mx: 0, my: 0, sy: 0 };
    let rafId = 0;

    function clearTransforms() {
      if (photoLayerRef.current) photoLayerRef.current.style.transform = '';
      if (glowLayerRef.current) glowLayerRef.current.style.transform = '';
      if (contentLayerRef.current) contentLayerRef.current.style.transform = '';
    }

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function renderFrame() {
      rafId = 0;
      if (!isDesktopFine || !isInViewport || !isTabVisible) {
        return;
      }

      current.mx += (target.mx - current.mx) * 0.1;
      current.my += (target.my - current.my) * 0.1;
      current.sy += (target.sy - current.sy) * 0.14;

      // Cường độ Nhẹ–Trung bình, bảo đảm không hở mép ảnh (ảnh đã scale 1.07)
      const photoX = -current.mx * 11;
      const photoY = -current.my * 8 + current.sy * 26;
      const glowX = current.mx * 20;
      const glowY = current.my * 14 - current.sy * 12;
      // Khóa biên độ tiền cảnh ≤ 3.5px để chữ và nút CTA luôn ổn định, dễ đọc và dễ bấm
      const contentX = Math.max(-3.5, Math.min(3.5, current.mx * 3));
      const contentY = Math.max(-2.5, Math.min(2.5, current.my * 2));

      if (photoLayerRef.current) {
        photoLayerRef.current.style.transform = `translate3d(${photoX.toFixed(2)}px, ${photoY.toFixed(2)}px, 0)`;
      }
      if (glowLayerRef.current) {
        glowLayerRef.current.style.transform = `translate3d(${glowX.toFixed(2)}px, ${glowY.toFixed(2)}px, 0)`;
      }
      if (contentLayerRef.current) {
        contentLayerRef.current.style.transform = `translate3d(${contentX.toFixed(2)}px, ${contentY.toFixed(2)}px, 0)`;
      }

      const stillSettling =
        Math.abs(target.mx - current.mx) > 0.002 ||
        Math.abs(target.my - current.my) > 0.002 ||
        Math.abs(target.sy - current.sy) > 0.002;

      if (stillSettling) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    function scheduleFrame() {
      if (!rafId && isDesktopFine && isInViewport && isTabVisible) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (!isDesktopFine || !isInViewport || event.pointerType === 'touch') return;
      const rect = sectionEl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      target.mx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      target.my = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      scheduleFrame();
    }

    function onPointerLeave() {
      target.mx = 0;
      target.my = 0;
      scheduleFrame();
    }

    function onScroll() {
      if (!isDesktopFine || !isInViewport) return;
      const scrollY = window.scrollY || 0;
      target.sy = Math.max(0, Math.min(1, scrollY / 720));
      scheduleFrame();
    }

    function onResize() {
      isDesktopFine = window.innerWidth >= 1024 && finePointerMedia.matches;
      if (!isDesktopFine) {
        stopLoop();
        clearTransforms();
      } else {
        onScroll();
      }
    }

    function onVisibilityChange() {
      isTabVisible = !document.hidden;
      if (!isTabVisible) {
        stopLoop();
      } else if (isDesktopFine && isInViewport) {
        scheduleFrame();
      }
    }

    let io: IntersectionObserver | null = null;
    if (typeof window.IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          isInViewport = Boolean(entries[0]?.isIntersecting);
          if (!isInViewport) {
            stopLoop();
          } else if (isDesktopFine && isTabVisible) {
            onScroll();
          }
        },
        { threshold: 0.02 },
      );
      io.observe(sectionEl);
    }

    sectionEl.addEventListener('pointermove', onPointerMove, { passive: true });
    sectionEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    onScroll();

    return () => {
      stopLoop();
      io?.disconnect();
      sectionEl.removeEventListener('pointermove', onPointerMove);
      sectionEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearTransforms();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-surface="dark"
      className="relative flex min-h-[530px] items-center overflow-hidden border-b border-[var(--color-border-dark)] bg-[var(--color-surface-dark-deep)] lg:min-h-[620px]"
    >
      {/* Lớp 1 (Nền ảnh): Phin cà phê lệch phải — ưu tiên tải LCP, phóng nhẹ chống hở mép */}
      <div className="pointer-events-none absolute top-0 right-0 h-[232px] w-full overflow-hidden sm:h-[280px] lg:bottom-0 lg:h-full lg:w-[66%]">
        <div ref={photoLayerRef} className="h-full w-full will-change-transform">
          <CoffeeImage
            src="/images/hero-phin.webp"
            alt="Phin cà phê Việt Nam nhỏ giọt chậm rãi trên bàn gỗ trong ánh nắng sáng sớm"
            width={1080}
            height={810}
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            className="tnx-hero-cinematic-img h-full w-full scale-[1.07] object-cover object-[54%_42%] brightness-[0.96] contrast-[1.05] saturate-[1.04]"
            fallbackClassName="h-full w-full bg-[var(--color-surface-dark)]"
            fallbackTitle="TIỆM NGÀY XƯA"
            fallbackSubtitle="Hình ảnh phin cà phê đang tạm gián đoạn."
          />
        </div>
      </div>

      {/* Lớp phủ chuyển sáng Chiaroscuro cố định cho Desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            'linear-gradient(90deg, var(--color-surface-dark-deep) 0%, var(--color-surface-dark-deep) 31%, rgb(24 17 14 / 0.84) 47%, rgb(24 17 14 / 0.26) 66%, rgb(24 17 14 / 0.05) 86%, rgb(24 17 14 / 0.16) 100%), linear-gradient(180deg, rgb(24 17 14 / 0.22) 0%, transparent 24%, transparent 78%, rgb(24 17 14 / 0.56) 100%)',
        }}
      />

      {/* Lớp 2 (Ánh sáng khí quyển): Luồng sáng vàng ấm di chuyển ngược chiều tạo chiều sâu điện ảnh */}
      <div
        ref={glowLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 hidden will-change-transform lg:block"
        style={{
          background:
            'radial-gradient(ellipse 46% 64% at 72% 44%, rgb(230 207 167 / 0.19) 0%, rgb(196 164 119 / 0.07) 44%, transparent 72%)',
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

      {/* Lớp 3 (Tiền cảnh): Khối nội dung căn trái thẳng hàng container 1280px, khóa dịch chuyển ≤ 3.5px */}
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div
          ref={contentLayerRef}
          className="max-w-[540px] pt-[186px] pb-11 will-change-transform sm:pt-[228px] sm:pb-14 lg:py-24"
        >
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
