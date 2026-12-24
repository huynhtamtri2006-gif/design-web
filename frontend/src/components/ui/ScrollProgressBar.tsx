import { useEffect, useRef } from 'react';

/**
 * Thanh tiến độ cuộn mảnh 2px sắc Đồng cổ sát mép trên viewport.
 * Cập nhật trực tiếp `transform: scaleX()` qua requestAnimationFrame để không gây re-render hay layout reflow.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ticking = false;

    function update() {
      ticking = false;
      const el = barRef.current;
      if (!el) return;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      el.style.transform = `scaleX(${ratio})`;
    }

    function handleScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2px] bg-[var(--tnx-antique-brass)]/15"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-[var(--tnx-antique-brass)] to-[var(--tnx-brass-shimmer)]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
