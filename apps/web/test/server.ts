import type { HttpRequestEventMap, Interceptor } from "@mswjs/interceptors";
import { FetchInterceptor } from "@mswjs/interceptors/fetch/web";
import type { OwnerRead } from "@mtt/contracts";
import { http, HttpResponse } from "msw";
import { defineNetwork, InterceptorSource } from "msw/experimental";
import { ownerPlan } from "./plan-fixture.ts";

/** `VITE_API_URL` in .env.test: every handler path goes under it. */
export const API = "http://api.test";

/** DRF's answer to a request without a session. */
const signedOut = () => HttpResponse.json({ detail: "Authentication credentials were not provided." }, { status: 401 });

/** A failed answer in DRF's shape. */
export const problem = (status: number, detail = "Unavailable") => HttpResponse.json({ detail }, { status });

function termsDocument(version: string, request: Request) {
  const locale = new URL(request.url).searchParams.get("locale") ?? "en";
  return HttpResponse.json({ version, locale, title: "Terms", description: "", statements: [], footnote: "" });
}

// msw/node intercepts sockets, which Bun's fetch does not use: patch the global instead.
// oxlint-disable-next-line quality/no-chained-type-assertions -- the web build declares its own copy of the base class.
const fetchInterceptor = new FetchInterceptor() as unknown as Interceptor<HttpRequestEventMap>;

// `apiFetch` asks for the CSRF cookie before the first unsafe request, and every page asks who is signed in.
// Tests override these and declare the other routes they exercise.
export const server = defineNetwork({
  sources: [new InterceptorSource({ interceptors: [fetchInterceptor] })],
  onUnhandledFrame: "error",
  context: { quiet: true },
  handlers: [
    http.get(`${API}/owners/csrf-cookie`, () => HttpResponse.json({ detail: "CSRF cookie set" })),
    http.get(`${API}/owners/me`, signedOut),
    http.get(`${API}/terms`, ({ request }) => termsDocument("platform-2026-09", request)),
    http.get(`${API}/meshes/terms`, ({ request }) => termsDocument("mesh-2026-09", request)),
    http.get(`${API}/meshes`, () => HttpResponse.json([])),
    http.get(`${API}/plan-requests`, () => HttpResponse.json([])),
    http.get(`${API}/owners/me/plan`, () => HttpResponse.json(ownerPlan({ limits_enabled: false }))),
    http.get(`${API}/owners/me/devices`, () => HttpResponse.json({ devices: [] })),
    http.get(`${API}/readings/exports`, () => HttpResponse.json([])),
    http.get(`${API}/sources`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/devices`, () => HttpResponse.json([])),
    http.get(`${API}/telemetry-variants`, () => HttpResponse.json([])),
    http.get(`${API}/protocols`, () => HttpResponse.json([])),
  ],
});

/** Records the JSON body of every `method` request to `path` (`null` when it has none) and answers with `answer`. */
export function record(
  method: "post" | "put" | "patch" | "delete",
  path: string,
  answer: () => Response = () => HttpResponse.json({}),
) {
  const sent: Array<unknown> = [];
  server.use(
    http[method](`${API}${path}`, async ({ request }) => {
      const text = await request.text();
      sent.push(text ? JSON.parse(text) : null);
      return answer();
    }),
  );
  return sent;
}

/** `/owners/me` answers `initial` until `start(owner)`, and the signed-out answer again after `end()`. */
export function serveSession(initial: OwnerRead | null = null) {
  let session = initial;
  server.use(http.get(`${API}/owners/me`, () => (session ? HttpResponse.json(session) : signedOut())));
  return {
    start: (owner: OwnerRead) => void (session = owner),
    end: () => void (session = null),
  };
}
