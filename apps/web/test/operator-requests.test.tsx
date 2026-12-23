import type { OperatorRequest, OperatorRequestAdmin, OperatorRequestDecision } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { mesh, operatorRequest, serveShell } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const superuser = () => ownerProfile({ is_superuser: true, is_staff: true });

/** A superuser's session and an API holding `requests`, which filters them by `?status=`. */
function serveAdmin(requests: Array<OperatorRequestAdmin>, decide?: () => Response) {
  const asked: Array<string | null> = [];
  const decisions: Array<{ id: string; body: OperatorRequestDecision }> = [];
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(superuser())),
    http.get(`${API}/operator-requests`, ({ request }) => {
      const status = new URL(request.url).searchParams.get("status");
      asked.push(status);
      return HttpResponse.json(requests.filter((row) => !status || status === "all" || row.status === status));
    }),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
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

  await user.click(await screen.findByRole("button", { name: "All" }));

  const approvedRow = (await screen.findByText("Bo")).closest("tr") as HTMLElement;
  expect(within(approvedRow).queryByRole("button")).toBeNull();
  expect(within(screen.getByText("Ada").closest("tr") as HTMLElement).getAllByRole("button")).toHaveLength(2);
  expect(asked).toContain("all");
});

test("the status filter asks the API for that status", async () => {
  const { asked } = serveAdmin([operatorRequest({ status: "rejected", owner_name: "Cy" })]);
  renderApp("/console/operator-requests");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Rejected" }));

  expect(await screen.findByText("Cy")).toBeTruthy();
  expect(asked).toContain("rejected");
});

test.each([
  ["staff", ownerProfile({ is_staff: true })],
  ["member", ownerProfile()],
  ["operator", ownerProfile({ role: "operator" })],
])("a %s cannot open the requests and lands on the meshes", async (_role, me) => {
  serveShell([mesh()]);
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(me)),
    http.get(`${API}/devices`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/sources`, () => HttpResponse.json([])),
  );
  const { router } = renderApp("/console/operator-requests");

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
});

// The member's side: the profile's "Operator role" panel.
function serveMember(mine: OperatorRequest | null, post?: () => Response) {
  const sent: Array<unknown> = [];
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/owners/me/operator-request`, () =>
      mine ? HttpResponse.json(mine) : HttpResponse.json({ detail: "Not found." }, { status: 404 }),
    ),
    http.post(`${API}/owners/me/operator-request`, async ({ request }) => {
      sent.push(await request.json());
      return post?.() ?? HttpResponse.json({ ...pending, reason: "x" }, { status: 201 });
    }),
  );
  return sent;
}
const pending: OperatorRequest = {
  id: "40000000-0000-4000-8000-000000000009",
  reason: "Bridge the town broker",
  status: "pending",
  decision_note: "",
  decided_at: null,
  created_at: "2026-06-10T09:00:00Z",
};

test("a member who never asked must give a reason before the request is sent", async () => {
  const sent = serveMember(null);
  renderApp("/console/profile");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Request operator role" }));

  // The textarea is `required`, so the form can't submit blank; whitespace passes that check.
  await user.type(screen.getByLabelText(/Explain why you want to be an operator/), "   ");
  await user.click(screen.getByRole("button", { name: "Request operator role" }));

  expect(await screen.findByText("Say why you need the operator role.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a member's request sends the trimmed reason", async () => {
  const sent = serveMember(null);
  renderApp("/console/profile");
  const user = userEvent.setup();

  await user.type(await screen.findByLabelText(/Explain why you want to be an operator/), "  Our town broker  ");
  await user.click(screen.getByRole("button", { name: "Request operator role" }));

  await expect.poll(() => sent).toEqual([{ reason: "Our town broker" }]);
});

test("a member with a pending request cannot send another", async () => {
  serveMember(pending);
  renderApp("/console/profile");

  expect(await screen.findByText(/A superuser will review it/)).toBeTruthy();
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

  await user.type(await screen.findByLabelText(/Explain why you want to be an operator/), "Because");
  await user.click(screen.getByRole("button", { name: "Request operator role" }));

  expect(await screen.findByText("Too many requests today. Try again tomorrow.")).toBeTruthy();
});
