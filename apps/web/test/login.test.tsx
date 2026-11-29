import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { OwnerProfile } from "@mtt/contracts";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server, signedOut } from "./server.ts";

async function signIn(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

/** The API's login: answers `owner` and, from then on, the session is theirs. */
function acceptLogin(owner: OwnerProfile) {
  const sent: unknown[] = [];
  let session: OwnerProfile | null = null;
  server.use(
    http.post(`${API}/owners/login`, async ({ request }) => {
      sent.push(await request.json());
      session = owner;
      return HttpResponse.json(owner);
    }),
    http.get(`${API}/owners/me`, () => (session ? HttpResponse.json(session) : signedOut())),
    // What the meshes page asks for once it opens.
    http.get(`${API}/meshes`, () => HttpResponse.json([])),
    http.get(`${API}/devices`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
  );
  return sent;
}

test("rejected credentials keep the visitor on the form with an explanation", async () => {
  server.use(http.post(`${API}/owners/login`, () => HttpResponse.json({ detail: "Invalid" }, { status: 401 })));
  const { router } = renderApp("/login");

  await signIn("olu@example.test", "wrong-password");

  expect(await screen.findByText(/Those credentials were not accepted/)).toBeTruthy();
  expect(router.state.location.pathname).toBe("/login");
});

test("sends the typed credentials and opens the meshes of a verified owner", async () => {
  const sent = acceptLogin(ownerProfile());
  const { router } = renderApp("/login");

  await signIn("olu@example.test", "correct-horse");

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
  expect(sent).toEqual([{ email: "olu@example.test", password: "correct-horse" }]);
});

test("sends an owner who has not verified the email to the pending page", async () => {
  acceptLogin(ownerProfile({ is_active: false, email_verified_at: null }));
  const { router } = renderApp("/login");

  await signIn("olu@example.test", "correct-horse");

  await expect.poll(() => router.state.location.pathname).toBe("/verify-pending");
});
