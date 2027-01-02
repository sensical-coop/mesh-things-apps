import type { OwnerPlan, PlanRequest, PlanRequestAdmin, PlanRequestCreate, PlanRequestDecision } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { planEndFrom, suggestedPlan } from "@/features/plan/model";
import { STRANGER_ID } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const REQUEST_ID = "50000000-0000-4000-8000-000000000001";
const MEDIUM = {
  code: "medium",
  name: "Medium",
  max_meshes: 3,
  max_active_devices: 50,
  max_sources: 1,
  max_sinks: 2,
  monthly_price: "25.00",
  yearly_price: "250.00",
  operator_monthly_price: "49.00",
};
const FREE = {
  code: "free",
  name: "Free",
  max_meshes: 1,
  max_active_devices: 5,
  max_sources: 0,
  max_sinks: 0,
  monthly_price: "0.00",
  yearly_price: "0.00",
  operator_monthly_price: null,
};
const CUSTOM = {
  code: "custom",
  name: "Custom",
  monthly_price: null,
  yearly_price: null,
  operator_monthly_price: null,
};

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

const PLANS_PAGE = "/console/profile?tab=plan";

test("a member asks for a plan for some months from the header", async () => {
  const sent = serveMember(null);
  renderApp("/console/profile");
  const user = userEvent.setup();
  await user.click(await screen.findByRole("link", { name: "Free plan. See plans" }));
  await user.click(await screen.findByRole("button", { name: "Request Medium" }));

  const dialog = within(await screen.findByRole("dialog", { name: "Request the Medium plan" }));
  const months = dialog.getByLabelText("Months");
  await user.clear(months);
  await user.type(months, "6");
  await user.type(dialog.getByLabelText("Reason for your request"), "Three sites in town");
  await user.click(dialog.getByRole("button", { name: "Request plan" }));

  await expect.poll(() => sent.created).toEqual([{ plan: "medium", months: 6, reason: "Three sites in town" }]);
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
});

test("a request without valid months is not sent and says so", async () => {
  const sent = serveMember(null);
  renderApp(PLANS_PAGE);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Request Medium" }));

  const months = await screen.findByLabelText("Months");
  await user.clear(months);
  await user.type(months, "40");
  await user.type(screen.getByLabelText("Reason for your request"), "Three sites in town");
  await user.click(screen.getByRole("button", { name: "Request plan" }));

  await expect.poll(() => months.getAttribute("aria-invalid")).toBe("true");
  expect(sent.created).toEqual([]);
});

test("the plan they are on is shown but not offered again while it has no end", async () => {
  serveMember(null);
  renderApp(PLANS_PAGE);

  expect(await screen.findByRole("button", { name: "Request Medium" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Free$/ })).toBeNull();
  expect(screen.getByRole("heading", { level: 3, name: "Free" }).closest("li")?.textContent).toContain("Your plan");
});

test("the plans show their prices, and lead a member to the operator request", async () => {
  serveMember(null);
  server.use(
    http.get(`${API}/plans`, () =>
      HttpResponse.json([FREE, MEDIUM, { ...LARGE, monthly_price: "149.50", operator_monthly_price: "59.00" }, CUSTOM]),
    ),
  );
  const { router } = renderApp(PLANS_PAGE);

  const card = async (name: string) =>
    (await screen.findByRole("heading", { level: 3, name })).closest("li")?.textContent;
  expect(await card("Free")).not.toContain("per year");
  expect(await card("Medium")).toContain("€25 per month€250 per year, 2 months free");
  expect(await card("Large")).toContain("€149.50 per month");
  expect(await card("Custom")).not.toContain("per month");
  expect(
    screen.getByText("Operators on the Medium or Large plan can add real-time data connectors from €49 a month."),
  ).toBeTruthy();

  await userEvent.setup().click(screen.getByRole("link", { name: "Request operator role" }));
  await expect.poll(() => router.state.location.searchStr).toContain("tab=access");
});

test("a plan with an end can be renewed", async () => {
  serveMember(null, ownerPlan({ plan: MEDIUM, granted: true, ends_at: "2027-03-01T09:00:00Z" }));
  renderApp(PLANS_PAGE);

  expect(await screen.findByRole("button", { name: "Renew Medium" })).toBeTruthy();
  // The account returns to Free by itself, so it is not offered, only dated.
  expect(screen.queryByRole("button", { name: "Request Free" })).toBeNull();
  expect(screen.getByText("From Mar 1, 2027")).toBeTruthy();
});

const ON_MEDIUM = { plan: MEDIUM, limits: { meshes: 3, active_devices: 50, sources: 1, sinks: 2 } };
const LARGE = { code: "large", name: "Large", max_meshes: 10, max_active_devices: 250, max_sources: 1, max_sinks: 2 };

function usage(active_devices: number) {
  return { meshes: 1, active_devices, sources: 0, sinks: 0 };
}

