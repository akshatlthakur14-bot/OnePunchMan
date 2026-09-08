import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface RingProps {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  className?: string;
  children?: React.ReactNode;
  label?: string;
}

export function Ring({
  value,
  size = 96,
  stroke = 8,
  color = 'var(--accent, var(--ember))',
  track = 'var(--surface-3)',
  className,
  children,
  label,
}: RingProps) {
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center',
        className,
      )}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `${Math.round(pct * 100)}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={false}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={
            reduce
              ? { duration: 0 }
              : { type: 'spring', stiffness: 80, damping: 20 }
          }
          style={{
            filter: `drop-shadow(0 0 6px color-mix(in oklab, ${color} 55%, transparent))`,
          }}
        />
      </svg>
      {children ? (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      ) : null}
    </div>
  );
}
