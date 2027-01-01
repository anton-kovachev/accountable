/** How the dashboard's figures are laid out; nothing here draws anything. */

import type { Activity } from "@/domain/activity";
import type { FollowUps } from "@/domain/dashboard";

/** The narrowest a funnel band gets, so that a very small step can still be seen. */
export const MINIMUM_BAND_PERCENT = 4;

/** A band's width at its top and bottom, as percentages of the widest possible. */
export interface Band {
  top: number;
  bottom: number;
}

/** Each band narrows from its own number of deals to the next step's. */
export function bandWidths(counts: number[]): Band[] {
  const largest = Math.max(1, ...counts);
  const width = (count: number) => Math.max((count / largest) * 100, MINIMUM_BAND_PERCENT);
  return counts.map((count, i) => ({ top: width(count), bottom: width(counts[i + 1] ?? count) }));
}

export interface FollowUpGroup {
  name: keyof FollowUps;
  label: string;
  items: Activity[];
}

const GROUPS = [
  ["overdue", "Overdue"],
  ["today", "Today"],
  ["upcoming", "Upcoming"],
] as const;

/** The groups that have something in them, in the order they are shown. */
export function followUpGroups(followUps: FollowUps): FollowUpGroup[] {
  return GROUPS.map(([name, label]) => ({ name, label, items: followUps[name] })).filter(
    (group) => group.items.length > 0,
  );
}

/**
 * Whether a point's value is written under it on a line chart: when the point is lower
 * than its neighbours, so that the line does not run through the text.
 */
export function isLabelBelow(values: number[], index: number): boolean {
  const value = values[index] ?? 0;
  const neighbours = [values[index - 1], values[index + 1]].filter((each) => each !== undefined);
  const around = neighbours.reduce((sum, each) => sum + each, 0) / neighbours.length;
  return value < around;
}
