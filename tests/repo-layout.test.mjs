// File-layout conventions from AGENTS.md that no linter sees: they are about which files exist, not their code.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
  encoding: "utf8",
}).split("\n");
const find = (pattern) => files.filter((file) => pattern.test(file));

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
