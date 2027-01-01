/** Which values on a line chart have room to be written, as amounts differ in length by locale. */

import { isLabelBelow } from "@/application/dashboard-view-model";

import { alternate } from "./month-axis";

/** Where a value's baseline sits from its point. */
export const LABEL_ABOVE = -10;
export const LABEL_BELOW = 20;

/** Every character of the monospaced font is this share of the font size wide. */
const CHARACTER_WIDTH = 0.6;
const LINE_HEIGHT = 12;
const GAP = 2;

interface Box {
  x: number;
  y: number;
  width: number;
}

/**
 * The points whose value fits without running into another, latest first.
 *
 * Args:
 *     labels: The written values, one a month.
 *     values: The amounts they stand for.
 *     width: The width of the chart in pixels.
 *     plot: The height in pixels between the lowest and the highest point.
 *
 * Returns:
 *     The positions in the list of the values to write.
 */
export function fittingLabels(
  labels: string[],
  values: number[],
  width: number,
  plot: number,
): Set<number> {
  // The same breakpoints as the chart's styles, which shrink and then thin the values.
  const fontSize = width >= 480 && width < 540 ? 11 : 12;
  const highest = Math.max(...values, 0);
  const placed: Box[] = [];
  const fitting = new Set<number>();
  for (let index = labels.length - 1; index >= 0; index -= 1) {
    if (width < 480 && alternate(index, labels.length)) continue;
    const below = isLabelBelow(values, index);
    const share = highest > 0 ? (values[index] ?? 0) / highest : 0;
    const box = {
      x: ((index + 0.5) * width) / labels.length,
      y: plot * (1 - share) + (below ? LABEL_BELOW : LABEL_ABOVE),
      width: (labels[index] ?? "").length * fontSize * CHARACTER_WIDTH,
    };
    const collides = placed.some(
      (other) =>
        Math.abs(box.y - other.y) < LINE_HEIGHT &&
        Math.abs(box.x - other.x) < (box.width + other.width) / 2 + GAP,
    );
    if (!collides) {
      placed.push(box);
      fitting.add(index);
    }
  }
  return fitting;
}
