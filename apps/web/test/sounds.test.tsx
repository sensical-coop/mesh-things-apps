import type { Alarm, DevicePostprocessing, Export, PostprocessingBackfill } from "@mtt/contracts";
import { getSoundLevel, playSound } from "@mtt/ui/sound";
import type { SoundLevel } from "@mtt/ui/sound";
import { MutationObserver, QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { IntlProvider } from "react-intl";
import { beforeEach, expect, test } from "vitest";
import { exportRepository } from "@/features/export/repository";
import { meshRepository } from "@/features/mesh/repository";
import { BackfillDialog } from "@/features/postprocessing/ui/backfill-dialog";
import { useCopy } from "@/hooks/use-copy";
import { loadMessages } from "@/lib/messages";
import { createQueryClient } from "@/lib/query-client";
import { exportRow, mesh, OTHER_MESH_ID, serveConsole } from "./fixtures-data.ts";
import { ownerProfile, uuidOf } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, record, server } from "./server.ts";

/** A note only that recipe has, in Hz: how a test tells which sound the fake speakers got. */
const NOTES = { bell: 661.2, warning: 747.4, success: 1057.5, error: 356.4, copy: 2525, delete: 240 };

// jsdom has no Web Audio. The app keeps one context for the page's life, so its state lives out here.
let played: Array<string> = [];
let clock = 0;
let state: AudioContextState = "running";

