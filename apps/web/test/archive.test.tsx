import type { ArchiveManifest, Export, ExportRequest, OwnerProfile } from "@mtt/contracts";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { OTHER_MESH_ID, STRANGER_ID, device, exportRow, mesh, serveShell } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const manifest = (meshId: string): ArchiveManifest => ({
  mesh_id: meshId,
  prefix: `s3://archive/${meshId}/`,
  partitions: [
    { dt: "2026-06-01", hour: 0, size: 100, last_modified: "2026-06-02T00:00:00Z" },
    { dt: "2026-06-03", hour: 5, size: 200, last_modified: "2026-06-04T00:00:00Z" },
  ],
});

const operator = () => ownerProfile({ role: "operator" });
const superuser = () => ownerProfile({ is_superuser: true, is_staff: true });

/** The archive page's routes for `me`; returns the bodies POSTed to the mesh's exports. */
function serve(
  me: OwnerProfile,
  opts: { archived?: Array<string>; exports?: Array<Export>; manifestStatus?: number } = {},
) {
  const sent: Array<ExportRequest> = [];
  serveShell([mesh(), mesh({ id: OTHER_MESH_ID, label: "Theirs", owner_id: STRANGER_ID })]);
  server.use(
    http.get(`${API}/owners/me`, () => HttpResponse.json(me)),
    // The superuser's header counts what waits on them.
    http.get(`${API}/operator-requests`, () => HttpResponse.json([])),
    http.get(`${API}/data-deletions`, () => HttpResponse.json([])),
    http.get(`${API}/owners`, () => HttpResponse.json([])),
    http.get(`${API}/devices`, () =>
      HttpResponse.json(
        (opts.archived ?? []).map((meshId, i) =>
          device({ uuid: `20000000-0000-4000-8000-00000000010${i}`, mesh_id: meshId, archive_enabled: true }),
        ),
      ),
    ),
    http.get(`${API}/readings/archive/meshes/:meshId`, ({ params }) =>
      opts.manifestStatus
        ? HttpResponse.json({ detail: "Not found." }, { status: opts.manifestStatus })
        : HttpResponse.json(manifest(String(params.meshId))),
    ),
    http.get(`${API}/readings/meshes/:meshId/exports`, () => HttpResponse.json(opts.exports ?? [])),
    http.post(`${API}/readings/meshes/:meshId/exports`, async ({ request }) => {
      sent.push((await request.json()) as ExportRequest);
      return HttpResponse.json(exportRow({ format: "parquet", status: "queued", url: null }), { status: 201 });
    }),
  );
  return sent;
}

test("an operator requests a Parquet zip of everything stored", async () => {
  const sent = serve(operator());
  renderApp("/console/archive");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Export as ZIP" }));

  await expect.poll(() => sent).toEqual([{ format: "parquet", start: "2026-06-01", stop: "2026-06-03" }]);
});

test("a range over the limit blocks the Parquet request", async () => {
  const sent = serve(operator());
  renderApp("/console/archive");
  await screen.findByRole("button", { name: "Export as ZIP" });

  fireEvent.change(screen.getByLabelText("First day"), { target: { value: "2024-01-01" } });

  expect(await screen.findByText(/A download covers at most 366 days/)).toBeTruthy();
  expect((screen.getByRole("button", { name: "Export as ZIP" }) as HTMLButtonElement).disabled).toBe(true);
  expect(sent).toEqual([]);
});

test("only Parquet exports are listed, and a ready one links to its file", async () => {
  serve(operator(), {
    exports: [
      exportRow({ format: "parquet", url: "http://files.test/p.zip" }),
      exportRow({
        id: "30000000-0000-4000-8000-000000000002",
        format: "csv",
        filename: "c.zip",
        url: "http://files.test/c.zip",
      }),
    ],
  });
  renderApp("/console/archive");

  const link = await screen.findByRole("link", { name: "Download" });
  expect(link.getAttribute("href")).toBe("http://files.test/p.zip");
  expect(screen.getAllByRole("link", { name: "Download" })).toHaveLength(1);
});

test("a refusal from the API is shown", async () => {
  serve(operator());
  server.use(
    http.post(`${API}/readings/meshes/:meshId/exports`, () =>
      HttpResponse.json({ detail: "Throttled" }, { status: 429 }),
    ),
  );
  renderApp("/console/archive");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Export as ZIP" }));

  expect(await screen.findByText(/You already have a download being prepared/)).toBeTruthy();
});

test("an instance without an archive says so", async () => {
  serve(operator(), { manifestStatus: 404 });
  renderApp("/console/archive");

  expect(await screen.findByText(/This instance doesn't run the archive/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Export as ZIP" })).toBeNull();
});

test("an operator is never offered another owner's mesh", async () => {
  serve(operator(), { archived: [OTHER_MESH_ID] });
  renderApp("/console/archive");

  await screen.findByRole("button", { name: "Export as ZIP" });
  expect(screen.getByRole("combobox", { name: "Mesh" }).textContent).toContain("Garden");
  expect(screen.queryByText("Theirs")).toBeNull();
});

test("a superuser with no archive of their own opens another owner's mesh that archives", async () => {
  serve(superuser(), { archived: [OTHER_MESH_ID] });
  renderApp("/console/archive");

  await screen.findByRole("button", { name: "Export as ZIP" });
  expect(screen.getByRole("combobox", { name: "Mesh" }).textContent).toContain("Theirs");
});

test("an operator without a mesh is told there is nothing to archive", async () => {
  serve(operator());
  serveShell([mesh({ owner_id: STRANGER_ID })]);
  renderApp("/console/archive");

  expect(await screen.findByText(/No meshes yet/)).toBeTruthy();
});

test.each([
  ["member", ownerProfile()],
  ["staff", ownerProfile({ is_staff: true })],
])("a %s cannot open the archive and lands on the meshes", async (_role, me) => {
  serve(me);
  const { router } = renderApp("/console/archive");

  await expect.poll(() => router.state.location.pathname).toBe("/console/meshes");
});
