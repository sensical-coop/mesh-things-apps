import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/** `VITE_API_URL` in vitest.config.ts: every handler path goes under it. */
export const API = "http://api.test";

/** DRF's answer to a request without a session. */
export const signedOut = () =>
  HttpResponse.json({ detail: "Authentication credentials were not provided." }, { status: 401 });

function termsDocument(version: string, request: Request) {
  const locale = new URL(request.url).searchParams.get("locale") ?? "en";
  return HttpResponse.json({ version, locale, title: "Terms", description: "", statements: [], footnote: "" });
}

// `apiFetch` asks for the CSRF cookie before the first unsafe request; every page asks who is signed in; the
// console shell's terms banner reads both terms and the owner's meshes; a superuser's nav counts the plan
// requests waiting; and a member's profile reads their plan, which limits nobody here. Tests override these and
// declare the other routes they exercise.
export const server = setupServer(
  http.get(`${API}/owners/csrf-cookie`, () => HttpResponse.json({ detail: "CSRF cookie set" })),
  http.get(`${API}/owners/me`, signedOut),
  http.get(`${API}/terms`, ({ request }) => termsDocument("platform-2026-09", request)),
  http.get(`${API}/meshes/terms`, ({ request }) => termsDocument("mesh-2026-09", request)),
  http.get(`${API}/meshes`, () => HttpResponse.json([])),
  http.get(`${API}/plan-requests`, () => HttpResponse.json([])),
  http.get(`${API}/owners/me/plan`, () => HttpResponse.json({ limits_enabled: false })),
);
