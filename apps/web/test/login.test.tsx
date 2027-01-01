import type { OwnerRead } from "@mtt/contracts";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, record, server, serveSession } from "./server.ts";

async function signIn(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

/** The API's login: answers `owner` and, from then on, the session is theirs. */
function acceptLogin(owner: OwnerRead) {
  const session = serveSession();
  return record("post", "/owners/login", () => {
    session.start(owner);
    return HttpResponse.json(owner);
  });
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

test("shows the typed password and hides it again without sending the form", async () => {
  const sent = acceptLogin(ownerProfile());
  const user = userEvent.setup();
  renderApp("/login");
  const password = await screen.findByLabelText<HTMLInputElement>("Password");
  // With both fields filled, only the button's type keeps it from sending the form.
  await user.type(screen.getByLabelText("Email"), "olu@example.test");
  await user.type(password, "correct-horse");

  const toggle = screen.getByRole<HTMLButtonElement>("button", { name: "Show password" });
  expect(toggle.type).toBe("button");
  await user.click(toggle);
  expect([password.type, password.value]).toEqual(["text", "correct-horse"]);

  await user.click(screen.getByRole("button", { name: "Hide password" }));
  expect([password.type, password.value]).toEqual(["password", "correct-horse"]);
  expect(sent).toEqual([]);
});

test("sends an owner who has not verified the email to the pending page", async () => {
  acceptLogin(ownerProfile({ is_active: false, email_verified_at: null }));
  const { router } = renderApp("/login");

  await signIn("olu@example.test", "correct-horse");

  await expect.poll(() => router.state.location.pathname).toBe("/verify-pending");
});
