import type { ArchiveManifest, Export, ExportRequest, Mesh, OwnerRead } from "@mtt/contracts";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { MESH_ID, OTHER_MESH_ID, STRANGER_ID, exportRow, mesh, serveConsole } from "./fixtures-data.ts";
import { operatorProfile, superuserProfile } from "./fixtures.ts";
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

/** The archive page's routes for `me`; returns the bodies POSTed to the mesh's exports. */
function serve(
  me: OwnerRead,
  opts: { archived?: Array<string>; exports?: Array<Export>; manifestStatus?: number; meshes?: Array<Mesh> } = {},
) {
  const sent: Array<ExportRequest> = [];
  const archived = (id: string) => ({ device_count: 3, archived_device_count: opts.archived?.includes(id) ? 2 : 0 });
  serveConsole({
    me,
    meshes: opts.meshes ?? [
      mesh(archived(MESH_ID)),
      mesh({ id: OTHER_MESH_ID, label: "Theirs", owner_id: STRANGER_ID, ...archived(OTHER_MESH_ID) }),
    ],
  });
  server.use(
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

async function meshOptions() {
  await userEvent.setup().click(screen.getByRole("combobox", { name: "Mesh" }));
  return (await screen.findAllByRole("option")).map((option) => option.textContent);
}

test("an operator requests a Parquet zip of everything stored", async () => {
  const sent = serve(operatorProfile());
  renderApp("/console/archive");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Export as ZIP" }));

  expect(screen.queryByRole("button", { name: "Last 7 days" })).toBeNull();
  await expect.poll(() => sent).toEqual([{ format: "parquet", start: "2026-06-01", stop: "2026-06-03" }]);
});

test("only Parquet exports are listed, and a ready one links to its file", async () => {
  serve(operatorProfile(), {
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

test("an instance without an archive says so", async () => {
  serve(operatorProfile(), { manifestStatus: 404 });
  renderApp("/console/archive");

  expect(await screen.findByText(/This instance doesn't run the archive/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Export as ZIP" })).toBeNull();
});

test("an operator is never offered another owner's mesh", async () => {
  serve(operatorProfile(), { archived: [OTHER_MESH_ID] });
  renderApp("/console/archive");

  await screen.findByRole("button", { name: "Export as ZIP" });
  expect(await meshOptions()).toEqual(["Garden"]);
});

test("a superuser with no archive of their own opens another owner's mesh that archives", async () => {
  serve(superuserProfile(), { archived: [OTHER_MESH_ID] });
  renderApp("/console/archive");

  await screen.findByRole("button", { name: "Export as ZIP" });
  expect(screen.getByRole("combobox", { name: "Mesh" }).textContent).toContain("Theirs");
  expect(await meshOptions()).toEqual(["Garden", "Theirs"]);
});

test("an operator without a mesh is told there is nothing to archive", async () => {
  serve(operatorProfile(), { meshes: [mesh({ owner_id: STRANGER_ID })] });
  renderApp("/console/archive");

  expect(await screen.findByText(/No meshes yet/)).toBeTruthy();
});
