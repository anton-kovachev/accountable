/** Reading and writing numbers as the browser's locale does, which `undefined` asks for. */

// Latin digits, because those are what the form boxes are read as.
export const NUMBER_OPTIONS: Intl.NumberFormatOptions & { numberingSystem: string } = {
  numberingSystem: "latn",
};

/** Keyboards type a plain space and apostrophe where some locales write other characters. */
export function asTyped(text: string): string {
  return text.replace(/\s/g, " ").replace(/'/g, "\u2019");
}

/** The characters the locale puts between thousands and before decimals. */
export function separators(): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(undefined, NUMBER_OPTIONS).formatToParts(11111.1);
  const part = (type: string) => parts.find((each) => each.type === type)?.value ?? "";
  return { group: asTyped(part("group")), decimal: part("decimal") };
}

/**
 * The digits of a whole number, typed with or without the locale's thousands separators.
 * Separators are only taken where the locale writes them, so nothing is guessed. Null otherwise.
 */
export function readDigits(text: string): string | null {
  const typed = asTyped(text.trim());
  const digits = typed.split(separators().group).join("");
  if (!/^\d+$/.test(digits)) return null;
  if (typed === digits) return digits;
  // `useGrouping` also covers locales that leave four digits ungrouped, such as Spanish.
  const grouped = new Intl.NumberFormat(undefined, { ...NUMBER_OPTIONS, useGrouping: true });
  return typed === asTyped(grouped.format(BigInt(digits))) ? digits : null;
}