test("the plan suggested is the smallest that holds what they use, never a lower one", () => {
  const plans = [FREE, MEDIUM, LARGE];
  const end = "2027-03-01T09:00:00Z";
  const refused = { kind: "active_devices", first_at: end, last_at: end, count: 1, offer_sent_at: null } as const;

  expect(suggestedPlan(plans, ownerPlan())).toBe(MEDIUM);
  expect(suggestedPlan(plans, ownerPlan({ usage: usage(60) }))).toBe(LARGE);
  // More than any plan holds: the highest.
  expect(suggestedPlan(plans, ownerPlan({ usage: usage(900) }))).toBe(LARGE);
  expect(suggestedPlan(plans, ownerPlan({ ...ON_MEDIUM, ends_at: end, usage: usage(2) }))).toBe(MEDIUM);
  expect(suggestedPlan(plans, ownerPlan({ ...ON_MEDIUM, ends_at: end, usage: usage(50), limit_hits: [refused] }))).toBe(
    LARGE,
  );
  expect(suggestedPlan([FREE, MEDIUM], ownerPlan({ ...ON_MEDIUM, ends_at: end, usage: usage(900) }))).toBe(MEDIUM);
  expect(suggestedPlan([FREE, MEDIUM], ownerPlan(ON_MEDIUM))).toBeUndefined();
});

test("a plan that holds less than they use says so, and theirs does not", async () => {
  serveMember(null, ownerPlan({ ...ON_MEDIUM, granted: true, usage: usage(41) }));
  renderApp(PLANS_PAGE);

  const free = (await screen.findByRole("heading", { name: "Free" })).closest("li");
  const medium = screen.getByRole("heading", { name: "Medium" }).closest("li");
  expect(free?.textContent).toContain("Less than you use");
  expect(medium?.textContent).not.toContain("Less than you use");
});

test("asking for a plan shows what changes, and warns when it holds less than they use", async () => {
  serveMember(null, ownerPlan({ ...ON_MEDIUM, granted: true, usage: usage(41) }));
  renderApp(PLANS_PAGE);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Request Free" }));

  const dialog = await screen.findByRole("dialog", { name: "Request the Free plan" });
  const devices = within(dialog).getByText("Active devices").closest("div");
  expect(devices?.textContent).toContain("505");
  expect(within(dialog).getByText(/You already use more than this plan includes/)).toBeTruthy();
});

test("a full limit says when it last refused something, and stops once there is room", async () => {
  const hit = {
    kind: "active_devices",
    first_at: "2026-06-11T09:00:00Z",
    last_at: "2026-06-12T09:00:00Z",
    count: 3,
    offer_sent_at: null,
  } as const;
  serveMember(null, ownerPlan({ usage: usage(5), limit_hits: [hit] }));
  const { unmount } = renderApp(PLANS_PAGE);
  expect(await screen.findByText("Full. Last refused one on Jun 12")).toBeTruthy();

  unmount();
  serveMember(null, ownerPlan({ usage: usage(4), limit_hits: [hit] }));
  renderApp(PLANS_PAGE);
  expect(await screen.findByText("4 of 5")).toBeTruthy();
  expect(screen.queryByText(/Last refused/)).toBeNull();
});

test("starting a plan before the current one ends warns that its time left is lost", async () => {
  serveMember(
    planRequest({ status: "approved", awaiting_start: true }),
    ownerPlan({ ...ON_MEDIUM, granted: true, ends_at: "2027-03-01T09:00:00Z" }),
  );
  renderApp(PLANS_PAGE);
  await userEvent.setup().click(await screen.findByRole("button", { name: "Start the Medium plan" }));

  expect((await screen.findByRole("dialog")).textContent).toContain(
    "runs until March 1, 2027. Starting now replaces it",
  );
});

test("while a request waits, its plan shows the status and none can be asked for", async () => {
  serveMember(planRequest());
  renderApp(PLANS_PAGE);

  expect(await screen.findByText(/^Your request for Medium/)).toBeTruthy();
  const medium = await screen.findByRole("heading", { level: 3, name: "Medium" });
  expect(medium.closest("li")?.textContent).toContain("Pending");
  expect(screen.queryByRole("button", { name: /^(Request|Renew)/ })).toBeNull();
});

test("an approved request is started only after confirming it cannot be paused", async () => {
  const sent = serveMember(planRequest({ status: "approved", awaiting_start: true, months: 3 }));
  renderApp("/console/profile?tab=plan");
  const user = userEvent.setup();

  // By the request and on its plan.
  expect(await screen.findAllByText("Ready to start")).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "Start the Medium plan" }));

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
  expect(screen.getByRole("link", { name: "Open profile" }).getAttribute("href")).toBe("/console/profile?tab=plan");
});

test("an approved plan is announced even when the devices did not load", async () => {
  serveMember(planRequest({ status: "approved", awaiting_start: true }));
  server.use(http.get(`${API}/devices`, () => HttpResponse.json({ detail: "Down" }, { status: 500 })));
  renderApp("/console/meshes");

  const notice = await screen.findByText(/Your request for the Medium plan was approved/);
  expect(notice.textContent).not.toContain("blocked");
});

