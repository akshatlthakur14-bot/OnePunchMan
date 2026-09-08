import type { ReactNode } from 'react';

/** Shared tooltip chrome for recharts (`content` prop). */
export function ChartTooltip({
  active,
  label,
  rows,
}: {
  active?: boolean;
  label?: ReactNode;
  rows: Array<{ name: string; value: ReactNode; color?: string }>;
}) {
  if (!active) return null;
  return (
    <div
      className="bg-surface-3 hairline rounded-sm px-2.5 py-2 text-xs shadow-md"
      role="tooltip"
    >
      {label ? <div className="text-fg mb-1 font-medium">{label}</div> : null}
      {rows.map((r) => (
        <div key={r.name} className="text-muted flex items-center gap-2">
          {r.color ? (
            <span
              className="size-2 rounded-full"
              style={{ background: r.color }}
              aria-hidden
            />
          ) : null}
          <span>{r.name}</span>
          <span className="text-fg tnum ml-auto font-semibold">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export const AXIS_STYLE = {
  tick: { fill: 'var(--fg-subtle)', fontSize: 11 },
  axisLine: false,
  tickLine: false,
} as const;

export const GRID_STROKE = 'oklch(1 0 0 / 6%)';
