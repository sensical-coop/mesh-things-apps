import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { device, mesh, serveConsole } from "./fixtures-data.ts";
import { source } from "./fixtures-sources.ts";
import { operatorProfile } from "./fixtures.ts";
import { renderApp } from "./render.tsx";
import { API, server } from "./server.ts";

const TERMS = {
  version: "source-2027-01",
  locale: "en",
  title: "Source terms",
  description: "",
  statements: [{ id: "controller", text: "I am the controller." }],
  footnote: "",
};

test("renewing a second source starts with every statement unticked", async () => {
  const stale = { terms_accepted_version: "source-2026-09" };
  const sources = [
    source({ label: "First", ...stale }),
    source({ id: "10000000-0000-4000-8000-000000000002", label: "Second", ...stale }),
  ];
  serveConsole({ me: operatorProfile(), meshes: [mesh()] });
  server.use(
    http.get(`${API}/sources`, () => HttpResponse.json(sources)),
    http.get(`${API}/sources/terms`, () => HttpResponse.json(TERMS)),
    http.post(`${API}/sources/:id/terms-acceptance`, ({ params }) =>
      HttpResponse.json(sources.find((s) => s.id === params.id)),
    ),
    http.get(`${API}/devices`, () => HttpResponse.json([device()])),
  );
  renderApp("/console/sources");
  const user = userEvent.setup();

  await user.click((await screen.findAllByRole("button", { name: "Renew" }))[0]!);
  await user.click(await screen.findByRole("checkbox", { name: /I am the controller/ }));
  await user.click(screen.getByRole("button", { name: "Renew First" }));
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();

  await user.click((await screen.findAllByRole("button", { name: "Renew" }))[1]!);
  const box = await screen.findByRole("checkbox", { name: /I am the controller/ });
  expect(box.getAttribute("aria-checked")).toBe("false");
});
