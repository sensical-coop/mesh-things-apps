// Repo conventions no linter sees: which files exist, and what they hold side by side.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import test from "node:test";

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
  encoding: "utf8",
})
  .split("\n")
  .filter((file) => file && existsSync(file));
const find = (pattern) => files.filter((file) => pattern.test(file));
const read = (file) => readFileSync(file, "utf8");

test("tests live in test/ or tests/, never under src/", () => {
  assert.deepEqual(find(/^(apps|packages)\/[^/]+\/src\/.*\.test\.tsx?$/), []);
});

test("no barrel index files (TanStack routes and the documented @/router entry aside)", () => {
  const barrels = find(/^(apps|packages)\/[^/]+\/src\/(.*\/)?index\.tsx?$/).filter(
    (file) => !file.includes("/routes/") && file !== "apps/web/src/router/index.ts",
  );
  assert.deepEqual(barrels, []);
});

test("primitives live in packages/ui, not in the web app", () => {
  assert.deepEqual(find(/^apps\/web\/src\/components\/(ui|base|reui|evilcharts)\//), []);
});

test("a .tsx exports one component (layout.tsx holds Layout and Shell)", () => {
  const crowded = find(/^(apps\/(web|docs)|packages\/features)\/src\/.*\.tsx$/)
    .filter((file) => file !== "apps/web/src/layout.tsx")
    .filter((file) => (read(file).match(/^export (async )?(function|const) [A-Z][a-z]\w*/gm) ?? []).length > 1);
  assert.deepEqual(crowded, []);
});

test("each web route folder pairs route.ts with page.tsx", () => {
  const folders = new Set(find(/^apps\/web\/src\/pages\/.*\/(route\.ts|page\.tsx)$/).map(dirname));
  const unpaired = [...folders].filter(
    (folder) => !existsSync(`${folder}/route.ts`) || !existsSync(`${folder}/page.tsx`),
  );
  assert.deepEqual(unpaired, []);
});

// Pages that predate this check. Remove a path once a test renders it; never add one.
const untestedConsolePages = ["/console/devices", "/console/alarms", "/console/operator-requests/$requestId"];

test("every console page is rendered by a web test", () => {
  const paths = [
    ...read("apps/web/src/router/router.ts")
      .split("consoleChild")[0]
      .matchAll(/:\s*"(\/console\/[^"]+)"/g),
  ].map((match) => match[1]);
  const rendered = find(/^apps\/web\/test\/.*\.test\.tsx$/).flatMap((file) =>
    [...read(file).matchAll(/renderApp\(\s*[`"]([^`"?]+)/g)].map((match) => match[1]),
  );
  const untested = paths.filter((path) => {
    const pattern = new RegExp(`^${path.replaceAll(/\$\w+/g, "[^/]+")}$`);
    return !rendered.some((url) => pattern.test(url));
  });
  assert.deepEqual(untested, untestedConsolePages);
});

for (const app of ["web", "docs"]) {
  test(`${app}: es.json translates exactly the en.json ids, each once`, () => {
    // JSON.parse keeps the last of two equal keys, so the ids are read off the flat catalog's lines.
    const ids = (lang) =>
      [...read(`apps/${app}/src/locales/${lang}.json`).matchAll(/^\s*"([^"]+)":/gm)].map((match) => match[1]);
    const en = ids("en");
    const es = ids("es");
    const twice = (list) => list.filter((id, index) => list.indexOf(id) !== index);
    assert.deepEqual(
      {
        missing: en.filter((id) => !es.includes(id)),
        extra: es.filter((id) => !en.includes(id)),
        twice: [...twice(en), ...twice(es)],
      },
      { missing: [], extra: [], twice: [] },
    );
  });
}

test("every docs page exists in both languages, listed in the same order", () => {
  const tree = (lang) => {
    const prefix = `apps/docs/content/docs/${lang}/`;
    const pages = find(new RegExp(`^${prefix}.*\\.mdx$`)).map((file) => file.slice(prefix.length));
    // Separators (`---Console---`) are translated; the page slugs are not.
    const order = JSON.parse(read(`${prefix}meta.json`)).pages.filter((page) => !page.startsWith("---"));
    return { pages: pages.sort(), order };
  };
  assert.deepEqual(tree("es"), tree("en"));
});
