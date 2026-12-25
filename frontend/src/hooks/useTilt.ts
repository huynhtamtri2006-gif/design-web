import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

interface UseTiltOptions {
  maxTiltDeg?: number;
  disabled?: boolean;
}

function canUseDesktopTilt(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Hook tái sử dụng cho hiệu ứng 3D Tilt Product Card (Giai đoạn 3E.2 — Hiệu ứng A).
 * - Cập nhật trực tiếp CSS custom properties qua requestAnimationFrame (không gọi setState mỗi pointermove).
 * - Giữ phần tử ngoài cố định làm vùng bắt chuột, phần tử mặt thẻ bên trong nghiêng trong không gian perspective.
 * - Tự tắt trên thiết bị cảm ứng (pointer: coarse / touch) và khi bật prefers-reduced-motion.
 */
export function useTilt<TContainer extends HTMLElement = HTMLElement, TSurface extends HTMLElement = HTMLDivElement>({
  maxTiltDeg = 6,
  disabled = false,
}: UseTiltOptions = {}) {
  const containerRef = useRef<TContainer | null>(null);
  const surfaceRef = useRef<TSurface | null>(null);
  const rafIdRef = useRef<number>(0);
  const pendingRef = useRef<{ rx: number; ry: number; mx: number; my: number } | null>(null);

  const resetTilt = useCallback(() => {
    if (rafIdRef.current) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    pendingRef.current = null;
    const surface = surfaceRef.current;
    if (!surface) return;
    surface.removeAttribute('data-tilting');
    surface.style.setProperty('--tnx-tilt-rx', '0deg');
    surface.style.setProperty('--tnx-tilt-ry', '0deg');
  }, []);

  const handlePointerMove = useCallback(
    (event: PointerEvent<TContainer>) => {
      if (disabled || event.pointerType === 'touch' || !canUseDesktopTilt()) {
        return;
      }

      const container = containerRef.current;
      const surface = surfaceRef.current;
      if (!container || !surface) return;

      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      const rx = (0.5 - py) * 2 * maxTiltDeg;
      const ry = (px - 0.5) * 2 * maxTiltDeg;

      pendingRef.current = { rx, ry, mx: px * 100, my: py * 100 };

      if (!rafIdRef.current) {
        rafIdRef.current = window.requestAnimationFrame(() => {
          rafIdRef.current = 0;
          const next = pendingRef.current;
          const target = surfaceRef.current;
          if (!next || !target) return;
          target.setAttribute('data-tilting', 'true');
          target.style.setProperty('--tnx-tilt-rx', `${next.rx.toFixed(2)}deg`);
          target.style.setProperty('--tnx-tilt-ry', `${next.ry.toFixed(2)}deg`);
          target.style.setProperty('--tnx-tilt-mx', `${next.mx.toFixed(1)}%`);
          target.style.setProperty('--tnx-tilt-my', `${next.my.toFixed(1)}%`);
        });
      }
    },
    [disabled, maxTiltDeg],
  );

  const handlePointerLeave = useCallback(() => {
    resetTilt();
  }, [resetTilt]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  return {
    containerRef,
    surfaceRef,
    handlePointerMove,
    handlePointerLeave,
  };
}
