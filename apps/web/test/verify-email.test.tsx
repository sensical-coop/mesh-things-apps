import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { OwnerProfile } from "@mtt/contracts";
import { http, HttpResponse } from "msw";
import { afterEach, expect, test, vi } from "vitest";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server, signedOut } from "./server.ts";

afterEach(() => vi.useRealTimers());

const pending = (sentAt: string | null) => ownerProfile({ is_active: false, email_verified_at: null, email_verification_sent_at: sentAt });

/** A signed-in owner whose email is not verified yet; `resends` collects each resend request. */
function pendingOwner(owner: OwnerProfile) {
  const resends: unknown[] = [];
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(owner)),
    http.post(`${API}/owners/me/resend-verification`, async ({ request }) => {
      resends.push(await request.text());
      return HttpResponse.json({ detail: "sent" });
    }),
  );
  return resends;
}

test("verify-email with a valid token confirms and links to sign in", async () => {
  let asked: string | null = null;
  server.use(
    http.get(`${API}/owners/verify-email`, ({ request }) => {
      asked = new URL(request.url).searchParams.get("token");
      return HttpResponse.json({ detail: "verified" });
    }),
  );
  const { router } = renderApp("/verify-email?token=tok-1");

  expect(await screen.findByText("Your email address has been verified. You can now sign in.")).toBeTruthy();
  expect(asked).toBe("tok-1");
  await userEvent.setup().click(screen.getByRole("link", { name: "Go to sign in" }));
  await expect.poll(() => router.state.location.pathname).toBe("/login");
});

test("verify-email with an expired token says so and offers a new link", async () => {
  pendingOwner(pending(null));
  server.use(http.get(`${API}/owners/verify-email`, () => HttpResponse.json({ detail: "expired" }, { status: 400 })));
  const { router } = renderApp("/verify-email?token=old");

  expect(await screen.findByText("This verification link is invalid or has expired.")).toBeTruthy();
  await userEvent.setup().click(screen.getByRole("link", { name: "Request a new link" }));
  await expect.poll(() => router.state.location.pathname).toBe("/verify-pending");
});

test("verify-pending without a session sends the visitor to sign up", async () => {
  const { router } = renderApp("/verify-pending");

  await expect.poll(() => router.state.location.pathname).toBe("/signup");
});

test("verify-pending shows the address the link went to", async () => {
  pendingOwner(pending(null));
  renderApp("/verify-pending");

  expect(await screen.findByText("olu@example.test")).toBeTruthy();
});

test("a verification email that was just sent cannot be resent yet", async () => {
  const resends = pendingOwner(pending(new Date(Date.now() - 10_000).toISOString()));
  renderApp("/verify-pending");

  const button = await screen.findByRole("button", { name: /Resend available in \d+s/ });
  expect((button as HTMLButtonElement).disabled).toBe(true);
  await userEvent.setup().click(button);
  expect(resends).toEqual([]);
});

test("the resend button unlocks once the cooldown has passed and posts the request", async () => {
  const resends = pendingOwner(pending("2026-06-01T12:00:00Z"));
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-01T12:00:30Z"));
  renderApp("/verify-pending");

  const locked = await screen.findByRole("button", { name: "Resend available in 30s" });
  expect((locked as HTMLButtonElement).disabled).toBe(true);

  vi.setSystemTime(new Date("2026-06-01T12:01:00Z"));
  const button = await screen.findByRole("button", { name: "Resend email" }, { timeout: 3000 });
  await userEvent.setup().click(button);

  await expect.poll(() => resends).toHaveLength(1);
});

test("a failed resend explains itself", async () => {
  pendingOwner(pending(null));
  server.use(http.post(`${API}/owners/me/resend-verification`, () => HttpResponse.json({ detail: "x" }, { status: 429 })));
  renderApp("/verify-pending");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Resend email" }));

  expect(await screen.findByText("We couldn't resend the email. Check back in a moment.")).toBeTruthy();
});

test("signing out from verify-pending ends the session and opens the login page", async () => {
  let session: OwnerProfile | null = pending(null);
  let loggedOut = 0;
  server.use(
    http.get(`${API}/owners/me`, () => (session ? HttpResponse.json(session) : signedOut())),
    http.post(`${API}/owners/logout`, () => {
      loggedOut += 1;
      session = null;
      return HttpResponse.json({ detail: "bye" });
    }),
  );
  const { router } = renderApp("/verify-pending");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Not you? Sign out" }));

  await expect.poll(() => router.state.location.pathname).toBe("/login");
  expect(loggedOut).toBe(1);
});

test("an owner who is already verified is taken to the console instead", async () => {
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/meshes`, () => HttpResponse.json([])),
    http.get(`${API}/devices`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
  );
  const { router } = renderApp("/verify-pending");

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
});
