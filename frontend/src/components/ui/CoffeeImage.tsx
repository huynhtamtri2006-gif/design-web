import { useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';

interface CoffeeImageProps {
  src?: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  fallbackClassName?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  compactFallback?: boolean;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
}

/**
 * Hiển thị ảnh có cơ chế fallback an toàn khi `src` bị trống hoặc lỗi tải ảnh (`onError`),
 * đồng thời hỗ trợ đầy đủ `width`, `height`, `loading`, `decoding` và `fetchPriority`
 * để tối ưu CLS và LCP.
 */
export function CoffeeImage({
  src,
  alt,
  width,
  height,
  className = '',
  fallbackClassName = '',
  fallbackTitle,
  fallbackSubtitle,
  compactFallback = false,
  loading,
  decoding = 'async',
  fetchPriority,
}: CoffeeImageProps) {
  const normalizedSrc = src?.trim() ?? '';
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [normalizedSrc]);

  if (!normalizedSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[var(--color-surface)] text-center ${
          compactFallback ? 'p-2' : 'px-6 py-6'
        } ${fallbackClassName}`}
      >
        <Coffee
          className={
            compactFallback
              ? 'h-5 w-5 text-[var(--color-text-muted)]'
              : 'h-8 w-8 text-[var(--color-text-muted)]'
          }
          strokeWidth={1.5}
          aria-hidden="true"
        />
        {!compactFallback && fallbackTitle && (
          <p className="mt-3 font-display text-[17px] text-[var(--color-text)]">{fallbackTitle}</p>
        )}
        {!compactFallback && (
          <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
            {fallbackSubtitle ??
              (hasError ? 'Ảnh đang tạm gián đoạn, vui lòng tải lại sau.' : 'Chưa có hình ảnh minh họa.')}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={normalizedSrc}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
