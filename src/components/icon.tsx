import type { LucideProps } from 'lucide-react';
import { Circle } from 'lucide-react';
import { ICONS, type IconName } from './icons';

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const Cmp =
    (ICONS as Record<string, (typeof ICONS)[IconName]>)[name] ?? Circle;
  return <Cmp aria-hidden {...props} />;
}
