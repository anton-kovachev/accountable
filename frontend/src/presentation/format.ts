import { NUMBER_OPTIONS } from "@/domain/numbers";

// Dates, money, and counts follow the browser's locale, which `undefined` asks for.
const dollars: Intl.NumberFormatOptions = { ...NUMBER_OPTIONS, style: "currency", currency: "USD" };
const wholeMoney = new Intl.NumberFormat(undefined, {
  ...dollars,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const centMoney = new Intl.NumberFormat(undefined, dollars);
const count = new Intl.NumberFormat(undefined, NUMBER_OPTIONS);
const date = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMoney(cents: number | null): string {
  if (cents === null) return "";
  // Cents are shown only when there are some, and then always both digits.
  return (cents % 100 === 0 ? wholeMoney : centMoney).format(cents / 100);
}

export function formatCount(value: number | null): string {
  return value === null ? "" : count.format(value);
}

/** A calendar date such as "2026-06-17", shown as "Jun 17, 2026" in US English. */
export function formatDate(day: string | null): string {
  return day === null ? "" : date.format(new Date(`${day}T00:00:00Z`));
}

export function formatPercent(value: number): string {
  return `${value}%`;
}

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** A calendar date without its year, such as "Jun 17", for the board's cards. */
export function formatShortDate(day: string): string {
  return shortDate.format(new Date(`${day}T00:00:00Z`));
}

const shortMoney = new Intl.NumberFormat(undefined, {
  ...dollars,
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

/** Money rounded for a chart label, such as "$18.5k" in US English. */
export function formatShortMoney(cents: number): string {
  return shortMoney.format(cents / 100).replace("K", "k");
}

const monthName = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" });
const monthAndYear = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** The month of a calendar date, as "Jun". */
export function formatMonth(day: string): string {
  return monthName.format(new Date(`${day}T00:00:00Z`));
}

/** The month of a calendar date, as "June 2026". */
export function formatMonthAndYear(day: string): string {
  return monthAndYear.format(new Date(`${day}T00:00:00Z`));
}

/** The calendar date here, as "2026-06-17". */
export function localDay(moment: Date = new Date()): string {
  const part = (value: number) => String(value).padStart(2, "0");
  return `${moment.getFullYear()}-${part(moment.getMonth() + 1)}-${part(moment.getDate())}`;
}

const dateTime = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** A moment from the server in local time, shown as "Jun 17, 2026, 2:30 PM". */
export function formatDateTime(moment: string): string {
  return dateTime.format(new Date(moment));
}

/** The local date and time, as a date-and-time box holds it: "2026-06-17T14:30". */
export function localDateTime(moment: Date): string {
  const part = (value: number) => String(value).padStart(2, "0");
  return `${localDay(moment)}T${part(moment.getHours())}:${part(moment.getMinutes())}`;
}

/** The local date of a moment from the server, shown as "Jun 17, 2026". */
export function formatMoment(moment: string): string {
  return formatDate(localDay(new Date(moment)));
}
