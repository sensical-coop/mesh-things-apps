import type { ZodType } from "zod";

/** What the web's server put in the page, so that one image works against any API. */
export function readMeta(name: string): string | undefined {
  return document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content;
}

/** Where requests go. Vite inlines `VITE_API_URL` in development; local dev falls back to the backend behind Caddy. */
export const API_URL: string = import.meta.env.VITE_API_URL || readMeta("api-url") || "http://localhost";

/** Matches the API's CSRF cookie name; a staging API on the same parent domain uses its own. */
const CSRF_COOKIE_NAME: string = import.meta.env.VITE_CSRF_COOKIE_NAME || readMeta("csrf-cookie-name") || "csrftoken";
const CSRF_HEADER_NAME = "X-CSRFToken";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS", "TRACE"]);

function readCookie(name: string): string | undefined {
  // Compared literally: the name comes from configuration and may hold regex characters.
  for (const pair of document.cookie.split("; ")) {
    const separator = pair.indexOf("=");
    if (separator !== -1 && pair.slice(0, separator) === name) {
      return decodeURIComponent(pair.slice(separator + 1));
    }
  }
  return undefined;
}

/** What a failed request throws: DRF's body with the HTTP status put on it. */
function toApiError(body: unknown, status: number): unknown {
  // DRF answers some refusals with a bare list of messages: those belong to no field.
  if (Array.isArray(body)) {
    return { non_field_errors: body, status };
  }
  if (typeof body === "object" && body !== null) {
    return { ...body, status };
  }
  return { detail: typeof body === "string" && body ? body : "Request failed", status };
}

/** What `apiFetch` throws: `toApiError`'s object, a network `TypeError`, or a `ZodError`. */
export type ErrorType<_Body> = Error | { status?: number; detail?: string; [key: string]: unknown };

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return undefined;
  }
  if (!response.headers.get("content-type")?.includes("json")) {
    return text;
  }
  return JSON.parse(text);
}

/**
 * Orval's request function for every operation: base URL, session cookie, Django's CSRF
 * header, the generated Zod parse of the response, and DRF errors thrown with their status.
 */
export async function apiFetch<T>(url: string, options: RequestInit & { schema?: ZodType }): Promise<T> {
  const { schema, ...init } = options;
  const headers = new Headers(init.headers);
  if (!SAFE_METHODS.has((init.method ?? "GET").toUpperCase())) {
    // Django sets the cookie on any GET to this route; a visitor's first write has none yet.
    if (readCookie(CSRF_COOKIE_NAME) === undefined) {
      await fetch(`${API_URL}/owners/csrf-cookie`, { credentials: "include" });
    }
    const token = readCookie(CSRF_COOKIE_NAME);
    if (token) {
      headers.set(CSRF_HEADER_NAME, token);
    }
  }
  const response = await fetch(`${API_URL}${url}`, { ...init, headers, credentials: "include" });
  const body = await readBody(response);
  if (!response.ok) {
    throw toApiError(body, response.status);
  }
  // Orval types each operation's T from the same spec the schema comes from.
  return (schema ? schema.parse(body) : body) as T;
}
