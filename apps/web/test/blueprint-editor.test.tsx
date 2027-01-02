import type { Algorithm, BlueprintVersion, OwnerRead, PostprocessingBlueprint } from "@mtt/contracts";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { OTHER_OWNER_ID, serveConsole } from "./fixtures-data.ts";
import { ownerProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, problem, record, server } from "./server.ts";

const ME = ownerProfile();
const BLUEPRINT_ID = "70000000-0000-4000-8000-000000000001";
const STAMP = "2026-01-01T00:00:00Z";

/** A pointwise algorithm with one required setting, and one that cannot run in a blueprint. */
const ALGORITHMS: Array<Algorithm> = [
  {
    name: "scale",
    inputs: ["value"],
    outputs: ["result"],
    params: [{ name: "factor", calibration: false, required: true, default: null, unit: null, doc: "" }],
    mode: "pointwise",
    doc: null,
    output_units: {},
  },
  {
    name: "rolling_mean",
    inputs: ["value"],
    outputs: ["mean"],
    params: [],
    mode: "windowed",
    doc: null,
    output_units: {},
  },
];

const VERSION: BlueprintVersion = {
  blueprint_id: BLUEPRINT_ID,
  number: 1,
  inputs: [{ slot: "value", default_channel: "environment.temperature" }],
  steps: [
    {
      key: "scale",
      order: 0,
      function_name: "scale",
      inputs: { value: "slot:value" },
      params: { factor: 2 },
      outputs: { result: "scaled" },
    },
  ],
  notes: null,
  device_count: 0,
  created_at: STAMP,
};

function blueprint(
  overrides: Partial<PostprocessingBlueprint> = {},
  version: BlueprintVersion = VERSION,
): PostprocessingBlueprint {
  return {
    id: BLUEPRINT_ID,
    name: "Doubler",
    description: null,
    is_public: false,
    owner_id: ME.id,
    latest_version: version,
    created_at: STAMP,
    updated_at: STAMP,
    ...overrides,
  };
}

type Setup = { me?: OwnerRead; algorithms?: () => Response; stored?: Array<PostprocessingBlueprint> };

/** The routes the blueprint pages call; `algorithms` can fail the catalog. */
function serve({ me = ME, algorithms, stored = [] }: Setup = {}) {
  serveConsole({ me, selfHosted: true });
  server.use(
    http.get(`${API}/algorithms`, algorithms ?? (() => HttpResponse.json(ALGORITHMS))),
    http.get(`${API}/postprocessing-blueprints`, () => HttpResponse.json(stored)),
    ...stored.flatMap((row) => [
      http.get(`${API}/postprocessing-blueprints/${row.id}`, () => HttpResponse.json(row)),
      http.get(`${API}/postprocessing-blueprints/${row.id}/versions`, () => HttpResponse.json([row.latest_version])),
    ]),
  );
}

async function openNewBlueprint() {
  const user = userEvent.setup();
  renderApp("/console/blueprints");
  await user.click(await screen.findByRole("button", { name: "New blueprint" }));
  const dialog = await screen.findByRole("dialog");
  return { user, dialog };
}

async function openNewVersion(row: PostprocessingBlueprint) {
  const user = userEvent.setup();
  renderApp(`/console/blueprints/${row.id}`);
  await user.click(await screen.findByRole("button", { name: "New version" }));
  const dialog = await screen.findByRole("dialog");
  return { user, dialog };
}

/** Picks "scale" in the step select, which also declares the input it reads. */
async function addScaleStep(user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) {
  await user.click(await within(dialog).findByRole("combobox", { name: "Add a step" }));
  await user.click(await screen.findByRole("option", { name: "Scale" }));
}

