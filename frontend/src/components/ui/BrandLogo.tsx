interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Logo thương hiệu TIỆM NGÀY XƯA kết hợp biểu tượng con dấu mộc SVG inline
 * với chữ HTML dùng trực tiếp webfont Lora (`font-display`) và Be Vietnam Pro (`font-sans`).
 * Tránh lỗi trình duyệt cách ly Google Fonts khi nhúng SVG `<text>` qua thẻ `<img>`.
 */
export function BrandLogo({ variant = 'dark', size = 'md' }: BrandLogoProps) {
  const isLight = variant === 'light';
  const sealBorder = isLight ? 'var(--color-highlight-on-dark)' : 'var(--color-accent)';
  const phinStroke = isLight ? 'var(--color-text-on-dark)' : 'var(--color-primary)';
  const dropFill = isLight ? 'var(--color-accent-on-dark)' : 'var(--color-accent)';
  const dropHighlight = isLight ? 'var(--tnx-lacquer-ink)' : 'var(--color-bg)';

  const iconDimensions =
    size === 'sm'
      ? { width: 32, height: 36 }
      : size === 'lg'
        ? { width: 40, height: 45 }
        : { width: 36, height: 40 };

  const titleClasses =
    size === 'sm'
      ? 'text-[14.5px] min-[375px]:text-[16.5px] sm:text-[20px]'
      : size === 'lg'
        ? 'text-[20px] sm:text-[24px]'
        : 'text-[14.5px] min-[375px]:text-[17px] sm:text-[22px]';

  return (
    <span className="inline-flex items-center gap-2 select-none min-[375px]:gap-2.5 sm:gap-3.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 46 52"
        width={iconDimensions.width}
        height={iconDimensions.height}
        aria-hidden="true"
        className="h-8 w-7 shrink-0 min-[375px]:h-9 min-[375px]:w-8 sm:h-10 sm:w-9"
      >
        <rect
          x="1"
          y="1"
          width="44"
          height="50"
          rx="4"
          fill="none"
          stroke={sealBorder}
          strokeWidth="1.75"
        />
        <rect
          x="4.5"
          y="4.5"
          width="37"
          height="43"
          rx="2"
          fill="none"
          stroke={sealBorder}
          strokeWidth="0.75"
          opacity="0.55"
        />
        <line
          x1="14"
          y1="15"
          x2="32"
          y2="15"
          stroke={phinStroke}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M17 15 L19 24 Q23 26.5 27 24 L29 15"
          fill="none"
          stroke={phinStroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M23 29.5 C23 29.5 18.5 34.8 18.5 38.2 C18.5 40.7 20.5 42.5 23 42.5 C25.5 42.5 27.5 40.7 27.5 38.2 C27.5 34.8 23 29.5 23 29.5 Z"
          fill={dropFill}
        />
        <path
          d="M23 32.5 C22 35.5 24 38.5 23 41"
          fill="none"
          stroke={dropHighlight}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold whitespace-nowrap tracking-[0.05em] sm:tracking-[0.07em] ${titleClasses} ${
            isLight ? 'text-[var(--color-text-on-dark)]' : 'text-[var(--color-text)]'
          }`}
        >
          TIỆM NGÀY XƯA
        </span>
        <span
          className={`mt-1 font-sans text-[8.5px] font-medium whitespace-nowrap tracking-[0.14em] min-[375px]:text-[9.5px] sm:text-[10px] sm:tracking-[0.2em] ${
            isLight ? 'text-[var(--color-text-on-dark-muted)]' : 'text-[var(--color-text-muted)]'
          }`}
        >
          CÀ PHÊ RANG MỘC
        </span>
      </span>
    </span>
  );
}
