/** Money is held in whole cents. */

const DOLLARS = /^\$?\s*(\d+)(?:\.(\d{1,2}))?$/;

/** Cents for an amount typed in dollars, such as "1,250.50". Null when it is not one. */
export function dollarsToCents(text: string): number | null {
  const match = DOLLARS.exec(text.trim().replace(/,/g, ""));
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** The amount in dollars, as it would be typed into a form. */
export function centsToDollars(cents: number): string {
  const dollars = Math.trunc(cents / 100);
  const rest = cents % 100;
  return rest === 0 ? String(dollars) : `${dollars}.${String(rest).padStart(2, "0")}`;
}
