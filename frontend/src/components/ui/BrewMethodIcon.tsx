import type { BrewMethodId } from '../../types/coffee';

interface BrewMethodIconProps {
  method: BrewMethodId;
  className?: string;
}

/**
 * Bộ 4 biểu tượng dụng cụ pha cà phê nét mảnh 1.5px cho mục Chọn gu (Editorial Tasting Sheet).
 */
export function BrewMethodIcon({ method, className = 'h-6 w-6' }: BrewMethodIconProps) {
  if (method === 'phin') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <line x1="8" y1="8" x2="24" y2="8" />
        <path d="M13 8V6.2c0-.7.6-1.2 1.3-1.2h3.4c.7 0 1.3.5 1.3 1.2V8" />
        <path d="M10.5 8l1.2 9h8.6l1.2-9" />
        <line x1="7" y1="17" x2="25" y2="17" />
        <path d="M16 20.5c0 0-2.2 2.4-2.2 3.9a2.2 2.2 0 1 0 4.4 0c0-1.5-2.2-3.9-2.2-3.9Z" />
      </svg>
    );
  }

  if (method === 'espresso') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M7 10h13v5a6.5 6.5 0 0 1-13 0v-5Z" />
        <path d="M20 12h2.2a2.8 2.8 0 0 1 0 5.6H20" />
        <line x1="5.5" y1="24.5" x2="21.5" y2="24.5" />
        <path d="M11 6.5c0-1.2 1-1.6 1-2.8M15.5 6.5c0-1.2 1-1.6 1-2.8" />
      </svg>
    );
  }

  if (method === 'pour_over') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M8 7h16l-5.5 9.5h-5L8 7Z" />
        <path d="M13.5 16.5l-3.2 7.5a2 2 0 0 0 1.8 2.8h7.8a2 2 0 0 0 1.8-2.8l-3.2-7.5" />
        <line x1="11.5" y1="22.5" x2="20.5" y2="22.5" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M11 6h10l1.5 18.5a2 2 0 0 1-2 2.2h-9a2 2 0 0 1-2-2.2L11 6Z" />
      <line x1="10.2" y1="14" x2="21.8" y2="14" />
      <rect x="13" y="16.8" width="3.8" height="3.8" rx="0.6" transform="rotate(-12 13 16.8)" />
      <rect x="17.2" y="19.2" width="3.2" height="3.2" rx="0.6" transform="rotate(14 17.2 19.2)" />
    </svg>
  );
}
