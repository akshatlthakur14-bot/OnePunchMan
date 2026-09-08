import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-semibold tracking-wide whitespace-nowrap [&_svg]:size-3',
  {
    variants: {
      variant: {
        neutral: 'bg-surface-3 text-muted',
        accent: 'bg-(--accent,var(--ember))/15 text-(--accent,var(--ember))',
        outline: 'border border-border-strong text-muted',
        success: 'bg-mint/15 text-mint',
        warning: 'bg-gold/15 text-gold',
        danger: 'bg-rose/15 text-rose',
        ember: 'bg-ember/15 text-ember',
        violet: 'bg-violet/15 text-violet',
        sky: 'bg-sky/15 text-sky',
        gold: 'bg-gold/15 text-gold',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export const RARITY_VARIANT = {
  common: 'neutral',
  rare: 'sky',
  epic: 'violet',
  legendary: 'gold',
} as const;
