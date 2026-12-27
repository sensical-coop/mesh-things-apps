import type { DeviceMeasurement } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh, serveConsole } from "./fixtures-data.ts";
import { ownerProfile, uuidOf } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const ME = ownerProfile();
const STAMP = "2026-06-01T00:00:00Z";

const measurement = (channel: string, detectors: Array<string>): DeviceMeasurement => ({
  id: uuidOf(7, 1),
  telemetry_variant_id: uuidOf(6, 1),
  measurement_type: {
    id: uuidOf(5, 1),
    payload_kind: "environment",
    field_name: "temperature",
    channel,
    origin: "measured",
    display_name: "Temperature",
    description: null,
    native_unit: "°C",
    quantity_kind: "physical_property",
    vocabulary_uri: null,
    created_at: STAMP,
    updated_at: STAMP,
  },
  produced_by: null,
  enabled_detectors: null,
  effective_detectors: detectors,
  valid_min: null,
  valid_max: null,
  first_seen: STAMP,
  last_seen: STAMP,
});

test("the alarms page lists a mesh's devices with each channel's active detectors", async () => {
  const own = mesh({ owner_id: ME.id });
  const roof = device({ mesh_id: own.id, name: "Roof sensor" });
  serveConsole({ me: ME, meshes: [own] });
  server.use(
    http.get(`${API}/meshes/${own.id}/devices`, () => HttpResponse.json([roof])),
    http.get(`${API}/devices/${roof.uuid}/measurements`, () =>
      HttpResponse.json([measurement("environment.temperature", ["completeness"])]),
    ),
  );
  renderApp("/console/alarms");

  expect(await screen.findByRole("button", { name: "Roof sensor" })).toBeTruthy();
  const row = await screen.findByRole("row", { name: /Temperature/ });
  expect(within(row).getByText("Completeness")).toBeTruthy();
  expect(within(row).getByRole("button", { name: "Alarms for Temperature" })).toBeTruthy();
});

test("a device's channels are fetched only when it is opened, on a mesh too big to open them all", async () => {
  const own = mesh({ owner_id: ME.id });
  const devices = Array.from({ length: 6 }, (_, n) =>
    device({ uuid: uuidOf(2, n + 1), node_id: 100 + n, mesh_id: own.id, name: `Node ${n + 1}` }),
  );
  const asked: Array<string> = [];
  serveConsole({ me: ME, meshes: [own] });
  server.use(
    http.get(`${API}/meshes/${own.id}/devices`, () => HttpResponse.json(devices)),
    http.get(`${API}/devices/:uuid/measurements`, ({ params }) => {
      asked.push(String(params.uuid));
      return HttpResponse.json([measurement("environment.temperature", [])]);
    }),
  );
  renderApp("/console/alarms");

  await userEvent.setup().click(await screen.findByRole("button", { name: "Node 2" }));

  await screen.findByRole("row", { name: /Temperature/ });
  expect(asked).toEqual([devices[1]?.uuid]);
});
