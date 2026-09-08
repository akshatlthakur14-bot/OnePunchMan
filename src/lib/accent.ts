import type { Accent } from '@/domain';
import type { CSSProperties } from 'react';

export const ACCENTS: Accent[] = [
  'ember',
  'gold',
  'sky',
  'violet',
  'mint',
  'rose',
  'lime',
  'slate',
];

export function accentVar(accent: Accent): string {
  return `var(--${accent})`;
}

/** Inline style that sets the `--accent` custom property for a subtree. */
export function accentStyle(accent: Accent): CSSProperties {
  return { '--accent': accentVar(accent) } as CSSProperties;
}

export const ACCENT_LABEL: Record<Accent, string> = {
  ember: 'Ember',
  gold: 'Gold',
  sky: 'Sky',
  violet: 'Violet',
  mint: 'Mint',
  rose: 'Rose',
  lime: 'Lime',
  slate: 'Slate',
};
