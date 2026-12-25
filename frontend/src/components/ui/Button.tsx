import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useRipple, type RippleItem } from '../../hooks/useRipple';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'ivory' | 'outline-dark';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'tnx-btn-3d tnx-btn-3d-primary',
  secondary: 'tnx-btn-3d tnx-btn-3d-secondary',
  outline: 'tnx-btn-3d tnx-btn-3d-outline',
  ghost:
    'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface)] border border-transparent transition-[background-color,color] duration-[var(--tnx-duration-hover)]',
  ivory: 'tnx-btn-3d tnx-btn-3d-ivory',
  'outline-dark': 'tnx-btn-3d tnx-btn-3d-outline-dark',
};

const rippleColorByVariant: Record<ButtonVariant, string> = {
  primary: 'var(--tnx-ripple-on-primary)',
  secondary: 'var(--tnx-ripple-on-light)',
  outline: 'var(--tnx-ripple-on-light)',
  ghost: 'var(--tnx-ripple-on-light)',
  ivory: 'var(--tnx-ripple-on-ivory)',
  'outline-dark': 'var(--tnx-ripple-on-dark)',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] lg:min-h-[38px] px-3.5 text-sm',
  md: 'min-h-[44px] px-5 text-[14.5px]',
  lg: 'min-h-[48px] px-6 text-[14.5px]',
};

const baseClasses =
  'relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-[var(--btn-radius)] font-medium cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed';

function RippleLayer({
  ripples,
  color,
  onDone,
}: {
  ripples: RippleItem[];
  color: string;
  onDone: (id: number) => void;
}) {
  return (
    <span className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          onAnimationEnd={() => onDone(ripple.id)}
          className="tnx-ripple-wave"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
            width: `${ripple.size}px`,
            height: `${ripple.size}px`,
            backgroundColor: color,
          }}
        />
      ))}
    </span>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  onPointerDown,
  onKeyDown,
  disabled,
  ...props
}: ButtonProps) {
  const { ripples, handlePointerDown, handleKeyDown, removeRipple } = useRipple();

  function onCombinedPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!disabled) handlePointerDown(event);
    onPointerDown?.(event);
  }

  function onCombinedKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!disabled) handleKeyDown(event);
    onKeyDown?.(event);
  }

  return (
    <button
      disabled={disabled}
      onPointerDown={onCombinedPointerDown}
      onKeyDown={onCombinedKeyDown}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      <RippleLayer
        ripples={ripples}
        color={rippleColorByVariant[variant]}
        onDone={removeRipple}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </button>
  );
}

interface ButtonLinkProps {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
}: ButtonLinkProps) {
  const { ripples, handlePointerDown, handleKeyDown, removeRipple } = useRipple();

  return (
    <Link
      to={to}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      <RippleLayer
        ripples={ripples}
        color={rippleColorByVariant[variant]}
        onDone={removeRipple}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </Link>
  );
}
