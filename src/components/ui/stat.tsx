import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Stat({
  label,
  value,
  hint,
  icon,
  className,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  className?: string;
  tone?: 'up' | 'down' | 'neutral';
}) {
  return (
    <div className={cn('card-surface rounded-lg px-4 py-3.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow">{label}</span>
        {icon ? (
          <span className="text-subtle [&_svg]:size-4">{icon}</span>
        ) : null}
      </div>
      <div className="tnum mt-1.5 text-2xl font-semibold tracking-tight">
        {value}
      </div>
      {hint ? (
        <div
          className={cn(
            'mt-0.5 text-xs',
            tone === 'up' && 'text-mint',
            tone === 'down' && 'text-rose',
            (!tone || tone === 'neutral') && 'text-subtle',
          )}
        >
          {hint}
        </div>
      ) : null}
    </div>
  );
}
