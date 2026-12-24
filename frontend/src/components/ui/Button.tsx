import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useRipple, type RippleItem } from '../../hooks/useRipple';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'ivory' | 'outline-dark';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] hover:bg-[var(--color-primary-bright)] border border-transparent motion-safe:hover:-translate-y-[1.5px]',
  secondary:
    'bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] border border-[var(--btn-outline-border)] motion-safe:hover:-translate-y-[1px]',
  outline:
    'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface)] hover:border-[var(--color-primary)] border border-[var(--btn-outline-border)] motion-safe:hover:-translate-y-[1px]',
  ghost:
    'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface)] border border-transparent',
  ivory:
    'bg-[var(--tnx-ivory-paper)] text-[var(--tnx-lacquer-ink)] hover:bg-[var(--tnx-linen-surface)] border border-transparent motion-safe:hover:-translate-y-[1.5px]',
  'outline-dark':
    'bg-[var(--tnx-ivory-paper)]/5 text-[var(--tnx-ivory-paper)] hover:bg-[var(--tnx-antique-brass)]/15 hover:border-[var(--color-highlight-on-dark)] border border-[var(--color-border-dark-strong)] motion-safe:hover:-translate-y-[1.5px]',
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
  'relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-[var(--btn-radius)] font-medium transition-[background-color,border-color,color,transform,translate,scale] duration-[var(--tnx-duration-hover)] ease-[var(--tnx-ease-standard)] cursor-pointer motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0';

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
