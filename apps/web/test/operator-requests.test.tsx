import type { OperatorRequest, OperatorRequestAdmin, OperatorRequestDecision } from "@mtt/contracts";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { operatorRequest, serveConsole } from "./fixtures-data.ts";
import { ownerProfile, superuserProfile } from "./fixtures.ts";
import { renderApp, rowOf } from "./render.tsx";
import { API, server, record } from "./server.ts";

/** A superuser's session and an API holding `requests`, which filters them by `?status=`. */
function serveAdmin(requests: Array<OperatorRequestAdmin>, decide?: () => Response) {
  const asked: Array<string | null> = [];
  const decisions: Array<{ id: string; body: OperatorRequestDecision }> = [];
  serveConsole({ me: superuserProfile() });
  server.use(
    http.get(`${API}/operator-requests`, ({ request }) => {
      const status = new URL(request.url).searchParams.get("status");
      asked.push(status);
      return HttpResponse.json(requests.filter((row) => !status || status === "all" || row.status === status));
    }),
    http.put(`${API}/operator-requests/:id`, async ({ params, request }) => {
      decisions.push({ id: String(params.id), body: (await request.json()) as OperatorRequestDecision });
      return decide?.() ?? HttpResponse.json({ ...requests[0], status: "approved" });
    }),
  );
  return { asked, decisions };
}

test("a superuser sees the pending requests first, with the reason", async () => {
  const { asked } = serveAdmin([
    operatorRequest(),
    operatorRequest({ id: "40000000-0000-4000-8000-000000000002", status: "approved", owner_name: "Bo" }),
  ]);
  renderApp("/console/operator-requests");

  expect(await screen.findByText("Ada")).toBeTruthy();
  expect(screen.getByText("Bridge the town broker")).toBeTruthy();
  expect(screen.queryByText("Bo")).toBeNull();
  expect(asked).toContain("pending");
});

test("approving sends the decision and the note", async () => {
  const { decisions } = serveAdmin([operatorRequest()]);
  renderApp("/console/operator-requests");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Approve" }));
  await user.type(await screen.findByLabelText("Note to the requester"), "Welcome aboard");
  await user.click(screen.getByRole("button", { name: "Approve and make operator" }));

  await expect
    .poll(() => decisions)
    .toEqual([{ id: "40000000-0000-4000-8000-000000000001", body: { decision: "approve", note: "Welcome aboard" } }]);
});

test("rejecting sends a reject decision, with the note optional", async () => {
  const { decisions } = serveAdmin([operatorRequest()], () =>
    HttpResponse.json(operatorRequest({ status: "rejected" })),
  );
  renderApp("/console/operator-requests");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Reject" }));
  await user.click(await screen.findByRole("button", { name: "Reject request" }));

  await expect.poll(() => decisions.map((d) => d.body)).toEqual([{ decision: "reject", note: "" }]);
});

test("a request someone else already decided shows the conflict", async () => {
  serveAdmin([operatorRequest()], () => HttpResponse.json({ detail: "Already decided" }, { status: 409 }));
  renderApp("/console/operator-requests");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Approve" }));
  await user.click(await screen.findByRole("button", { name: "Approve and make operator" }));

  expect(await screen.findByText(/Someone already decided this request/)).toBeTruthy();
});

test("decided requests offer no approve or reject", async () => {
  const { asked } = serveAdmin([
    operatorRequest(),
    operatorRequest({
      id: "40000000-0000-4000-8000-000000000002",
      status: "approved",
      owner_name: "Bo",
      owner_email: "bo@example.test",
    }),
  ]);
  renderApp("/console/operator-requests");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("tab", { name: "All" }));

  await screen.findByText("Bo");
  const approvedRow = rowOf(/\bBo\b/);
  expect(within(approvedRow).queryByRole("button")).toBeNull();
  expect(within(rowOf(/\bAda\b/)).getAllByRole("button")).toHaveLength(2);
  expect(asked).toContain("all");
});

// The member's side, in the profile. The Account section offers the role where no plan limits anyone.
function serveMember(mine: OperatorRequest | null, post?: () => Response) {
  serveConsole({ me: ownerProfile() });
  server.use(
    http.get(`${API}/owners/me/operator-request`, () =>
      mine ? HttpResponse.json(mine) : HttpResponse.json({ detail: "Not found." }, { status: 404 }),
    ),
  );
  return record(
    "post",
    "/owners/me/operator-request",
    () => post?.() ?? HttpResponse.json({ ...pending, reason: "x" }, { status: 201 }),
  );
}
const pending = operatorRequest();

