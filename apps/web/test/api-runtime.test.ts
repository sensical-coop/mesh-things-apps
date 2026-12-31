import { http, HttpResponse } from "msw";
import { afterEach, expect, test, vi } from "vitest";
import { API, server } from "./server.ts";

afterEach(() => {
  for (const pair of document.cookie.split("; ").filter(Boolean)) {
    document.cookie = `${pair.slice(0, pair.indexOf("="))}=; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
  vi.unstubAllEnvs();
  document.head.replaceChildren();
  vi.resetModules();
});

/** The X-CSRFToken a write sends, with the runtime loaded under the current env. */
async function csrfHeaderOfAWrite(): Promise<string | null> {
  // Imported per test: the cookie name is read once, when the module loads under the stubbed env.
  const { apiFetch } = await import("@mtt/contracts/runtime");
  let sent: string | null = null;
  server.use(
    http.post(`${API}/owners/logout`, ({ request }) => {
      sent = request.headers.get("X-CSRFToken");
      return HttpResponse.json({ detail: "Logged out" });
    }),
  );
  await apiFetch("/owners/logout", { method: "POST" });
  return sent;
}

test("a write sends Django's csrftoken, not a cookie whose name only ends the same", async () => {
  document.cookie = "staging_csrftoken=staging";
  document.cookie = "csrftoken=production";

  expect(await csrfHeaderOfAWrite()).toBe("production");
});

test("a renamed CSRF cookie is matched by its exact name, even with regex characters in it", async () => {
  vi.stubEnv("VITE_CSRF_COOKIE_NAME", "staging.csrf");
  document.cookie = "stagingXcsrf=wrong";
  document.cookie = "staging.csrf=right";

  expect(await csrfHeaderOfAWrite()).toBe("right");
});

test("a build without values takes the API's address and the cookie name from the page", async () => {
  vi.stubEnv("VITE_API_URL", "");
  vi.stubEnv("VITE_CSRF_COOKIE_NAME", "");
  document.head.innerHTML = `<meta name="api-url" content="${API}" />
    <meta name="csrf-cookie-name" content="staging_csrftoken" />`;
  document.cookie = "staging_csrftoken=staging";
  document.cookie = "csrftoken=production";

  expect(await csrfHeaderOfAWrite()).toBe("staging");
});

test("an empty cookie name, as the page has when it is unset, falls back to csrftoken", async () => {
  vi.stubEnv("VITE_CSRF_COOKIE_NAME", "");
  document.head.innerHTML = '<meta name="csrf-cookie-name" content="" />';
  document.cookie = "csrftoken=production";

  expect(await csrfHeaderOfAWrite()).toBe("production");
});