const param = () => ({
  value: 0,
  setValueAtTime() {},
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
});
const node = (extra: object = {}) => ({
  gain: param(),
  frequency: param(),
  Q: param(),
  connect: (next: unknown) => next,
  start() {},
  stop() {},
  ...extra,
});
class FakeAudioContext {
  sampleRate = 8000;
  destination = node();
  createGain = () => node();
  createBiquadFilter = () => node();
  createBufferSource = () => node();
  createConvolver = () => node();
  createBuffer = (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
  resume = () => Promise.resolve();
  get currentTime() {
    return clock;
  }
  get state() {
    return state;
  }
  createOscillator = () =>
    node({
      frequency: {
        ...param(),
        setValueAtTime(hz: number) {
          const name = Object.entries(NOTES).find(([, note]) => Math.abs(hz - note) < note * 0.005)?.[0];
          // A warning strikes the same note twice.
          if (name && played.at(-1) !== `${name}@${clock}`) {
            played.push(`${name}@${clock}`);
          }
        },
      },
    });
}
globalThis.AudioContext = FakeAudioContext as never;

const heard = () => played.map((entry) => entry.split("@")[0]);
const setLevel = (level: SoundLevel) => localStorage.setItem("boardui:sound", level);

beforeEach(() => {
  played = [];
  clock += 10;
  state = "running";
  setLevel("high");
});

const ME = ownerProfile();
const GARDEN = mesh({ owner_id: ME.id });
const ATTIC = mesh({ id: OTHER_MESH_ID, owner_id: ME.id, label: "Attic" });
const alarm = (overrides: Partial<Alarm> = {}): Alarm => ({
  time: "2026-05-30T10:00:00Z",
  node_id: 101,
  device_uuid: null,
  channel: "environment.temperature",
  detector: "range",
  severity: "warning",
  rule_id: uuidOf(7, 1),
  value: 61.5,
  message: "Out of range",
  source: "stream",
  repeat: false,
  ...overrides,
});
const ABSENCE = alarm({ detector: "absence", channel: null });

/** Serves the alarms of every mesh from one list the test changes, and the meshes they were asked for. */
function serveAlarms(rows: Record<string, Array<Alarm>>) {
  const asked: Array<string> = [];
  serveConsole({ me: ME, meshes: [GARDEN, ATTIC, mesh({ id: uuidOf(9, 9), owner_id: uuidOf(9, 8) })] });
  server.use(
    http.get(`${API}/owners/me/operator-request`, () => HttpResponse.json({ detail: "Not found." }, { status: 404 })),
    http.get(`${API}/readings/meshes/:id/alarms`, ({ params }) => {
      const id = String(params.id);
      asked.push(id);
      return HttpResponse.json({
        mesh_id: id,
        node_id: null,
        start: "",
        stop: "",
        alarms: rows[id],
        next_before: null,
      });
    }),
  );
  return asked;
}

const link = (name: string | RegExp) => screen.findByRole("link", { name });

test("with sound off, as it comes, nothing plays and no mesh is asked for its alarms", async () => {
  localStorage.clear();
  const asked = serveAlarms({ [GARDEN.id]: [], [ATTIC.id]: [] });
  renderApp("/console/profile");

  await screen.findAllByRole("button", { name: "Sounds: off. Change volume" });
  playSound("bell");
  expect(heard()).toEqual([]);
  expect(asked).toEqual([]);
});

test("the button steps through the volumes, rings at each one and keeps the choice", async () => {
  localStorage.clear();
  serveAlarms({ [GARDEN.id]: [], [ATTIC.id]: [] });
  renderApp("/console/profile");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Sounds: off. Change volume" }));
  expect([getSoundLevel(), heard()]).toEqual(["low", ["bell"]]);
  clock += 1;
  await user.click(await screen.findByRole("button", { name: "Sounds: low. Change volume" }));
  expect([getSoundLevel(), heard()]).toEqual(["high", ["bell", "bell"]]);
  await user.click(await screen.findByRole("button", { name: "Sounds: high. Change volume" }));
  expect([getSoundLevel(), heard()]).toEqual(["off", ["bell", "bell"]]);
});

test("new alarms ring one bell and are counted in the rail until the page is opened", async () => {
  const rows = { [GARDEN.id]: [alarm()], [ATTIC.id]: [alarm()] };
  const asked = serveAlarms(rows);
  const { client, router } = renderApp("/console/profile");

  // Someone else's public mesh is not asked for. What was there on opening is old.
  await waitFor(() => expect([...asked].sort()).toEqual([GARDEN.id, ATTIC.id].sort()));
  await act(() => client.refetchQueries());
  expect(heard()).toEqual([]);

  // One raised late carries a time before the alarms already seen, and two rules of a channel can go off at once.
  rows[GARDEN.id] = [alarm(), alarm({ rule_id: uuidOf(7, 2) }), alarm({ time: "2026-05-30T09:00:00Z", node_id: 102 })];
  rows[ATTIC.id] = [alarm({ time: "2026-05-30T11:00:00Z" }), alarm(), ABSENCE];
  await act(() => client.refetchQueries());
  await link(/^Alarms\s*4 new$/);
  expect(heard().filter((name) => name === "bell")).toEqual(["bell"]);

  clock += 60;
  await act(() => client.refetchQueries());
  expect(heard().filter((name) => name === "bell")).toEqual(["bell"]);

  server.use(
    http.get(`${API}/meshes/:id/devices`, () => HttpResponse.json([])),
    http.get(`${API}/meshes/:id/alarm-rules`, () => HttpResponse.json([])),
    http.get(`${API}/measurements`, () => HttpResponse.json([])),
    http.get(`${API}/readings/meshes/:id/alarms/daily`, () =>
      HttpResponse.json({
        mesh_id: GARDEN.id,
        generated_at: "2026-06-01T12:00:00Z",
        listed_since: "2026-05-03",
        days: [],
      }),
    ),
  );
  await act(() => router.navigate({ to: "/console/alarms" }));
  await link("Alarms");
});

test("a device that stops reporting warns instead of ringing", async () => {
  const rows = { [GARDEN.id]: [alarm()], [ATTIC.id]: [] };
  const asked = serveAlarms(rows);
  const { client } = renderApp("/console/profile");
  await waitFor(() => expect(asked).toHaveLength(2));
  await act(() => client.refetchQueries());

  rows[GARDEN.id] = [ABSENCE, alarm()];
  await act(() => client.refetchQueries());
  await link(/^Alarms\s*1 new$/);
  expect(heard()).toEqual(["warning"]);
});

test.each([
  ["ready", "success"],
  ["failed", "error"],
] as const)("an export that ends %s plays %s, and one already ended doesn't", async (status, sound) => {
  serveAlarms({ [GARDEN.id]: [], [ATTIC.id]: [] });
  const old = exportRow({ id: uuidOf(5, 1), status: "failed" });
  let rows: Array<Export> = [exportRow({ id: uuidOf(5, 2), status: "running" }), old];
  server.use(http.get(`${API}/readings/exports`, () => HttpResponse.json(rows)));
  const { client } = renderApp("/console/profile");
  await waitFor(() => expect(client.getQueryData(exportRepository.list().queryKey)).toHaveLength(2));
  expect(heard()).toEqual([]);

  rows = [exportRow({ id: uuidOf(5, 2), status }), old];
  await act(() => client.refetchQueries());
  await link(/^CSV downloads\s*1 new$/);
  expect(heard()).toEqual([sound]);
});

test("a recomputation that ends plays while its dialog is open", async () => {
  let status: PostprocessingBackfill["status"] = "running";
  const backfill = (): PostprocessingBackfill => ({
    id: uuidOf(6, 1),
    postprocessing_id: uuidOf(4, 1),
    start: "2026-05-01T00:00:00Z",
    status,
    points_published: 0,
    error: null,
    created_at: "2026-06-01T00:00:00Z",
    started_at: null,
    finished_at: null,
  });
  server.use(http.get(`${API}/devices/:uuid/postprocessings/:id/backfills`, () => HttpResponse.json([backfill()])));
  const client = createQueryClient();
  render(
    <IntlProvider locale="en" messages={await loadMessages("en")}>
      <QueryClientProvider client={client}>
        <BackfillDialog
          deviceUuid={uuidOf(2, 1)}
          postprocessing={{ id: uuidOf(4, 1), blueprint_name: "Dew point" } as DevicePostprocessing}
          canEdit={false}
          onClose={() => {}}
        />
      </QueryClientProvider>
    </IntlProvider>,
  );
  await screen.findByText("Running");
  expect(heard()).toEqual([]);

  status = "done";
  await act(() => client.refetchQueries());
  await screen.findByText("Done");
  expect(heard()).toEqual(["success"]);
});

test("a confirmed delete and a refused one sound different, and other writes are silent", async () => {
  const client = createQueryClient();
  let status = 204;
  record("delete", `/meshes/${GARDEN.id}`, () => new HttpResponse(null, { status }));
  record("put", `/meshes/${GARDEN.id}`, () => HttpResponse.json(GARDEN));

  await new MutationObserver(client, meshRepository.update()).mutate({ meshId: GARDEN.id, data: { label: "Shed" } });
  expect(heard()).toEqual([]);
  await new MutationObserver(client, meshRepository.destroy()).mutate({ meshId: GARDEN.id });
  expect(heard()).toEqual(["delete"]);
  status = 409;
  await expect(new MutationObserver(client, meshRepository.destroy()).mutate({ meshId: GARDEN.id })).rejects.toThrow();
  expect(heard()).toEqual(["delete", "error"]);
});

test("a sound the browser would hold is dropped, not queued", () => {
  Object.defineProperty(navigator, "userActivation", { value: { isActive: false }, configurable: true });
  state = "suspended";
  playSound("bell");
  expect(heard()).toEqual([]);

  Object.defineProperty(navigator, "userActivation", { value: { isActive: true }, configurable: true });
  playSound("bell");
  expect(heard()).toEqual(["bell"]);
});

test("copying plays only once the text is on the clipboard", async () => {
  userEvent.setup();
  const { result } = renderHook(() => useCopy());

  act(() => result.current.copy("!a1b2c3d4"));
  expect(heard()).toEqual([]);
  await waitFor(() => expect(result.current.copied).toBe(true));
  expect(heard()).toEqual(["copy"]);
  expect(await navigator.clipboard.readText()).toBe("!a1b2c3d4");
});
