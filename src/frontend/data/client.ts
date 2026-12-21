/**
 * Minimal typed API client. Every response is validated by a caller-supplied
 * parser, so components only ever see well-formed data or an ApiError.
 */

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";

export class ApiError extends Error {
  /** HTTP status, or null when the request never got a response. */
  readonly status: number | null;
  /** Parsed JSON error body, when the server sent one (e.g. FastAPI's 422 `detail`). */
  readonly body: unknown;

  constructor(status: number | null, message: string, body: unknown = undefined) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export type Parser<T> = (data: unknown) => T;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(
  path: string,
  parse: Parser<T>,
  { method = "GET", body, signal }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      credentials: "include", // admin session cookie
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(null, "Network error");
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    throw new ApiError(response.status, `Request failed with status ${response.status}`, body);
  }
  if (response.status === 204) return parse(undefined);

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(response.status, "Malformed JSON response");
  }

  try {
    return parse(data);
  } catch {
    throw new ApiError(response.status, "Unexpected response shape");
  }
}
