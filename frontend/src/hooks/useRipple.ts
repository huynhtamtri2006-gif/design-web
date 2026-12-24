import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

export interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Hook dùng chung cho hiệu ứng gợn sóng (Ripple) trên Button, ButtonLink và nút lọc danh mục.
 * - Hỗ trợ chuột, cảm ứng (bắt đầu đúng vị trí chạm) và bàn phím Enter/Space (bắt đầu từ tâm nút).
 * - Tự động bỏ qua khi người dùng bật `prefers-reduced-motion`.
 * - Tự dọn ripple qua `onAnimationEnd` (không để rò rỉ timer).
 */
export function useRipple() {
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const nextIdRef = useRef(0);

  const spawnRipple = useCallback((element: HTMLElement, clientX?: number, clientY?: number) => {
    if (prefersReducedMotion()) return;

    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const x = typeof clientX === 'number' ? clientX - rect.left : rect.width / 2;
    const y = typeof clientY === 'number' ? clientY - rect.top : rect.height / 2;
    const maxDistX = Math.max(x, rect.width - x);
    const maxDistY = Math.max(y, rect.height - y);
    const size = Math.ceil(Math.hypot(maxDistX, maxDistY) * 2);

    const id = ++nextIdRef.current;
    setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
  }, []);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      spawnRipple(event.currentTarget, event.clientX, event.clientY);
    },
    [spawnRipple],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.repeat) return;
      const isAnchor = event.currentTarget.tagName === 'A';
      if (event.key === 'Enter' || (!isAnchor && event.key === ' ')) {
        spawnRipple(event.currentTarget);
      }
    },
    [spawnRipple],
  );

  const removeRipple = useCallback((id: number) => {
    setRipples((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return {
    ripples,
    handlePointerDown,
    handleKeyDown,
    removeRipple,
  };
}
