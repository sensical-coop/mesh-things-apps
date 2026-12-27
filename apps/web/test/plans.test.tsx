import type { OwnerPlan, PlanRequest, PlanRequestAdmin, PlanRequestCreate, PlanRequestDecision } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { planEndFrom } from "@/features/plan/model";
import { STRANGER_ID } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const REQUEST_ID = "50000000-0000-4000-8000-000000000001";
const MEDIUM = { code: "medium", name: "Medium", max_meshes: 3, max_active_devices: 50, max_sources: 1, max_sinks: 2 };
const FREE = { code: "free", name: "Free", max_meshes: 1, max_active_devices: 5, max_sources: 0, max_sinks: 0 };

function ownerPlan(overrides: Partial<OwnerPlan> = {}): OwnerPlan {
  return {
    plan: FREE,
    limits: { meshes: 1, active_devices: 5, sources: 0, sinks: 0 },
    usage: { meshes: 1, active_devices: 2, sources: 0, sinks: 0 },
    limits_enabled: true,
    unlimited: false,
    granted: false,
    granted_at: null,
    ends_at: null,
    ended_plan: null,
    readings_deletion: null,
    note: "",
    limit_hits: [],
    ...overrides,
  };
}

function planRequest(overrides: Partial<PlanRequestAdmin> = {}): PlanRequestAdmin {
  return {
    id: REQUEST_ID,
    plan: "medium",
    plan_name: "Medium",
    reason: "Three sites in town",
    months: 6,
    status: "pending",
    decision_note: "",
    decided_at: null,
    awaiting_start: false,
    started_at: null,
    ended_at: null,
    created_at: "2026-06-10T09:00:00Z",
    owner_id: STRANGER_ID,
    owner_name: "Ada",
    owner_email: "ada@example.test",
    decided_by_id: null,
    ...overrides,
  };
}

