import { afterEach, describe, expect, it } from "vitest";

import { centsToDollars, dollarsToCents } from "@/domain/money";
import { stubLocale } from "../locale";

describe("FE-04: dollar input and cents", () => {
  afterEach(() => stubLocale("en-US"));

  it.each([
    ["0", 0],
    ["12", 1200],
    ["12.3", 1230],
    ["12.05", 1205],
    // Floating point arithmetic would give 434 or 1998.9999 for amounts like these.
    ["4.35", 435],
    ["19.99", 1999],
    ["1,250.50", 125050],
    ["$1,234,567", 123456700],
    [" $ 1,000 ", 100000],
  ])("reads %j as %i cents", (text, cents) => {
    expect(dollarsToCents(text)).toBe(cents);
  });

  it.each([
    "",
    "  ",
    "-5",
    "1.234",
    "12.",
    ".5",
    "abc",
    "1e3",
    "99999999999999999999",
    // A decimal comma, and commas that do not group thousands.
    "12,50",
    "1,00",
    "1,0000",
    ",500",
  ])("refuses %j", (text) => {
    expect(dollarsToCents(text)).toBeNull();
  });

  it.each([
    [0, "0"],
    [1200, "12"],
    [1205, "12.05"],
    [125050, "1250.50"],
  ])("writes %i cents as %j for a form", (cents, text) => {
    expect(centsToDollars(cents)).toBe(text);
    expect(dollarsToCents(text)).toBe(cents);
  });

  it.each([
    ["de-DE", "12,50", 1250],
    ["de-DE", "1.250,50", 125050],
    ["de-DE", "12.500 $", 1250000],
    ["fr-FR", "12 500,50 $US", 1250050],
    ["de-CH", "1'250.50", 125050],
    ["es-ES", "1.000", 100000],
    ["en-IN", "12,34,567", 123456700],
    ["en-GB", "US$12,500", 1250000],
  ])("in %s reads %j as %i cents", (locale, text, cents) => {
    stubLocale(locale);

    expect(dollarsToCents(text)).toBe(cents);
  });

  it.each([
    ["de-DE", "12.50"],
    ["de-DE", "1,250.50"],
    ["fr-FR", "12,500.50"],
    ["en-IN", "1,234,567"],
  ])("in %s refuses %j", (locale, text) => {
    stubLocale(locale);

    expect(dollarsToCents(text)).toBeNull();
  });

  it.each(["en-US", "de-DE", "fr-FR", "de-CH", "es-ES", "en-IN", "ar-EG"])(
    "in %s reads back every amount the app shows",
    (locale) => {
      stubLocale(locale);
      const numbers = new Intl.NumberFormat(undefined, {
        numberingSystem: "latn",
        style: "currency",
        currency: "USD",
      } as Intl.NumberFormatOptions);

      for (const cents of [0, 5, 1250, 100_000, 123_456_789_050]) {
        // Some right-to-left locales add invisible direction marks, which are not typed.
        const shown = numbers.format(cents / 100).replace(/[\u061c\u200e\u200f]/g, "");
        expect(dollarsToCents(shown)).toBe(cents);
        expect(dollarsToCents(centsToDollars(cents))).toBe(cents);
      }
    },
  );
});
