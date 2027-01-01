import { afterEach, describe, expect, it, vi } from "vitest";

import {
  formatDate,
  formatMoment,
  formatMoney,
  formatPercent,
  localDay,
} from "@/presentation/format";
import { stubLocale } from "../locale";

describe("FE-04: how values are shown", () => {
  afterEach(() => stubLocale("en-US"));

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

  it("writes dates, money, and counts as a British browser does", async () => {
    const british = await formatIn("en-GB");

    expect(british.formatDate("2026-06-17")).toBe("17 Jun 2026");
    expect(british.formatShortDate("2026-06-17")).toBe("17 Jun");
    expect(british.formatMonthAndYear("2026-06-01")).toBe("June 2026");
    expect(british.formatMoment("2026-06-17T12:00:00Z")).toContain("17 Jun 2026");
    expect(british.formatMoney(1_250_000)).toBe("US$12,500");
    expect(british.formatCount(1250)).toBe("1,250");
  });

  it("writes money and counts as a German browser does", async () => {
    const german = await formatIn("de-DE");

    // A no-break space comes before the dollar sign.
    expect(german.formatMoney(1_250_000)).toBe("12.500\u00a0$");
    expect(german.formatMoney(1_250_050)).toBe("12.500,50\u00a0$");
    expect(german.formatCount(1250)).toBe("1.250");
    expect(german.formatShortMoney(120_000_000)).toBe("1,2\u00a0Mio.\u00a0$");
  });
});

/** The formatting functions as loaded by a browser with this locale. */
async function formatIn(locale: string) {
  stubLocale(locale);
  // The formatters are made when the module loads.
  vi.resetModules();
  return import("@/presentation/format");
}
