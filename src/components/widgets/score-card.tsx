import { Card } from '@/components/ui/card';
import { Ring } from '@/components/ui/ring';
import { useDailyScore } from '@/store/selectors';
import { SCORE_WEIGHTS } from '@/domain';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

export function ScoreCard() {
  const score = useDailyScore();
  const value = score.score;
  const tone =
    value === null
      ? 'var(--slate)'
      : value >= 80
        ? 'var(--mint)'
        : value >= 50
          ? 'var(--ember)'
          : 'var(--rose)';

  return (
    <Card className="flex items-center gap-5 p-5">
      <Ring
        value={(value ?? 0) / 100}
        size={88}
        stroke={8}
        color={tone}
        label={`Daily score ${value ?? 0}`}
      >
        <div className="text-center">
          <div
            className="tnum text-2xl font-semibold"
            data-testid="daily-score"
          >
            {value ?? '—'}
          </div>
        </div>
      </Ring>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <div className="eyebrow">Daily score</div>
          <SimpleTooltip
            content={`Completion ${SCORE_WEIGHTS.completion} · Difficulty ${SCORE_WEIGHTS.difficulty} · Consistency ${SCORE_WEIGHTS.consistency} · Streak ${SCORE_WEIGHTS.streak}`}
          >
            <button
              type="button"
              className="text-subtle hover:text-fg"
              aria-label="How the score is calculated"
            >
              <Info className="size-3.5" />
            </button>
          </SimpleTooltip>
        </div>
        {value === null ? (
          <p className="text-muted mt-1 text-sm">
            Nothing scheduled today. Rest is part of the forge.
          </p>
        ) : (
          <>
            <div className="tnum mt-1 text-lg font-semibold">
              {value}{' '}
              <span className="text-subtle text-sm font-normal">/ 100</span>
            </div>
            <dl className="text-2xs text-subtle mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
              <div className="flex justify-between">
                <dt>Completion</dt>
                <dd className="text-muted tnum">
                  {score.breakdown.completion}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Difficulty</dt>
                <dd className="text-muted tnum">
                  {score.breakdown.difficulty}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Consistency</dt>
                <dd className="text-muted tnum">
                  {score.breakdown.consistency}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Streak</dt>
                <dd className="text-muted tnum">{score.breakdown.streak}</dd>
              </div>
            </dl>
          </>
        )}
      </div>
    </Card>
  );
}
