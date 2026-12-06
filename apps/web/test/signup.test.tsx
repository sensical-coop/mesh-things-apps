import type { OwnerProfile, OwnerWithApiKey, Terms } from "@mtt/contracts";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server, signedOut } from "./server.ts";

const TERMS: Terms = {
  version: "platform-2026-09",
  locale: "en",
  title: "Terms",
  description: "Read these first.",
  statements: [
    { id: "tos", text: "I accept the Terms of Use." },
    { id: "privacy", text: "I accept the Privacy Policy." },
  ],
  footnote: "Data is kept 90 days.",
};
const PASSWORD = "correct-horse-battery";

/** The API with account terms on; `POST /owners` is answered by `onSignup`. */
function mockApi(onSignup: (body: unknown) => Response | Promise<Response>) {
  const sent: Array<unknown> = [];
  let session: OwnerProfile | null = null;
  server.use(
    http.get(`${API}/terms`, () => HttpResponse.json(TERMS)),
    http.get(`${API}/owners/me`, () => (session ? HttpResponse.json(session) : signedOut())),
    http.post(`${API}/owners`, async ({ request }) => {
      const body = await request.json();
      sent.push(body);
      return onSignup(body);
    }),
  );
  return {
    sent,
    startSession: (owner: OwnerProfile) => {
      session = owner;
    },
  };
}

async function fillCredentials(user: ReturnType<typeof userEvent.setup>, password = PASSWORD, confirm = password) {
  await user.type(await screen.findByLabelText("Name"), "Olu");
  await user.type(screen.getByLabelText("Email"), "olu@example.test");
  await user.type(screen.getByLabelText("Password"), password);
  await user.type(screen.getByLabelText("Confirm password"), confirm);
}

async function acceptAll(user: ReturnType<typeof userEvent.setup>) {
  for (const statement of TERMS.statements) {
    await user.click(await screen.findByRole("checkbox", { name: statement.text }));
  }
}

const submit = () => screen.getByRole("button", { name: "Create account" });

test("the submit stays disabled until every term statement is accepted", async () => {
  mockApi(() => HttpResponse.json({}));
  renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user);
  await user.click(await screen.findByRole("checkbox", { name: TERMS.statements[0]!.text }));
  expect((submit() as HTMLButtonElement).disabled).toBe(true);

  await user.click(screen.getByRole("checkbox", { name: TERMS.statements[1]!.text }));
  expect((submit() as HTMLButtonElement).disabled).toBe(false);
});

test("posts the typed account with the accepted terms version and lands on verify-pending", async () => {
  const api = mockApi(() => {
    api.startSession(ownerProfile({ is_active: false, email_verified_at: null }));
    const created: OwnerWithApiKey = {
      ...ownerProfile({ is_active: false, email_verified_at: null }),
      api_key: "mtt_secret",
    };
    return HttpResponse.json(created, { status: 201 });
  });
  const { router } = renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user);
  await acceptAll(user);
  await user.click(submit());

  await expect.poll(() => router.state.location.pathname).toBe("/verify-pending");
  expect(api.sent).toEqual([
    { name: "Olu", email: "olu@example.test", password: PASSWORD, terms_version: TERMS.version, terms_locale: "en" },
  ]);
  expect(await screen.findByText("olu@example.test")).toBeTruthy();
});

test("different passwords are flagged and nothing is sent", async () => {
  const api = mockApi(() => HttpResponse.json({}));
  const { router } = renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user, PASSWORD, `${PASSWORD}-typo`);
  await acceptAll(user);
  await user.click(submit());

  expect((await screen.findAllByText("Passwords don't match.")).length).toBeGreaterThan(0);
  expect(api.sent).toEqual([]);
  expect(router.state.location.pathname).toBe("/signup");
});

test("a password under 8 characters is refused before anything is sent", async () => {
  const api = mockApi(() => HttpResponse.json({}));
  renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user, "short12", "short12");
  await acceptAll(user);
  await user.click(submit());

  expect(await screen.findByText("Use at least 8 characters for the password.")).toBeTruthy();
  expect(api.sent).toEqual([]);
});

test("DRF field errors are shown to the user and keep them on the form", async () => {
  mockApi(() =>
    HttpResponse.json(
      { email: ["A user with that email already exists."], password: ["This password is too common."] },
      { status: 400 },
    ),
  );
  const { router } = renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user);
  await acceptAll(user);
  await user.click(submit());

  expect(await screen.findByText(/This password is too common\. A user with that email already exists\./)).toBeTruthy();
  expect(router.state.location.pathname).toBe("/signup");
  expect((submit() as HTMLButtonElement).disabled).toBe(false);
});

test("a throttled signup says how long to wait, in minutes", async () => {
  mockApi(() =>
    HttpResponse.json({ detail: "Request was throttled. Expected available in 125 seconds." }, { status: 429 }),
  );
  renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user);
  await acceptAll(user);
  await user.click(submit());

  expect(await screen.findByText("Too many attempts. Try again in 3 minutes.")).toBeTruthy();
});

test("out-of-date terms reset the acceptance so they must be accepted again", async () => {
  mockApi(() => HttpResponse.json({ terms_version: ["These terms are out of date."] }, { status: 400 }));
  renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user);
  await acceptAll(user);
  await user.click(submit());

  expect(await screen.findByText("These terms are out of date.")).toBeTruthy();
  await expect.poll(() => (submit() as HTMLButtonElement).disabled).toBe(true);
  expect(
    (screen.getByRole("checkbox", { name: TERMS.statements[0]!.text }) as HTMLElement).getAttribute("aria-checked"),
  ).toBe("false");
});

test("an instance without terms shows none and signs up without a terms version", async () => {
  const api = mockApi(() => {
    api.startSession(ownerProfile({ is_active: false, email_verified_at: null }));
    return HttpResponse.json({ ...ownerProfile({ is_active: false }), api_key: "k" }, { status: 201 });
  });
  server.use(http.get(`${API}/terms`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })));
  const { router } = renderApp("/signup");
  const user = userEvent.setup();

  await fillCredentials(user);
  await expect.poll(() => (submit() as HTMLButtonElement).disabled).toBe(false);
  await user.click(submit());

  await expect.poll(() => router.state.location.pathname).toBe("/verify-pending");
  expect(api.sent).toEqual([{ name: "Olu", email: "olu@example.test", password: PASSWORD }]);
});
