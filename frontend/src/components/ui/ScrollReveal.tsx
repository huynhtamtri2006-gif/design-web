import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Hiển thị mượt mà một lần khi người dùng cuộn đến bằng IntersectionObserver.
 * Nguyên tắc an toàn (N5):
 * - Dùng useLayoutEffect để xác định trạng thái trước khi paint (tránh chớp hiện rồi ẩn).
 * - Không ẩn nội dung nếu trình duyệt không hỗ trợ IntersectionObserver hoặc bật `prefers-reduced-motion`.
 * - Có cơ chế dự phòng theo vị trí cuộn/hash và bộ đếm an toàn khi observer không kích hoạt
 *   (đảm bảo nội dung không bao giờ bị kẹt ở opacity 0).
 * - Ngắt toàn bộ observer/listener/timer ngay sau lần hiển thị đầu tiên.
 */
export function ScrollReveal({ children, className = '', delayMs = 0 }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'visible' | 'hidden'>('visible');

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || typeof window === 'undefined') return undefined;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || typeof window.IntersectionObserver === 'undefined') {
      setState('visible');
      return undefined;
    }

    const isInOrAboveViewport = () => {
      const rect = node.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.96;
    };

    if (isInOrAboveViewport()) {
      setState('visible');
      return undefined;
    }

    setState('hidden');

    let done = false;
    let fallbackTimer: number | undefined;

    const reveal = () => {
      if (done) return;
      done = true;
      setState('visible');
      cleanup();
    };

    const handleScrollOrHash = () => {
      if (isInOrAboveViewport()) {
        reveal();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px 0px 0px',
      },
    );

    const cleanup = () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollOrHash);
      window.removeEventListener('hashchange', handleScrollOrHash);
      if (fallbackTimer !== undefined) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = undefined;
      }
    };

    observer.observe(node);
    window.addEventListener('scroll', handleScrollOrHash, { passive: true });
    window.addEventListener('hashchange', handleScrollOrHash);

    // Bộ đếm an toàn: nếu người dùng nhảy thẳng bằng hash hoặc observer không báo trên trình duyệt cũ
    if (window.location.hash) {
      fallbackTimer = window.setTimeout(handleScrollOrHash, 220);
    }

    return cleanup;
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={state}
      style={state === 'visible' && delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`tnx-reveal ${className}`}
    >
      {children}
    </div>
  );
}
