/** What the two monthly charts share. */

/** On narrow screens every other month is hidden, counting back from this one. */
export function alternate(index: number, total: number): string | undefined {
  return (total - 1 - index) % 2 === 1 ? "alternate" : undefined;
}

interface TickProps {
  x?: number | string;
  y?: number | string;
  index?: number;
  payload?: { value: string };
  visibleTicksCount?: number;
}

/** A month name under a chart. */
export function MonthTick({ x, y, index = 0, payload, visibleTicksCount = 0 }: TickProps) {
  return (
    <text
      x={x}
      y={y}
      dy={12}
      textAnchor="middle"
      className={alternate(index, visibleTicksCount)}
    >
      {payload?.value}
    </text>
  );
}
