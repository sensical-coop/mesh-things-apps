import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const NEW_PASSWORD = "a-brand-new-passphrase";

test("requesting a reset sends the email and confirms without confirming the account exists", async () => {
  const sent: Array<unknown> = [];
  server.use(
    http.post(`${API}/owners/request-password-reset`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ detail: "ok" });
    }),
  );
  renderApp("/forgot-password");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("Email"), "olu@example.test");
  await user.click(screen.getByRole("button", { name: "Send reset link" }));

  expect(await screen.findByText(/If an account exists for olu@example\.test/)).toBeTruthy();
  expect(sent).toEqual([{ email: "olu@example.test" }]);
  expect(screen.getByRole("link", { name: "Back to sign in" })).toBeTruthy();
});

test("a rejected reset request shows the API's email error and keeps the form", async () => {
  server.use(
    http.post(`${API}/owners/request-password-reset`, () =>
      HttpResponse.json({ email: ["Enter a valid email address."] }, { status: 400 }),
    ),
  );
  renderApp("/forgot-password");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("Email"), "olu@example.test");
  await user.click(screen.getByRole("button", { name: "Send reset link" }));

  expect(await screen.findByText("Enter a valid email address.")).toBeTruthy();
  expect(screen.queryByText("Check your email")).toBeNull();
});

test("a failure with no field detail falls back to a generic retry message", async () => {
  server.use(http.post(`${API}/owners/request-password-reset`, () => HttpResponse.json({}, { status: 500 })));
  renderApp("/forgot-password");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("Email"), "olu@example.test");
  await user.click(screen.getByRole("button", { name: "Send reset link" }));

  expect(await screen.findByText("We couldn't send the reset link. Try again in a moment.")).toBeTruthy();
});

test("the emailed link's token is sent with the new password and the owner is told to sign in", async () => {
  const sent: Array<unknown> = [];
  server.use(
    http.post(`${API}/owners/reset-password`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ detail: "ok" });
    }),
  );
  const { router } = renderApp("/reset-password?token=tok-123");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("New password"), NEW_PASSWORD);
  await user.type(screen.getByLabelText("Confirm password"), NEW_PASSWORD);
  await user.click(screen.getByRole("button", { name: "Reset password" }));

  expect(await screen.findByText("Password updated")).toBeTruthy();
  expect(sent).toEqual([{ token: "tok-123", new_password: NEW_PASSWORD }]);
  await user.click(screen.getByRole("link", { name: "Go to sign in" }));
  await expect.poll(() => router.state.location.pathname).toBe("/login");
});

test("different confirmation sends nothing", async () => {
  const sent: Array<unknown> = [];
  server.use(
    http.post(`${API}/owners/reset-password`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ detail: "ok" });
    }),
  );
  renderApp("/reset-password?token=tok-123");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("New password"), NEW_PASSWORD);
  await user.type(screen.getByLabelText("Confirm password"), `${NEW_PASSWORD}!`);
  await user.click(screen.getByRole("button", { name: "Reset password" }));

  expect(await screen.findByText("Passwords don't match.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a password under 8 characters is refused before anything is sent", async () => {
  const sent: Array<unknown> = [];
  server.use(
    http.post(`${API}/owners/reset-password`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ detail: "ok" });
    }),
  );
  renderApp("/reset-password?token=tok-123");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("New password"), "short12");
  await user.type(screen.getByLabelText("Confirm password"), "short12");
  await user.click(screen.getByRole("button", { name: "Reset password" }));

  expect(await screen.findByText("Use at least 8 characters for the password.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a password the API refuses is explained and the form stays usable", async () => {
  server.use(
    http.post(`${API}/owners/reset-password`, () =>
      HttpResponse.json({ new_password: ["This password is too common."] }, { status: 400 }),
    ),
  );
  renderApp("/reset-password?token=tok-123");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("New password"), NEW_PASSWORD);
  await user.type(screen.getByLabelText("Confirm password"), NEW_PASSWORD);
  await user.click(screen.getByRole("button", { name: "Reset password" }));

  expect(await screen.findByText("This password is too common.")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Reset password" }) as HTMLButtonElement).disabled).toBe(false);
});

test("an expired token replaces the form with a link to request a new one", async () => {
  server.use(
    http.post(`${API}/owners/reset-password`, () =>
      HttpResponse.json({ token: ["Invalid or expired."] }, { status: 400 }),
    ),
  );
  const { router } = renderApp("/reset-password?token=old");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText("New password"), NEW_PASSWORD);
  await user.type(screen.getByLabelText("Confirm password"), NEW_PASSWORD);
  await user.click(screen.getByRole("button", { name: "Reset password" }));

  expect(await screen.findByText("This password reset link is invalid or has expired.")).toBeTruthy();
  expect(screen.queryByLabelText("New password")).toBeNull();
  await user.click(screen.getByRole("link", { name: "Request a new link" }));
  await expect.poll(() => router.state.location.pathname).toBe("/forgot-password");
});

test("opening the page without a token shows the invalid-link message straight away", async () => {
  renderApp("/reset-password");

  expect(await screen.findByText("This password reset link is invalid or has expired.")).toBeTruthy();
  expect(screen.queryByLabelText("New password")).toBeNull();
});