/** A member on their profile, with the plan and latest request the API answers for them. */
function serveMember(request: PlanRequest | null, plan = ownerPlan()) {
  const sent: { created: Array<PlanRequestCreate>; started: number } = { created: [], started: 0 };
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/owners/me/plan`, () => HttpResponse.json(plan)),
    http.get(`${API}/plans`, () => HttpResponse.json([FREE, MEDIUM])),
    // The profile also offers a member the operator role.
    http.get(`${API}/owners/me/operator-request`, () => HttpResponse.json({ detail: "None" }, { status: 404 })),
    http.get(`${API}/owners/me/plan-request`, () =>
      request ? HttpResponse.json(request) : HttpResponse.json({ detail: "No plan request" }, { status: 404 }),
    ),
    http.post(`${API}/owners/me/plan-request`, async ({ request: body }) => {
      sent.created.push((await body.json()) as PlanRequestCreate);
      return HttpResponse.json(planRequest(), { status: 201 });
    }),
    http.post(`${API}/owners/me/plan-request/start`, () => {
      sent.started += 1;
      return HttpResponse.json(ownerPlan({ plan: MEDIUM, granted: true, ends_at: "2026-12-10T09:00:00Z" }));
    }),
  );
  return sent;
}

test("a member asks for a plan for some months", async () => {
  const sent = serveMember(null);
  renderApp("/console/profile");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("combobox", { name: "Plan" }));
  await user.click(await screen.findByRole("option", { name: "Medium" }));
  const months = screen.getByLabelText("Months");
  await user.clear(months);
  await user.type(months, "6");
  await user.type(screen.getByLabelText("What do you need the plan for?"), "Three sites in town");
  await user.click(screen.getByRole("button", { name: "Request plan" }));

  await expect.poll(() => sent.created).toEqual([{ plan: "medium", months: 6, reason: "Three sites in town" }]);
});

test("the plan they are on is not offered again while it has no end", async () => {
  serveMember(null);
  renderApp("/console/profile");

  await userEvent.setup().click(await screen.findByRole("combobox", { name: "Plan" }));

  expect(await screen.findByRole("option", { name: "Medium" })).toBeTruthy();
  expect(screen.queryByRole("option", { name: "Free" })).toBeNull();
});

test("an approved request is started only after confirming it cannot be paused", async () => {
  const sent = serveMember(planRequest({ status: "approved", awaiting_start: true, months: 3 }));
  renderApp("/console/profile");
  const user = userEvent.setup();

  expect(await screen.findByText("Ready to start")).toBeTruthy();
  // No new request while one waits to start.
  expect(screen.queryByRole("button", { name: "Request plan" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Start" }));

  const dialog = await screen.findByRole("dialog");
  expect(dialog.textContent).toContain("for 3 months");
  expect(dialog.textContent).toContain("can't be paused");
  expect(sent.started).toBe(0);
  await user.click(screen.getByRole("button", { name: "Start plan" }));

  await expect.poll(() => sent.started).toBe(1);
});

/** `count` blocked devices, answered only to a request for the blocked ones. */
function serveBlockedDevices(count: number) {
  server.use(
    http.get(`${API}/devices`, ({ request }) =>
      HttpResponse.json({
        count: new URL(request.url).searchParams.get("is_allowed") === "false" ? count : 0,
        next: null,
        previous: null,
        results: [],
      }),
    ),
  );
}

test("an approved plan is announced across the console, with the devices still to allow", async () => {
  serveMember(planRequest({ status: "approved", awaiting_start: true }));
  serveBlockedDevices(3);
  renderApp("/console/meshes");

  const notice = await screen.findByText(/Your request for the Medium plan was approved/);
  expect(notice.textContent).toContain("You have 3 blocked devices");
  expect(screen.getByRole("link", { name: "Open profile" }).getAttribute("href")).toBe("/console/profile");
});

test("an active plan reminds of the blocked devices until dismissed", async () => {
  serveMember(
    planRequest({ status: "approved", started_at: "2026-06-11T09:00:00Z" }),
    ownerPlan({
      plan: MEDIUM,
      limits: { meshes: 3, active_devices: 50, sources: 1, sinks: 2 },
      granted: true,
      granted_at: "2026-06-11T09:00:00Z",
    }),
  );
  serveBlockedDevices(3);
  const { unmount } = renderApp("/console/meshes");

  expect(await screen.findByText(/Your Medium plan is active\. You have 3 blocked devices/)).toBeTruthy();
  const link = screen.getByRole("link", { name: "Review devices" });
  expect(new URL(link.getAttribute("href") ?? "", "http://localhost").searchParams.get("is_allowed")).toBe("is:false");
  await userEvent.setup().click(screen.getByRole("button", { name: "Dismiss" }));
  expect(screen.queryByText(/Your Medium plan is active/)).toBeNull();

  unmount();
  renderApp("/console/profile");
  expect(await screen.findByText(/on the Medium plan/)).toBeTruthy();
  expect(screen.queryByText(/Your Medium plan is active/)).toBeNull();
});

test("no reminder of blocked devices is shown when the plan has no room for them", async () => {
  serveMember(
    null,
    ownerPlan({
      usage: { meshes: 1, active_devices: 5, sources: 0, sinks: 0 },
      granted: true,
      granted_at: "2026-06-11T09:00:00Z",
    }),
  );
  serveBlockedDevices(3);
  renderApp("/console/profile");

  expect(await screen.findByText("5 of 5")).toBeTruthy();
  expect(screen.queryByText(/plan is active/)).toBeNull();
});

test("a pending request waits on a superuser, with nothing to start", async () => {
  serveMember(planRequest());
  renderApp("/console/profile");

  expect(await screen.findByText(/A superuser will review it/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
});

test("an owner whose plan ended is told so, why they are over the limit, and what will be deleted", async () => {
  serveMember(
    planRequest({ status: "approved", started_at: "2026-06-11T09:00:00Z", ended_at: "2026-12-11T09:00:00Z" }),
    ownerPlan({
      usage: { meshes: 3, active_devices: 2, sources: 0, sinks: 0 },
      ended_plan: {
        code: "medium",
        name: "Medium",
        started_at: "2026-06-11T09:00:00Z",
        ended_at: "2026-12-11T09:00:00Z",
      },
      readings_deletion: { delete_after: "2027-01-10T09:00:00Z", data_until: "2026-07-14T09:00:00Z" },
    }),
  );
  renderApp("/console/profile");

  expect(await screen.findByText(/on the Free plan\. Your Medium plan ended on December 11, 2026\./)).toBeTruthy();
  expect(await screen.findByText("Ended")).toBeTruthy();
  expect(screen.getByText("3, over the limit of 1")).toBeTruthy();
  expect(screen.getByText("2 of 5")).toBeTruthy();
  expect(screen.getByText(/What you have keeps working/)).toBeTruthy();
  expect(screen.getByText(/from before July 14, 2026 will be deleted on January 10, 2027/)).toBeTruthy();
  // They can ask for a plan again.
  expect(screen.getByRole("button", { name: "Request plan" })).toBeTruthy();
});

/** A superuser on the plan requests, with the decisions they send. */
function serveSuperuser(...requests: Array<PlanRequestAdmin>) {
  const decisions: Array<PlanRequestDecision> = [];
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile({ is_superuser: true, is_staff: true }))),
    http.get(`${API}/plan-requests`, ({ request }) => {
      const status = new URL(request.url).searchParams.get("status") ?? "pending";
      return HttpResponse.json(requests.filter((item) => item.status === status));
    }),
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.put(`${API}/plan-requests/:id`, async ({ request }) => {
      decisions.push((await request.json()) as PlanRequestDecision);
      return HttpResponse.json(planRequest());
    }),
  );
  return decisions;
}

test("a superuser approves a request for other months", async () => {
  const decisions = serveSuperuser(planRequest());
  renderApp("/console/plan-requests");
  const user = userEvent.setup();

  expect(await screen.findByText("Three sites in town")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Approve" }));
  const months = await screen.findByLabelText("Months");
  await user.clear(months);
  await user.type(months, "3");
  await user.click(screen.getByRole("button", { name: "Approve request" }));

  await expect.poll(() => decisions).toEqual([{ decision: "approve", note: "", months: 3 }]);
});

test("a superuser withdraws an approval only while its plan has not started", async () => {
  const decisions = serveSuperuser(
    planRequest({ status: "approved", awaiting_start: true }),
    planRequest({
      id: "50000000-0000-4000-8000-000000000002",
      status: "approved",
      reason: "Already running",
      started_at: "2026-06-11T09:00:00Z",
    }),
  );
  renderApp("/console/plan-requests");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("tab", { name: "Approved" }));
  expect(await screen.findByText("Already running")).toBeTruthy();
  // One button for the two approved requests.
  await user.click(screen.getByRole("button", { name: "Withdraw approval" }));

  const dialog = await screen.findByRole("dialog");
  expect(dialog.textContent).toContain("can no longer start the Medium plan");
  await user.type(within(dialog).getByLabelText("Note to the requester"), "The price changed");
  await user.click(within(dialog).getByRole("button", { name: "Withdraw approval" }));

  await expect.poll(() => decisions).toEqual([{ decision: "reject", note: "The price changed", months: null }]);
});

test("the end of a plan counts whole months, kept within a short month", () => {
  expect(planEndFrom(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
  expect(planEndFrom(new Date(2026, 5, 10, 9), 6)).toEqual(new Date(2026, 11, 10, 9));
});

const PAID = ownerPlan({
  plan: MEDIUM,
  granted: true,
  limits: { meshes: 3, active_devices: 50, sources: 0, sinks: 2 },
  usage: { meshes: 1, active_devices: 2, sources: 0, sinks: 0 },
});

test.each([
  { state: "on Free", plan: ownerPlan(), request: null, label: "Free plan", upgrade: true },
  { state: "waiting for an answer", plan: ownerPlan(), request: planRequest(), label: "Free plan", upgrade: false },
  { state: "with room left", plan: PAID, request: null, label: "Medium plan", upgrade: false },
  {
    state: "with a limit used up",
    plan: { ...PAID, usage: { ...PAID.usage, meshes: 3 } },
    request: null,
    label: "Medium plan",
    upgrade: true,
  },
])("the header names the plan and offers a higher one: $state", async ({ plan, request, label, upgrade }) => {
  serveMember(request, plan);
  renderApp("/console/profile");

  const header = within(await screen.findByRole("banner"));
  await header.findByText(label);
  // The profile's panel has the request by then, so the header does too.
  await screen.findByText(request ? /^Your request for Medium/ : "Request plan");
  expect(header.queryByRole("link", { name: "Upgrade" }) !== null).toBe(upgrade);
});

test("the header says nothing of plans where accounts have no limits", async () => {
  serveMember(null, ownerPlan({ limits_enabled: false }));
  renderApp("/console/profile");

  await screen.findByRole("heading", { level: 1 });
  expect(screen.queryByText("Free plan")).toBeNull();
});
