/** Money is held in whole cents. */

import { asTyped, NUMBER_OPTIONS, readDigits, separators } from "./numbers";

/** The amount without a dollar sign, wherever the locale or the typist put it. */
function withoutSymbol(amount: string): string {
  const parts = new Intl.NumberFormat(undefined, {
    ...NUMBER_OPTIONS,
    style: "currency",
    currency: "USD",
  }).formatToParts(0);
  const local = parts.find((part) => part.type === "currency")?.value ?? "$";
  for (const symbol of [asTyped(local), "$"]) {
    if (amount.startsWith(symbol)) return amount.slice(symbol.length).trim();
    if (amount.endsWith(symbol)) return amount.slice(0, -symbol.length).trim();
  }
  return amount;
}

/**
 * Cents for an amount typed in dollars the way the browser's locale writes numbers, such as
 * "1,250.50" in US English or "1.250,50" in German. Null when it is not one.
 */
export function dollarsToCents(text: string): number | null {
  const [whole = "", fraction, ...rest] = withoutSymbol(asTyped(text.trim())).split(
    separators().decimal,
  );
  const dollars = readDigits(whole);
  if (dollars === null || rest.length > 0) return null;
  if (fraction !== undefined && !/^\d{1,2}$/.test(fraction)) return null;
  const cents = Number(dollars) * 100 + Number((fraction ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** The amount in dollars, as it would be typed into a form. */
export function centsToDollars(cents: number): string {
  const dollars = Math.trunc(cents / 100);
  const rest = cents % 100;
  if (rest === 0) return String(dollars);
  return `${dollars}${separators().decimal}${String(rest).padStart(2, "0")}`;
}