test("the dialog to start a plan closes once another request replaces the one it shows", async () => {
  const approved = planRequest({ status: "approved", awaiting_start: true });
  serveMember(approved);
  const { client } = renderApp(PLANS_PAGE);
  await userEvent.setup().click(await screen.findByRole("button", { name: "Start the Medium plan" }));
  expect(await screen.findByRole("dialog")).toBeTruthy();

  serveMember({ ...approved, id: "50000000-0000-4000-8000-000000000002", plan: "large", plan_name: "Large" });
  await client.invalidateQueries();

  expect(await screen.findByRole("button", { name: "Start the Large plan", hidden: true })).toBeTruthy();
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
});

test("a plan that did not load says so and is asked for again", async () => {
  serveMember(null);
  server.use(http.get(`${API}/owners/me/plan`, () => HttpResponse.json({ detail: "Down" }, { status: 500 })));
  renderApp(PLANS_PAGE);

  expect(await screen.findByText("We couldn't load your plan.")).toBeTruthy();
  serveMember(null);
  await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Free plan" })).toBeTruthy();
});

test.each(["/console/plan", "/console/plan/request"])("the emails' link %s opens the plan section", async (path) => {
  serveMember(null);
  const { router } = renderApp(path);

  expect(await screen.findByRole("heading", { name: "Free plan" })).toBeTruthy();
  expect(router.state.location.href).toBe(PLANS_PAGE);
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
  renderApp("/console/profile?tab=plan");
  expect(await screen.findByRole("heading", { name: "Medium plan" })).toBeTruthy();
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
  renderApp("/console/profile?tab=plan");

  expect(await screen.findByText("5 of 5")).toBeTruthy();
  expect(screen.queryByText(/plan is active/)).toBeNull();
});

test("a pending request waits on a superuser, with nothing to start", async () => {
  serveMember(planRequest());
  renderApp("/console/profile?tab=plan");

  expect(await screen.findByText(/An administrator will review it/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Start/ })).toBeNull();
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
  renderApp("/console/profile?tab=plan");

  expect(await screen.findByRole("heading", { name: "Free plan" })).toBeTruthy();
  expect(screen.getByText("Your Medium plan ended on December 11, 2026.")).toBeTruthy();
  // The request behind the ended plan has nothing to add.
  expect(screen.queryByText(/^Your request for/)).toBeNull();
  expect(screen.getByText("3 of 1")).toBeTruthy();
  expect(screen.getAllByText(/over the limit$/).map((mark) => mark.textContent)).toEqual(["2 over the limit"]);
  expect(screen.getByText("2 of 5")).toBeTruthy();
  expect(screen.getByText(/Everything keeps working/)).toBeTruthy();
  expect(screen.getByText("Readings are deleted on Jan 10, 2027")).toBeTruthy();
  expect(screen.getByText(/from before July 14, 2026/)).toBeTruthy();
  // They can ask for a plan again.
  expect(await screen.findByRole("button", { name: "Request Medium" })).toBeTruthy();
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

test("the emails' link to a plan request opens the list", async () => {
  serveSuperuser(planRequest());
  const { router } = renderApp(`/console/plan-requests/${REQUEST_ID}`);

  expect(await screen.findByText("Three sites in town")).toBeTruthy();
  expect(router.state.location.pathname).toBe("/console/plan-requests");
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
  expect(dialog.textContent).toContain("will no longer be able to start the Medium plan");
  await user.type(within(dialog).getByLabelText("Note to the requester"), "The price changed");
  await user.click(within(dialog).getByRole("button", { name: "Withdraw approval" }));

  await expect.poll(() => decisions).toEqual([{ decision: "reject", note: "The price changed", months: null }]);
});

test("the end of a plan counts whole months, kept within a short month", () => {
  expect(planEndFrom(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
  expect(planEndFrom(new Date(2026, 5, 10, 9), 6)).toEqual(new Date(2026, 11, 10, 9));
});

test("the user menu leads to the profile and to its plans, where another is requested", async () => {
  serveMember(null);
  renderApp("/console/profile");
  const user = userEvent.setup();

  const header = within(await screen.findByRole("banner"));
  await header.findByText("Free plan");
  await user.click(header.getByRole("button", { name: "Profile" }));
  expect((await screen.findByRole("menuitem", { name: "Profile" })).getAttribute("href")).toBe("/console/profile");
  expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeTruthy();
  await user.click(screen.getByRole("menuitem", { name: "Plan" }));

  await user.click(await screen.findByRole("button", { name: "Request Medium" }));
  expect(await screen.findByRole("dialog", { name: "Request the Medium plan" })).toBeTruthy();
});

test("where accounts have no limits the console says nothing of plans, and their address opens Account", async () => {
  serveMember(null, ownerPlan({ limits_enabled: false }));
  renderApp("/console/profile?tab=plan");

  expect(await screen.findByRole("heading", { level: 2, name: "Account" })).toBeTruthy();
  expect(screen.queryByText("Free plan")).toBeNull();
  expect(screen.queryByRole("link", { name: "Plan" })).toBeNull();
});
