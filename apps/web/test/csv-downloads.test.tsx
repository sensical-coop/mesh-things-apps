import type { Export, ExportRequest } from "@mtt/contracts";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MESH_ID, OTHER_MESH_ID, STRANGER_ID, device, exportRow, mesh, serveShell } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

beforeEach(() => {
  // The form opens on the last 7 days up to today (UTC).
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});
afterEach(() => vi.useRealTimers());

/** The export a request creates; from then on the list has it first. */
const NEW_ID = "30000000-0000-4000-8000-0000000000ff";

/** The page's routes; returns the bodies POSTed to the mesh's exports. */
function serve(exports: Array<Export> = [], post?: () => Response) {
  const sent: Array<ExportRequest> = [];
  const listed = [...exports];
  serveShell([mesh(), mesh({ id: OTHER_MESH_ID, label: "Theirs", owner_id: STRANGER_ID })]);
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(ownerProfile())),
    http.get(`${API}/meshes/${MESH_ID}/devices`, () =>
      HttpResponse.json([
        device(),
        device({ uuid: "20000000-0000-4000-8000-000000000002", node_id: 102, name: "Cellar sensor" }),
      ]),
    ),
    http.get(`${API}/readings/exports`, () => HttpResponse.json(listed)),
    http.post(`${API}/readings/meshes/${MESH_ID}/exports`, async ({ request }) => {
      sent.push((await request.json()) as ExportRequest);
      if (post) {
        return post();
      }
      const row = exportRow({ id: NEW_ID, status: "queued", url: null, size: null, days_done: 0 });
      listed.unshift(row);
      return HttpResponse.json(row, { status: 201 });
    }),
  );
  return sent;
}

const submit = () => screen.findByRole("button", { name: "Prepare CSV" });
const setDay = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

test("prepares a CSV of every device for the last 7 days by default", async () => {
  const sent = serve();
  renderApp("/console/csv-downloads");

  await userEvent.setup().click(await submit());

  await expect.poll(() => sent).toEqual([{ format: "csv", start: "2026-06-09", stop: "2026-06-15" }]);
});

test("sends only the chosen devices", async () => {
  const sent = serve();
  renderApp("/console/csv-downloads");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("checkbox", { name: "Every device of the mesh" }));
  await user.click(await screen.findByRole("checkbox", { name: "Cellar sensor" }));
  await user.click(await submit());

  await expect.poll(() => sent).toEqual([{ format: "csv", start: "2026-06-09", stop: "2026-06-15", node_ids: [102] }]);
});

test("asks for at least one device and blocks the request while none is ticked", async () => {
  const sent = serve();
  renderApp("/console/csv-downloads");

  await userEvent.setup().click(await screen.findByRole("checkbox", { name: "Every device of the mesh" }));

  expect(await screen.findByText("Choose at least one device.")).toBeTruthy();
  expect(((await submit()) as HTMLButtonElement).disabled).toBe(true);
  expect(sent).toEqual([]);
});

