import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ProgressProps {
  /** 0..1 */
  value: number;
  className?: string;
  /** CSS colour; defaults to the current accent. */
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
  glow?: boolean;
}

const heights = { xs: 'h-1', sm: 'h-1.5', md: 'h-2', lg: 'h-3' } as const;

export function Progress({
  value,
  className,
  color,
  size = 'md',
  label,
  glow,
}: ProgressProps) {
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
      className={cn(
        'bg-surface-3/80 w-full overflow-hidden rounded-full',
        heights[size],
        className,
      )}
    >
      <motion.div
        className="h-full rounded-full"
        style={{
          background: color ?? 'var(--accent, var(--ember))',
          boxShadow: glow
            ? `0 0 12px ${color ?? 'var(--accent, var(--ember))'}`
            : undefined,
        }}
        initial={false}
        animate={{ width: `${pct * 100}%` }}
        transition={
          reduce
            ? { duration: 0 }
            : { type: 'spring', stiffness: 120, damping: 20 }
        }
      />
    </div>
  );
}

/** Segmented progress for small discrete counts (e.g. 3 / 5 habits). */
export function SegmentedProgress({
  total,
  filled,
  className,
  color,
}: {
  total: number;
  filled: number;
  className?: string;
  color?: string;
}) {
  const n = Math.max(0, Math.min(total, 12));
  if (n === 0) return null;
  return (
    <div className={cn('flex gap-1', className)} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className="h-1.5 flex-1 rounded-full transition-colors duration-300"
          style={{
            background:
              i < filled
                ? (color ?? 'var(--accent, var(--ember))')
                : 'var(--surface-3)',
          }}
        />
      ))}
    </div>
  );
}
