import { describe, expect, it } from "vitest";

import {
  bandWidths,
  followUpGroups,
  isLabelBelow,
  MINIMUM_BAND_PERCENT,
} from "@/application/dashboard-view-model";

import { activity } from "../presentation/render";

describe("FE-09: the funnel's bands", () => {
  it("are as wide as their number of deals and narrow to the next step", () => {
    expect(bandWidths([8, 6, 2])).toEqual([
      { top: 100, bottom: 75 },
      { top: 75, bottom: 25 },
      { top: 25, bottom: 25 },
    ]);
  });

  it("never get narrower than the minimum, so a small or empty step can be seen", () => {
    expect(bandWidths([200, 1, 0])).toEqual([
      { top: 100, bottom: MINIMUM_BAND_PERCENT },
      { top: MINIMUM_BAND_PERCENT, bottom: MINIMUM_BAND_PERCENT },
      { top: MINIMUM_BAND_PERCENT, bottom: MINIMUM_BAND_PERCENT },
    ]);
    expect(bandWidths([0, 0])).toEqual([
      { top: MINIMUM_BAND_PERCENT, bottom: MINIMUM_BAND_PERCENT },
      { top: MINIMUM_BAND_PERCENT, bottom: MINIMUM_BAND_PERCENT },
    ]);
  });
});

describe("FE-09: the follow-up groups", () => {
  it("are Overdue, Today, and Upcoming, leaving out the empty ones", () => {
    const late = activity({ id: 1 });
    const next = activity({ id: 2 });

    const groups = followUpGroups({ overdue: [late], today: [], upcoming: [next] });

    expect(groups.map((group) => [group.label, group.items])).toEqual([
      ["Overdue", [late]],
      ["Upcoming", [next]],
    ]);
  });
});

describe("the line chart's labels", () => {
  it("go under a point that is lower than its neighbours", () => {
    expect([0, 1, 2].map((i) => isLabelBelow([60, 40, 100], i))).toEqual([false, true, false]);
    expect(isLabelBelow([30, 60], 0)).toBe(true);
  });

  it("go under a low last point, where the line comes down to it", () => {
    expect(isLabelBelow([30, 84, 12], 2)).toBe(true);
  });
});
