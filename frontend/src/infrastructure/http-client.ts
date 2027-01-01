import { ApiError, type Blocker } from "@/application/errors";

import { toCamel } from "./mappers";

interface ErrorBody {
  detail?: string;
  fields?: Record<string, string>;
  blockers?: Blocker[];
}

type Query = Record<string, string | boolean | undefined>;

function withQuery(path: string, query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== "" && value !== false) params.set(name, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("The server cannot be reached. Check that it is running.", 0);
  }
  if (response.ok) return (await response.json()) as T;

  const error = (await response.json().catch(() => ({}))) as ErrorBody;
  const fields = Object.entries(error.fields ?? {}).map(
    ([name, message]) => [toCamel(name), message] as const,
  );
  throw new ApiError(
    error.detail ?? "Something went wrong. Please try again.",
    response.status,
    Object.fromEntries(fields),
    error.blockers ?? [],
  );
}

export const http = {
  get: <T>(path: string, query?: Query) => send<T>("GET", withQuery(path, query)),
  post: <T>(path: string, body?: unknown) => send<T>("POST", path, body),
  patch: <T>(path: string, body: unknown) => send<T>("PATCH", path, body),
};
