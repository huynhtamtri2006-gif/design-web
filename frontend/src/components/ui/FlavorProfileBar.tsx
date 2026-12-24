interface FlavorProfileBarProps {
  acidity: 1 | 2 | 3 | 4 | 5;
  bitterness: 1 | 2 | 3 | 4 | 5;
  body: 1 | 2 | 3 | 4 | 5;
  compact?: boolean;
  surface?: 'light' | 'dark';
}

interface MetricRowProps {
  label: string;
  score: 1 | 2 | 3 | 4 | 5;
  compact: boolean;
  surface: 'light' | 'dark';
}

function MetricRow({ label, score, compact, surface }: MetricRowProps) {
  const isDark = surface === 'dark';

  return (
    <div
      className={`grid items-center ${compact ? 'grid-cols-[72px_1fr_28px] gap-2' : 'grid-cols-[84px_1fr_34px] gap-3.5'}`}
      role="meter"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={5}
      aria-valuenow={score}
      aria-valuetext={`${score} trên 5`}
    >
      <span
        className={`text-[13.5px] ${
          isDark ? 'text-[var(--color-text-on-dark-muted)]' : 'text-[var(--color-text-muted)]'
        }`}
      >
        {label}
      </span>
      <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => {
          const filled = step <= score;
          return (
            <span
              key={step}
              className={`relative block overflow-hidden rounded-[1px] ${
                compact ? 'h-1.5' : isDark ? 'h-1.5' : 'h-2'
              } ${
                isDark
                  ? 'bg-[var(--tnx-ivory-paper)]/15'
                  : 'bg-[var(--color-border)] ring-1 ring-inset ring-[var(--color-control-border)]/45'
              }`}
            >
              <span
                className={`block h-full w-full origin-left motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[var(--tnx-ease-out-expo)] ${
                  isDark ? 'bg-[var(--color-highlight-on-dark)]' : 'bg-[var(--color-highlight)]'
                }`}
                style={{
                  transform: filled ? 'scaleX(1)' : 'scaleX(0)',
                  transitionDelay: filled ? `${(step - 1) * 38}ms` : '0ms',
                }}
              />
            </span>
          );
        })}
      </div>
      <span
        className={`text-right text-[12.5px] font-medium tabular-nums ${
          isDark ? 'text-[var(--color-text-on-dark-muted)]' : 'text-[var(--color-text-muted)]'
        }`}
      >
        {score}/5
      </span>
    </div>
  );
}

export function FlavorProfileBar({
  acidity,
  bitterness,
  body,
  compact = false,
  surface = 'light',
}: FlavorProfileBarProps) {
  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-3.5'}>
      <MetricRow label="Độ chua" score={acidity} compact={compact} surface={surface} />
      <MetricRow label="Độ đắng" score={bitterness} compact={compact} surface={surface} />
      <MetricRow label="Độ đậm" score={body} compact={compact} surface={surface} />
    </div>
  );
}
