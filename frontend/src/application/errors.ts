/** A record that stands in the way of an operation. */
export interface Blocker {
  id: number;
  name: string;
}

/** A request the server refused, or could not be reached for. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
    readonly blockers: Blocker[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
}
