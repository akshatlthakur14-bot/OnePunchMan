import { Check } from 'lucide-react';
import type { QuestProgress } from '@/domain';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const PERIOD_LABEL = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
} as const;
const PERIOD_COLOR = {
  daily: 'var(--ember)',
  weekly: 'var(--sky)',
  monthly: 'var(--violet)',
} as const;

export function QuestCard({
  progress,
  className,
}: {
  progress: QuestProgress;
  className?: string;
}) {
  const { quest, current, target, complete } = progress;
  const claimed = !!quest.claimedAt;
  const isPercent = quest.rule.kind === 'consistency';
  return (
    <div
      className={cn(
        'card-surface flex items-center gap-4 rounded-lg p-4',
        claimed && 'opacity-80',
        className,
      )}
      data-testid="quest-card"
    >
      <div
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full',
          claimed ? 'bg-mint/15 text-mint' : 'bg-surface-3 text-subtle',
        )}
        aria-hidden
      >
        {claimed ? (
          <Check className="size-5" strokeWidth={3} />
        ) : (
          <span className="tnum text-xs font-bold">
            {Math.round(progress.progress * 100)}%
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="text-2xs font-bold tracking-[0.12em] uppercase"
            style={{ color: PERIOD_COLOR[quest.period] }}
          >
            {PERIOD_LABEL[quest.period]}
          </span>
          {claimed ? (
            <Badge variant="success">Claimed</Badge>
          ) : complete ? (
            <Badge variant="warning">Ready</Badge>
          ) : null}
        </div>
        <div className="truncate text-sm font-semibold">{quest.title}</div>
        <div className="text-subtle truncate text-xs">{quest.description}</div>
        <div className="mt-2 flex items-center gap-3">
          <Progress
            value={progress.progress}
            size="sm"
            color={claimed ? 'var(--mint)' : PERIOD_COLOR[quest.period]}
            label={quest.title}
            className="flex-1"
          />
          <span className="text-2xs text-muted tnum shrink-0">
            {isPercent ? `${current}% / ${target}%` : `${current} / ${target}`}
          </span>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="text-gold tnum text-sm font-bold">
          +{quest.reward.xp}
        </div>
        <div className="eyebrow">xp</div>
      </div>
    </div>
  );
}
