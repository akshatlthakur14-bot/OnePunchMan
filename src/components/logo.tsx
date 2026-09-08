import { useId } from 'react';
import { cn } from '@/lib/utils';

/** FORGE mark: an anvil-cut "F" on a warm gradient. */
export function LogoMark({
  className,
  size = 28,
}: {
  className?: string;
  size?: number;
}) {
  // Unique gradient id: a hidden duplicate (e.g. the collapsed sidebar) would otherwise shadow it.
  const id = `forge-g-${useId().replace(/:/g, '')}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={cn('shrink-0', className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="oklch(0.83 0.16 85)" />
          <stop offset="1" stopColor="oklch(0.66 0.21 40)" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill={`url(#${id})`} />
      <path
        d="M10 8h13v4.5h-8.2v3h6.8V20h-6.8v5H10z"
        fill="oklch(0.14 0.02 45)"
      />
      <path
        d="M10 8h13v4.5h-8.2v3h6.8V20h-6.8v5H10z"
        fill="white"
        opacity="0.08"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn('text-fg font-semibold tracking-[0.18em]', className)}
      aria-label="FORGE"
    >
      FORGE
    </span>
  );
}