async function openRequest(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Request operator role" }));
  return within(await screen.findByRole("dialog", { name: "Request operator role" }));
}

test("a member who never asked must give a reason before the request is sent", async () => {
  const sent = serveMember(null);
  renderApp("/console/profile");
  const user = userEvent.setup();

  const dialog = await openRequest(user);

  // The textarea is `required`, so the form can't submit blank; whitespace passes that check.
  await user.type(dialog.getByLabelText(/Explain why you want to be an operator/), "   ");
  await user.click(dialog.getByRole("button", { name: "Request operator role" }));

  expect(await screen.findByText("Enter a reason for your request.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a member's request sends the trimmed reason", async () => {
  const sent = serveMember(null);
  renderApp("/console/profile");
  const user = userEvent.setup();

  const dialog = await openRequest(user);
  await user.type(dialog.getByLabelText(/Explain why you want to be an operator/), "  Our town broker  ");
  await user.click(dialog.getByRole("button", { name: "Request operator role" }));

  await expect.poll(() => sent).toEqual([{ reason: "Our town broker" }]);
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
});

test("a member with a pending request cannot send another", async () => {
  serveMember(pending);
  renderApp("/console/profile");

  expect(await screen.findByText(/An administrator will review it/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Request operator role" })).toBeNull();
});

test("a rejected member sees the note and may ask again", async () => {
  serveMember({ ...pending, status: "rejected", decision_note: "Need more detail" });
  renderApp("/console/profile");

  expect(await screen.findByText("Note: Need more detail")).toBeTruthy();
  expect(await screen.findByRole("button", { name: "Request operator role" })).toBeTruthy();
});

test("too many requests in a day is explained", async () => {
  serveMember(null, () => HttpResponse.json({ detail: "Throttled" }, { status: 429 }));
  renderApp("/console/profile");
  const user = userEvent.setup();

  const dialog = await openRequest(user);
  await user.type(dialog.getByLabelText(/Explain why you want to be an operator/), "Because");
  await user.click(dialog.getByRole("button", { name: "Request operator role" }));

  expect(await screen.findByText("Too many requests today. Try again tomorrow.")).toBeTruthy();
});

const REQUEST_ID = "40000000-0000-4000-8000-000000000001";

test("a request's own page approves it, sending the decision and note, and then offers no more", async () => {
  const { decisions } = serveAdmin([]);
  let row = operatorRequest();
  server.use(
    http.get(`${API}/operator-requests/${REQUEST_ID}`, () => HttpResponse.json(row)),
    http.put(`${API}/operator-requests/${REQUEST_ID}`, async ({ request }) => {
      decisions.push({ id: REQUEST_ID, body: (await request.json()) as OperatorRequestDecision });
      row = operatorRequest({ status: "approved", decision_note: "Welcome aboard" });
      return HttpResponse.json(row);
    }),
  );
  renderApp(`/console/operator-requests/${REQUEST_ID}`);
  const user = userEvent.setup();

  expect(await screen.findByText("Bridge the town broker")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Approve" }));
  await user.type(await screen.findByLabelText("Note to the requester"), "Welcome aboard");
  await user.click(screen.getByRole("button", { name: "Approve and make operator" }));

  await expect
    .poll(() => decisions)
    .toEqual([{ id: REQUEST_ID, body: { decision: "approve", note: "Welcome aboard" } }]);
  await waitFor(() => expect(screen.queryByRole("button", { name: "Approve" })).toBeNull());
  expect(screen.queryByRole("button", { name: "Reject" })).toBeNull();
});

test("a request's own page rejects it without a note", async () => {
  const { decisions } = serveAdmin([]);
  server.use(
    http.get(`${API}/operator-requests/${REQUEST_ID}`, () => HttpResponse.json(operatorRequest())),
    http.put(`${API}/operator-requests/${REQUEST_ID}`, async ({ request }) => {
      decisions.push({ id: REQUEST_ID, body: (await request.json()) as OperatorRequestDecision });
      return HttpResponse.json(operatorRequest({ status: "rejected" }));
    }),
  );
  renderApp(`/console/operator-requests/${REQUEST_ID}`);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Reject" }));
  await user.click(await screen.findByRole("button", { name: "Reject request" }));

  await expect.poll(() => decisions.map((d) => d.body)).toEqual([{ decision: "reject", note: "" }]);
});
