import type { ApiKey, OwnerRead } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { mesh, MESH_ID, OTHER_MESH_ID, OTHER_OWNER_ID, OWNER_ID, STRANGER_ID } from "./fixtures-data.ts";
import { operatorProfile, ownerProfile, staffProfile, superuserProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, problem, record, server, serveSession } from "./server.ts";

const CURRENT = "current-passphrase";
const NEXT = "next-passphrase-1";

/** An operator on the profile page (members would also be offered the operator-request panel). */
function signedInOperator(owner: OwnerRead = ownerProfile({ role: "operator" })) {
  const session = serveSession(owner);
  return { endSession: session.end };
}

async function openChangePassword(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Change password" }));
  return screen.findByRole("dialog");
}

async function fillPasswords(user: ReturnType<typeof userEvent.setup>, current: string, next: string, confirm = next) {
  await user.type(await screen.findByLabelText("Current password"), current);
  await user.type(screen.getByLabelText("New password"), next);
  await user.type(screen.getByLabelText("Confirm new password"), confirm);
}

const dialogSubmit = () => screen.getAllByRole("button", { name: "Change password" }).at(-1)!;

test("changing the password sends the current and new one and closes the dialog", async () => {
  signedInOperator();
  const sent = record("post", "/owners/me/change-password", () => HttpResponse.json({ detail: "changed" }));
  renderApp("/console/profile?tab=access");
  const user = userEvent.setup();

  await openChangePassword(user);
  await fillPasswords(user, CURRENT, NEXT);
  await user.click(dialogSubmit());

  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
  expect(sent).toEqual([{ current_password: CURRENT, new_password: NEXT }]);
});

