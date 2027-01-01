import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatMoment,
  formatMoney,
  formatPercent,
  localDay,
} from "@/presentation/format";

describe("FE-04: how values are shown", () => {
  it.each([
    [0, "$0"],
    [1_250_000, "$12,500"],
    [1_250_050, "$12,500.50"],
    [5, "$0.05"],
    [null, ""],
  ])("shows %j cents as %j", (cents, text) => {
    expect(formatMoney(cents)).toBe(text);
  });

  it("shows a calendar date without moving it to another day", () => {
    expect(formatDate("2026-01-01")).toBe("Jan 1, 2026");
    expect(formatDate(null)).toBe("");
  });

  it("takes the local calendar date of a moment", () => {
    const lateEvening = new Date(2026, 0, 5, 23, 30);

    expect(localDay(lateEvening)).toBe("2026-01-05");
    expect(formatMoment(lateEvening.toISOString())).toBe("Jan 5, 2026");
  });

  it("shows a probability as a percentage", () => {
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(75)).toBe("75%");
  });
});
