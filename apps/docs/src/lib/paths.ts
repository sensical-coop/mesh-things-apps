/** Where the docs app is served: the Vite `base`, the router basepath, Nitro's `baseURL` and every public href. */
export const DOCS_BASE = "/docs";

export const LANDING_SLUG = "overview";

/** The public path of a page whose url is relative to the docs root (`/overview`). */
export function docsPath(url: string): string {
  return `${DOCS_BASE}${url}`;
}