test("an empty draft is refused with the missing step, sending nothing", async () => {
  serve();
  const sent = record("post", "/postprocessing-blueprints", () => HttpResponse.json(blueprint(), { status: 201 }));
  const { user, dialog } = await openNewBlueprint();

  await user.type(within(dialog).getByLabelText("Name"), "Doubler");
  await user.click(within(dialog).getByRole("button", { name: "Create blueprint" }));

  expect(await within(dialog).findByText("Add at least one step.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("only pointwise algorithms can be added as steps", async () => {
  serve();
  const { user, dialog } = await openNewBlueprint();

  await user.click(await within(dialog).findByRole("combobox", { name: "Add a step" }));

  expect(await screen.findByRole("option", { name: "Scale" })).toBeTruthy();
  expect(screen.queryByRole("option", { name: "Rolling mean" })).toBeNull();
});

test("a step missing its required setting is listed as a problem and blocks saving", async () => {
  serve();
  const sent = record("post", "/postprocessing-blueprints", () => HttpResponse.json(blueprint(), { status: 201 }));
  const { user, dialog } = await openNewBlueprint();

  await user.type(within(dialog).getByLabelText("Name"), "Doubler");
  await addScaleStep(user, dialog);
  await user.click(within(dialog).getByRole("button", { name: "Create blueprint" }));

  expect(await within(dialog).findByText("Step “scale” needs “factor”.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a step whose input is no longer declared is listed as unset", async () => {
  serve();
  const sent = record("post", "/postprocessing-blueprints", () => HttpResponse.json(blueprint(), { status: 201 }));
  const { user, dialog } = await openNewBlueprint();

  await user.type(within(dialog).getByLabelText("Name"), "Doubler");
  await addScaleStep(user, dialog);
  await user.type(within(dialog).getByLabelText("factor"), "2");
  await user.click(within(dialog).getByRole("button", { name: "Remove input" }));
  await user.click(within(dialog).getByRole("button", { name: "Create blueprint" }));

  expect(await within(dialog).findByText("Step “scale”: choose a channel or an output for “value”.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("input names must be lowercase identifiers", async () => {
  serve();
  const sent = record("post", "/postprocessing-blueprints", () => HttpResponse.json(blueprint(), { status: 201 }));
  const { user, dialog } = await openNewBlueprint();

  await user.type(within(dialog).getByLabelText("Name"), "Doubler");
  await addScaleStep(user, dialog);
  await user.type(within(dialog).getByLabelText("factor"), "2");
  const slot = within(dialog).getByLabelText("Input name");
  await user.clear(slot);
  await user.type(slot, "Temp 1");
  await user.click(within(dialog).getByRole("button", { name: "Create blueprint" }));

  expect(
    await within(dialog).findByText(
      "Input “Temp 1”: use lowercase letters, digits and underscores, starting with a letter.",
    ),
  ).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a valid draft creates the blueprint with its inputs and steps, then opens it", async () => {
  const created = blueprint({ name: "Scaled" });
  serve({ stored: [created] });
  const sent = record("post", "/postprocessing-blueprints", () => HttpResponse.json(created, { status: 201 }));
  const { user, dialog } = await openNewBlueprint();

  await user.type(within(dialog).getByLabelText("Name"), "  Scaled ");
  await user.type(within(dialog).getByLabelText("Description"), "Doubles it");
  await addScaleStep(user, dialog);
  await user.type(within(dialog).getByLabelText("factor"), "2.5");
  await user.type(within(dialog).getByLabelText("Default channel"), "environment.temperature");
  await user.click(within(dialog).getByRole("button", { name: "Create blueprint" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({
    name: "Scaled",
    description: "Doubles it",
    is_public: false,
    inputs: [{ slot: "value", default_channel: "environment.temperature" }],
    steps: [
      {
        key: "scale",
        order: 0,
        function_name: "scale",
        inputs: { value: "slot:value" },
        params: { factor: 2.5 },
        outputs: { result: "result" },
      },
    ],
  });
  expect(await screen.findByRole("heading", { name: "Scaled" })).toBeTruthy();
});

test("a name the owner already uses is reported on the name field", async () => {
  serve();
  record("post", "/postprocessing-blueprints", () => HttpResponse.json({ detail: "Duplicate." }, { status: 409 }));
  const { user, dialog } = await openNewBlueprint();

  await user.type(within(dialog).getByLabelText("Name"), "Doubler");
  await addScaleStep(user, dialog);
  await user.type(within(dialog).getByLabelText("factor"), "2");
  await user.click(within(dialog).getByRole("button", { name: "Create blueprint" }));

  expect(await within(dialog).findByText("You already have a blueprint with this name.")).toBeTruthy();
});

test("a DRF 400 shows the registry's messages in the dialog", async () => {
  serve();
  record("post", "/postprocessing-blueprints", () =>
    HttpResponse.json({ steps: [{ function_name: ["Unknown function."] }] }, { status: 400 }),
  );
  const { user, dialog } = await openNewBlueprint();

  await user.type(within(dialog).getByLabelText("Name"), "Doubler");
  await addScaleStep(user, dialog);
  await user.type(within(dialog).getByLabelText("factor"), "2");
  await user.click(within(dialog).getByRole("button", { name: "Create blueprint" }));

  expect(await within(dialog).findByText("Unknown function.")).toBeTruthy();
});

test("saving is unavailable while the algorithm catalog has not loaded", async () => {
  serve({ algorithms: () => HttpResponse.json({ detail: "Down." }, { status: 500 }) });
  const { dialog } = await openNewBlueprint();

  expect(await within(dialog).findByText(/We couldn't load the algorithms/)).toBeTruthy();
  expect((within(dialog).getByRole("button", { name: "Create blueprint" }) as HTMLButtonElement).disabled).toBe(true);
});

test("a new version starts from the latest one and sends its notes", async () => {
  const row = blueprint();
  serve({ stored: [row] });
  const sent = record("post", `/postprocessing-blueprints/${row.id}/versions`, () =>
    HttpResponse.json({ ...VERSION, number: 2 }, { status: 201 }),
  );
  const { user, dialog } = await openNewVersion(row);

  const factor = await within(dialog).findByLabelText("factor");
  await user.clear(factor);
  await user.type(factor, "3");
  await user.type(within(dialog).getByLabelText("Changes"), " Tripled ");
  await user.click(within(dialog).getByRole("button", { name: "Save version" }));

  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({
    inputs: [{ slot: "value", default_channel: "environment.temperature" }],
    steps: [
      {
        key: "scale",
        order: 0,
        function_name: "scale",
        inputs: { value: "slot:value" },
        params: { factor: 3 },
        outputs: { result: "scaled" },
      },
    ],
    notes: "Tripled",
  });
});

test("a new version of a blueprint using an algorithm that is gone lists it and sends nothing", async () => {
  const row = blueprint(
    {},
    {
      ...VERSION,
      steps: [
        { key: "legacy", order: 0, function_name: "retired", inputs: {}, params: {}, outputs: { out: "legacy_out" } },
      ],
    },
  );
  serve({ stored: [row] });
  const sent = record("post", `/postprocessing-blueprints/${row.id}/versions`, () =>
    HttpResponse.json(VERSION, { status: 201 }),
  );
  const { user, dialog } = await openNewVersion(row);

  await user.click(await within(dialog).findByRole("button", { name: "Save version" }));

  expect(await within(dialog).findByText("Step “legacy”: “retired” is not an available algorithm.")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("someone else's public blueprint cannot get a new version", async () => {
  const row = blueprint({ owner_id: OTHER_OWNER_ID, is_public: true });
  serve({ stored: [row] });
  renderApp(`/console/blueprints/${row.id}`);

  expect(await screen.findByRole("heading", { name: "Doubler" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "New version" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Actions for Doubler" })).toBeNull();
});

test("deleting a blueprint that devices still run says it is in use", async () => {
  const row = blueprint();
  serve({ stored: [row] });
  record("delete", `/postprocessing-blueprints/${row.id}`, () => problem(409));
  renderApp(`/console/blueprints/${row.id}`);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: /^Actions for / }));
  await user.click(await screen.findByRole("menuitem", { name: "Delete blueprint" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("button", { name: "Delete blueprint" }));

  expect(await within(dialog).findByText(/Devices still run a version of this blueprint/)).toBeTruthy();
});
