import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useMomentum } from '@/store/selectors';
import { cn, signed } from '@/lib/utils';

const META = {
  improving: {
    label: 'Improving',
    icon: ArrowUpRight,
    tone: 'text-mint',
    bg: 'bg-mint/10',
  },
  stable: {
    label: 'Stable',
    icon: ArrowRight,
    tone: 'text-sky',
    bg: 'bg-sky/10',
  },
  declining: {
    label: 'Declining',
    icon: ArrowDownRight,
    tone: 'text-rose',
    bg: 'bg-rose/10',
  },
} as const;

export function MomentumCard({ className }: { className?: string }) {
  const m = useMomentum();
  const meta = META[m.label];
  const Icon = meta.icon;
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow">Momentum</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={cn('tnum text-3xl font-semibold', meta.tone)}
              data-testid="momentum-delta"
            >
              {m.delta === 0 ? '±0' : signed(m.delta)}%
            </span>
            <span
              className={cn(
                'text-sm font-semibold tracking-wide uppercase',
                meta.tone,
              )}
            >
              {meta.label}
            </span>
          </div>
        </div>
        <span
          className={cn(
            'flex size-10 items-center justify-center rounded-full',
            meta.bg,
            meta.tone,
          )}
        >
          <Icon className="size-5" />
        </span>
      </div>
      <p className="text-muted mt-3 text-sm">{m.explanation}</p>
      <div className="text-2xs text-subtle tnum mt-3 flex gap-4">
        <span>
          This week{' '}
          <span className="text-muted">
            {Math.round(m.thisWeekRate * 100)}%
          </span>
        </span>
        <span>
          Last week{' '}
          <span className="text-muted">
            {Math.round(m.lastWeekRate * 100)}%
          </span>
        </span>
      </div>
    </Card>
  );
}