test("a new password equal to the current one is refused before any request", async () => {
  signedInOperator();
  const sent = record("post", "/owners/me/change-password", () => HttpResponse.json({ detail: "changed" }));
  renderApp("/console/profile?tab=access");
  const user = userEvent.setup();

  await openChangePassword(user);
  await fillPasswords(user, CURRENT, CURRENT);
  await user.click(dialogSubmit());

  expect(await screen.findByText("The new password must be different from the current one.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a mismatching confirmation is flagged on that field and nothing is sent", async () => {
  signedInOperator();
  const sent = record("post", "/owners/me/change-password", () => HttpResponse.json({ detail: "changed" }));
  renderApp("/console/profile?tab=access");
  const user = userEvent.setup();

  await openChangePassword(user);
  await fillPasswords(user, CURRENT, NEXT, `${NEXT}x`);
  await user.click(dialogSubmit());

  expect(await screen.findByText("Passwords don't match.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a new password under 8 characters is flagged on that field and nothing is sent", async () => {
  signedInOperator();
  const sent = record("post", "/owners/me/change-password", () => HttpResponse.json({ detail: "changed" }));
  renderApp("/console/profile?tab=access");
  const user = userEvent.setup();

  await openChangePassword(user);
  await fillPasswords(user, CURRENT, "short12", "short12");
  await user.click(dialogSubmit());

  expect(await screen.findByText("Use at least 8 characters.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a wrong current password shows the API's message on its field and the dialog stays open", async () => {
  signedInOperator();
  server.use(
    http.post(`${API}/owners/me/change-password`, () =>
      HttpResponse.json({ current_password: ["Current password is incorrect."] }, { status: 400 }),
    ),
  );
  renderApp("/console/profile?tab=access");
  const user = userEvent.setup();

  await openChangePassword(user);
  await fillPasswords(user, "wrong-passphrase", NEXT);
  await user.click(dialogSubmit());

  expect(await screen.findByText("Current password is incorrect.")).toBeTruthy();
  expect(screen.getByText("The password was not changed. Check the fields and try again.")).toBeTruthy();
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("a too-weak new password shows the API's reason on the new-password field", async () => {
  signedInOperator();
  server.use(
    http.post(`${API}/owners/me/change-password`, () =>
      HttpResponse.json({ new_password: ["This password is too common."] }, { status: 400 }),
    ),
  );
  renderApp("/console/profile?tab=access");
  const user = userEvent.setup();

  await openChangePassword(user);
  await fillPasswords(user, CURRENT, NEXT);
  await user.click(dialogSubmit());

  expect(await screen.findByText("This password is too common.")).toBeTruthy();
});

function apiKey(overrides: Partial<ApiKey> = {}): ApiKey {
  return {
    id: "50000000-0000-4000-8000-000000000001",
    name: "Home server",
    created_at: "2026-01-02T10:00:00Z",
    expires_at: null,
    ...overrides,
  };
}

function serveApiKeys(keys: Array<ApiKey>) {
  signedInOperator();
  server.use(http.get(`${API}/owners/me/api-keys`, () => HttpResponse.json(keys)));
  renderApp("/console/profile?tab=api-keys");
}

test("the rail opens each section and Back returns to the last one", async () => {
  signedInOperator();
  const { router } = renderApp("/console/profile?tab=nonsense");
  const user = userEvent.setup();
  const rail = within(await screen.findByRole("navigation", { name: "Profile sections" }));
  const current = () => rail.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");

  expect(current().map((link) => link.textContent)).toEqual(["Account"]);
  await user.click(rail.getByRole("link", { name: "Access" }));
  expect(await screen.findByRole("button", { name: "Change password" })).toBeTruthy();
  await user.click(rail.getByRole("link", { name: "Notifications" }));
  expect(await screen.findByRole("button", { name: "Save notifications" })).toBeTruthy();

  router.history.back();
  await expect.poll(() => current().map((link) => link.textContent)).toEqual(["Access"]);
});

test("the keys table tells a key that never expires from one that has expired and one that will", async () => {
  serveApiKeys([
    apiKey(),
    apiKey({ id: "50000000-0000-4000-8000-000000000002", name: "Old", expires_at: "2026-01-03T10:00:00Z" }),
    apiKey({ id: "50000000-0000-4000-8000-000000000003", name: "Notebook", expires_at: "2999-01-03T10:00:00Z" }),
  ]);

  const row = async (name: string) => within((await screen.findByText(name)).closest("tr")!);
  expect((await row("Home server")).getByText("No expiration")).toBeTruthy();
  expect((await row("Old")).getByText("Expired")).toBeTruthy();
  expect((await row("Notebook")).getByText(/2999/)).toBeTruthy();
});

test("creating a key defaults to 30 days, warns about one that never expires and shows the key once", async () => {
  serveApiKeys([]);
  const sent = record("post", "/owners/me/api-keys", () =>
    HttpResponse.json({ ...apiKey(), api_key: "brand_new_key" }, { status: 201 }),
  );
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Create key" }));
  const dialog = within(await screen.findByRole("dialog"));
  const expiry = dialog.getByRole("combobox", { name: "Expires" });
  expect(expiry.textContent).toContain("In 30 days");
  await user.click(dialog.getByRole("button", { name: "Create key" }));
  expect(await screen.findByText("Give the key a name.")).toBeTruthy();

  await user.type(dialog.getByLabelText("Name"), " Home server ");
  expect(screen.queryByText("A key without an expiry date is risky")).toBeNull();
  await user.click(expiry);
  await user.click(await screen.findByRole("option", { name: "No expiration" }));
  expect(await screen.findByText("A key without an expiry date is risky")).toBeTruthy();
  await user.click(dialog.getByRole("button", { name: "Create key" }));

  expect(await screen.findByText("brand_new_key")).toBeTruthy();
  expect(sent).toEqual([{ name: "Home server", expires_in: "never" }]);
  await user.click(screen.getByRole("button", { name: "I've saved it" }));
  await expect.poll(() => screen.queryByText("brand_new_key")).toBeNull();
});

test("an account that already has every key it may hold is told so", async () => {
  serveApiKeys([apiKey()]);
  const reason = "An account can have up to 20 API keys. Revoke one you no longer use first.";
  server.use(http.post(`${API}/owners/me/api-keys`, () => HttpResponse.json({ detail: reason }, { status: 409 })));
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Create key" }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(dialog.getByLabelText("Name"), "One more");
  await user.click(dialog.getByRole("button", { name: "Create key" }));

  expect(await dialog.findByText(`The key was not created. Try again. ${reason}`)).toBeTruthy();
});

test("revoking a key asks first, and a failure says it still works", async () => {
  serveApiKeys([apiKey()]);
  let answer = 500;
  let revoked = 0;
  server.use(
    http.delete(`${API}/owners/me/api-keys/${apiKey().id}`, () => {
      revoked += 1;
      return answer === 204 ? new HttpResponse(null, { status: 204 }) : problem(answer);
    }),
  );
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Actions for Home server" }));
  await user.click(await screen.findByRole("menuitem", { name: "Revoke key" }));
  const dialog = within(await screen.findByRole("dialog", { name: "Revoke Home server" }));
  expect(revoked).toBe(0);
  await user.click(dialog.getByRole("button", { name: "Revoke key" }));
  expect(await screen.findByText("The key was not revoked and still works. Try again.")).toBeTruthy();

  answer = 204;
  await user.click(dialog.getByRole("button", { name: "Revoke key" }));
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
  expect(revoked).toBe(2);
});

test("saving the profile sends the edited name and email", async () => {
  signedInOperator();
  const sent = record("put", "/owners/me", () => HttpResponse.json(ownerProfile({ role: "operator", name: "Olu B" })));
  renderApp("/console/profile");
  const user = userEvent.setup();

  const name = await screen.findByLabelText("Name");
  await user.clear(name);
  await user.type(name, "Olu B");
  await user.click(screen.getAllByRole("button", { name: /^Save/ })[0]!);

  await expect.poll(() => sent).toEqual([{ name: "Olu B", email: "olu@example.test" }]);
});

test("a taken email is reported on the email field", async () => {
  signedInOperator();
  server.use(
    http.put(`${API}/owners/me`, () =>
      HttpResponse.json({ email: ["That email is already in use."] }, { status: 400 }),
    ),
  );
  renderApp("/console/profile");
  const user = userEvent.setup();

  await screen.findByLabelText("Name");
  await user.click(screen.getAllByRole("button", { name: /^Save/ })[0]!);

  expect(await screen.findByText("That email is already in use.")).toBeTruthy();
});

test("deleting the account sends the request and leaves the console for the login page", async () => {
  const api = signedInOperator();
  let deleted = 0;
  server.use(
    http.delete(`${API}/owners/me`, () => {
      deleted += 1;
      api.endSession();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { router } = renderApp("/console/profile");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete account" }));
  await screen.findByRole("dialog");
  expect(deleted).toBe(0);
  await user.click(screen.getAllByRole("button", { name: "Delete account" }).at(-1)!);

  await expect.poll(() => router.state.location.pathname).toBe("/login");
  expect(deleted).toBe(1);
});

test("cancelling the delete dialog sends nothing", async () => {
  signedInOperator();
  let deleted = 0;
  server.use(
    http.delete(`${API}/owners/me`, () => {
      deleted += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { router } = renderApp("/console/profile");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete account" }));
  await screen.findByRole("dialog");
  await user.click(screen.getByRole("button", { name: "Cancel" }));

  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
  expect(deleted).toBe(0);
  expect(router.state.location.pathname).toBe("/console/profile");
});

test("a failed deletion keeps the account and the owner in the console", async () => {
  signedInOperator();
  server.use(http.delete(`${API}/owners/me`, () => HttpResponse.json({}, { status: 500 })));
  const { router } = renderApp("/console/profile");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Delete account" }));
  await screen.findByRole("dialog");
  await user.click(screen.getAllByRole("button", { name: "Delete account" }).at(-1)!);

  expect(await screen.findByText("The account was not deleted. Try again.")).toBeTruthy();
  expect(router.state.location.pathname).toBe("/console/profile");
});

test.each([
  { role: "Member", owner: ownerProfile(), sources: false, asks: true },
  { role: "Operator", owner: operatorProfile(), sources: true, asks: false },
  { role: "Staff", owner: staffProfile(), sources: false, asks: false },
  { role: "Administrator", owner: superuserProfile(), sources: true, asks: false },
])("a $role sees that role and what it opens", async ({ role, owner, sources, asks }) => {
  serveSession(owner);
  server.use(http.get(`${API}/owners/me/operator-request`, () => problem(404, "Not found.")));
  renderApp("/console/profile?tab=access");

  const heading = await screen.findByRole("heading", { level: 1, name: owner.name });
  expect(within(heading.parentElement!).getByText(role)).toBeTruthy();
  if (asks) {
    expect(await screen.findByRole("button", { name: "Request operator role" })).toBeTruthy();
  }
  expect(screen.queryByRole("link", { name: "Open sources" }) !== null).toBe(sources);
  expect(screen.queryByRole("heading", { level: 2, name: "Operator role" }) !== null).toBe(asks);
});

test.each([
  { who: "a member", owner: ownerProfile(), rate: {} },
  { who: "an operator", owner: operatorProfile(), rate: { source_rate_alerts_enabled: true } },
])("$who saves the notifications with the cooldown in seconds", async ({ owner, rate }) => {
  serveSession(owner);
  server.use(http.get(`${API}/owners/me/operator-request`, () => problem(404, "Not found.")));
  const sent = record("put", "/owners/me", () => HttpResponse.json(owner));
  renderApp("/console/profile?tab=notifications");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("checkbox", { name: "Send status alerts" }));
  await user.type(screen.getByLabelText("Alarm email cooldown (hours)"), "2");
  await user.click(screen.getByRole("button", { name: "Save notifications" }));

  await expect
    .poll(() => sent)
    .toEqual([{ alarm_email_cooldown_seconds: 7200, status_alerts_enabled: false, ...rate }]);
});

test("account terms that changed since they were accepted ask for the new version", async () => {
  serveSession(ownerProfile({ role: "operator", terms_accepted_version: "platform-2025-01" }));
  renderApp("/console/profile");
  const user = userEvent.setup();

  await screen.findByText("Terms changed");
  await user.click(screen.getByRole("button", { name: "Review and accept" }));

  expect(await screen.findByRole("dialog")).toBeTruthy();
});

test("the heading counts the owner's meshes and devices, not the public ones, and opens each list on them", async () => {
  signedInOperator();
  server.use(
    http.get(`${API}/meshes`, () =>
      HttpResponse.json([
        mesh({ id: MESH_ID, device_count: 3 }),
        mesh({ id: OTHER_MESH_ID, device_count: 4 }),
        mesh({ id: STRANGER_ID, device_count: 50, owner_id: OTHER_OWNER_ID, is_public: true }),
      ]),
    ),
  );
  renderApp("/console/profile");
  await screen.findByRole("heading", { level: 1 });

  const meshes = await screen.findByRole("link", { name: /^Meshes ?2$/ });
  const devices = screen.getByRole("link", { name: /^Devices ?7$/ });
  const search = (link: HTMLElement) => new URL((link as HTMLAnchorElement).href).searchParams;
  expect(search(meshes).get("owner")).toBe(`is:${OWNER_ID}`);
  expect(search(devices).get("mesh_id")).toBe(`is_any_of:${MESH_ID}|${OTHER_MESH_ID}`);
});

test("an owner without meshes sees zeros that open nothing", async () => {
  signedInOperator();
  renderApp("/console/profile");

  expect(await screen.findAllByText("0")).toHaveLength(2);
  expect(screen.queryByRole("link", { name: /^Meshes ?0$/ })).toBeNull();
});
