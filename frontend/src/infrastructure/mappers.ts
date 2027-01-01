/** The API names things in snake_case; the app uses camelCase. The shapes are otherwise equal. */

export function toCamel(name: string): string {
  return name.replace(/_([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
}

export function toSnake(name: string): string {
  // "averageRevenue5yCents" becomes "average_revenue_5y_cents".
  return name.replace(/[A-Z]|\d+/g, (part) => `_${part.toLowerCase()}`);
}

function renameKeys(value: unknown, rename: (name: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => renameKeys(item, rename));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [rename(name), renameKeys(item, rename)]),
  );
}

export function fromApi<T>(body: unknown): T {
  return renameKeys(body, toCamel) as T;
}

export function toApi(values: object): unknown {
  return renameKeys(values, toSnake);
}