test("a range over the limit explains itself and blocks the request", async () => {
  const sent = serve();
  renderApp("/console/csv-downloads");
  await submit();

  setDay("First day", "2025-01-01");

  expect(await screen.findByText("531 days selected. A download covers at most 366 days.")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Prepare CSV" }) as HTMLButtonElement).disabled).toBe(true);
  expect(sent).toEqual([]);
});

test("a last day before the first blocks the request", async () => {
  serve();
  renderApp("/console/csv-downloads");
  await submit();

  setDay("Last day", "2026-06-01");

  expect(await screen.findByText("The last day comes before the first.")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Prepare CSV" }) as HTMLButtonElement).disabled).toBe(true);
});

test("a full year is still accepted", async () => {
  const sent = serve();
  renderApp("/console/csv-downloads");
  await submit();

  setDay("First day", "2025-06-15");
  await userEvent.setup().click(screen.getByRole("button", { name: "Prepare CSV" }));

  await expect.poll(() => sent).toEqual([{ format: "csv", start: "2025-06-15", stop: "2026-06-15" }]);
});

test("tells the user a download is already being prepared when the API refuses with 429", async () => {
  serve([], () => HttpResponse.json({ detail: "Throttled" }, { status: 429 }));
  renderApp("/console/csv-downloads");

  await userEvent.setup().click(await submit());

  expect(
    await screen.findByText("You already have a download being prepared. Request this one once it's ready."),
  ).toBeTruthy();
});

test("shows a field error from the API", async () => {
  serve([], () => HttpResponse.json({ stop: ["Cannot be in the future."] }, { status: 400 }));
  renderApp("/console/csv-downloads");

  await userEvent.setup().click(await submit());

  expect(await screen.findByText("Cannot be in the future.")).toBeTruthy();
});

test("lists only own meshes in the form", async () => {
  serve();
  renderApp("/console/csv-downloads");
  await submit();

  expect(screen.queryByText("Theirs")).toBeNull();
});

test("says so when the user owns no mesh", async () => {
  serve();
  serveShell([mesh({ owner_id: STRANGER_ID })]);
  renderApp("/console/csv-downloads");

  expect(await screen.findByText(/You don't own any yet/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Prepare CSV" })).toBeNull();
});

test("a ready download links to its file; failed and expired ones show why and can be asked again", async () => {
  serve([
    exportRow({ id: "30000000-0000-4000-8000-000000000001" }),
    exportRow({
      id: "30000000-0000-4000-8000-000000000002",
      status: "failed",
      error: "Disk full",
      url: null,
      size: null,
    }),
    exportRow({ id: "30000000-0000-4000-8000-000000000003", status: "expired", url: null }),
  ]);
  renderApp("/console/csv-downloads");

  const link = await screen.findByRole("link", { name: "Download" });
  expect(link.getAttribute("href")).toBe("http://files.test/garden.zip");
  expect(screen.getByText("Ready")).toBeTruthy();
  expect(screen.getByText("Failed")).toBeTruthy();
  expect(screen.getByText("Disk full")).toBeTruthy();
  expect(screen.getByText("Expired")).toBeTruthy();
  expect(screen.getAllByRole("button", { name: "Request again" })).toHaveLength(2);
});

test("only CSV exports are listed on this page", async () => {
  serve([exportRow({ format: "parquet", filename: "p.zip" })]);
  renderApp("/console/csv-downloads");

  expect(await screen.findByText("No downloads yet.")).toBeTruthy();
});

test("requesting an expired download again repeats its range and devices", async () => {
  const sent = serve([exportRow({ status: "expired", url: null, node_ids: [102] })]);
  renderApp("/console/csv-downloads");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Request again" }));

  await expect.poll(() => sent).toEqual([{ format: "csv", start: "2026-06-01", stop: "2026-06-03", node_ids: [102] }]);
});

test("a download of chosen devices names them, and a node no longer on the mesh keeps its number", async () => {
  serve([exportRow({ node_ids: [102, 999] })]);
  renderApp("/console/csv-downloads");

  expect(await screen.findByText("Cellar sensor, Node 999")).toBeTruthy();
});

test("while one download is being prepared, requesting another again is blocked", async () => {
  const sent = serve([
    exportRow({ id: "30000000-0000-4000-8000-000000000001", status: "running", url: null, size: null, days_done: 1 }),
    exportRow({ id: "30000000-0000-4000-8000-000000000002", status: "expired", url: null }),
  ]);
  renderApp("/console/csv-downloads");

  const again = (await screen.findByRole("button", { name: "Request again" })) as HTMLButtonElement;
  expect(screen.getByText("Preparing")).toBeTruthy();
  expect(again.disabled).toBe(true);
  await userEvent.setup().click(again);
  expect(sent).toEqual([]);
});

test("while any download is being prepared, Prepare CSV is blocked and says why", async () => {
  const sent = serve([exportRow({ format: "parquet", status: "queued", url: null, size: null, days_done: 0 })]);
  renderApp("/console/csv-downloads");

  const prepare = (await submit()) as HTMLButtonElement;
  expect(
    await screen.findByText("You already have a download being prepared. Request this one once it's ready."),
  ).toBeTruthy();
  expect(prepare.disabled).toBe(true);
  await userEvent.setup().click(prepare);
  expect(sent).toEqual([]);
});

test("a quick range sets both days, is the pressed one, and the contents follow it", async () => {
  const sent = serve();
  renderApp("/console/csv-downloads");
  const user = userEvent.setup();
  await submit();
  const contents = within(screen.getByRole("region", { name: "What you'll get" }));
  expect(screen.getByRole("button", { name: "Last 7 days" }).getAttribute("aria-pressed")).toBe("true");
  expect(contents.getByText("5 more days")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Last 30 days" }));

  expect(screen.getByRole("button", { name: "Last 30 days" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "Last 7 days" }).getAttribute("aria-pressed")).toBe("false");
  expect(contents.getByText("2026-05-17/")).toBeTruthy();
  expect(contents.getByText("28 more days")).toBeTruthy();
  expect(contents.getByText("2026-06-15/")).toBeTruthy();
  await user.click(await submit());
  await expect.poll(() => sent).toEqual([{ format: "csv", start: "2026-05-17", stop: "2026-06-15" }]);
});

test("the contents of a single day show one folder, and those of an invalid range none in particular", async () => {
  serve();
  renderApp("/console/csv-downloads");
  await submit();
  const contents = within(screen.getByRole("region", { name: "What you'll get" }));

  setDay("First day", "2026-06-15");
  expect(contents.getAllByText("2026-06-15/")).toHaveLength(1);
  expect(contents.queryByText(/more day/)).toBeNull();

  setDay("Last day", "2026-06-01");
  expect(contents.getByText("YYYY-MM-DD/")).toBeTruthy();
});

test("a request is confirmed rather than refused, through later edits, until it's ready", async () => {
  serve();
  const preparing = "Preparing your download. We'll email you when it's ready.";
  renderApp("/console/csv-downloads");
  const user = userEvent.setup();

  await user.click(await submit());
  expect(await screen.findByText(preparing)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Last 90 days" }));
  expect(screen.getByText(preparing)).toBeTruthy();
  expect(screen.queryByText(/You already have a download/)).toBeNull();

  server.use(http.get(`${API}/readings/exports`, () => HttpResponse.json([exportRow({ id: NEW_ID })])));
  expect(await screen.findByText("Your download is ready, in the history below.", {}, { timeout: 5000 })).toBeTruthy();
  expect(((await submit()) as HTMLButtonElement).disabled).toBe(false);
}, 10_000);

test("shows how many days of a running download are built", async () => {
  serve([exportRow({ status: "running", url: null, size: null, days_done: 1 })]);
  renderApp("/console/csv-downloads");

  // One by the form, one in the history.
  const bars = await screen.findAllByRole("progressbar", { name: "1 of 3 days" });
  expect(bars.map((bar) => bar.getAttribute("aria-valuenow"))).toEqual(["1", "1"]);
});

test("a queued download has no bar yet", async () => {
  serve([exportRow({ status: "queued", url: null, size: null, days_done: 0 })]);
  renderApp("/console/csv-downloads");

  expect(await screen.findByText("Queued")).toBeTruthy();
  expect(screen.queryByRole("progressbar")).toBeNull();
});

test("other days keeps a node that has left the mesh in sight and in the count", async () => {
  const sent = serve([exportRow({ node_ids: [102, 999] })]);
  renderApp("/console/csv-downloads");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Request other days for the same devices" }));

  expect(await screen.findByText("2 of 3 chosen")).toBeTruthy();
  await user.click(screen.getByRole("checkbox", { name: "Node 999" }));
  expect(screen.getByText("1 of 3 chosen")).toBeTruthy();
  await user.click(await submit());
  await expect.poll(() => sent).toEqual([{ format: "csv", start: "2026-05-29", stop: "2026-05-31", node_ids: [102] }]);
});
