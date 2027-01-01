import { describe, expect, it } from "vitest";

import { centsToDollars, dollarsToCents } from "@/domain/money";

describe("FE-04: dollar input and cents", () => {
  it.each([
    ["0", 0],
    ["12", 1200],
    ["12.3", 1230],
    ["12.05", 1205],
    // Floating point arithmetic would give 434 or 1998.9999 for amounts like these.
    ["4.35", 435],
    ["19.99", 1999],
    ["1,250.50", 125050],
    [" $ 1,000 ", 100000],
  ])("reads %j as %i cents", (text, cents) => {
    expect(dollarsToCents(text)).toBe(cents);
  });

  it.each(["", "  ", "-5", "1.234", "12.", ".5", "abc", "1e3", "99999999999999999999"])(
    "refuses %j",
    (text) => {
      expect(dollarsToCents(text)).toBeNull();
    },
  );

  it.each([
    [0, "0"],
    [1200, "12"],
    [1205, "12.05"],
    [125050, "1250.50"],
  ])("writes %i cents as %j for a form", (cents, text) => {
    expect(centsToDollars(cents)).toBe(text);
    expect(dollarsToCents(text)).toBe(cents);
  });
});
