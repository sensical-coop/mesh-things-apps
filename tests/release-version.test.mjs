import { afterAll, beforeAll, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dirname, "../scripts/release-version.sh");
let repo;
let sha;

function git(...args) {
  return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();
}

function check(version, commit = "another") {
  writeFileSync(join(repo, "package.json"), JSON.stringify({ version }));
  const env = { ...process.env, GITHUB_SHA: commit };
  return spawnSync(script, { cwd: repo, encoding: "utf8", env });
}

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), "release-version-"));
  git("init", "--quiet");
  git("remote", "add", "origin", repo);
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "--quiet", "--allow-empty", "-m", "t");
  sha = git("rev-parse", "HEAD");
});

afterAll(() => rmSync(repo, { force: true, recursive: true }));

test("the first release needs no earlier tag", () => {
  expect(check("1.0.0").stdout.trim()).toBe("1.0.0");
});

test("a release has to be higher than the last one", () => {
  // 1.10.0 is higher than 1.9.0, and other tags do not count.
  for (const tag of ["v1.9.0", "v1.10.0", "v3", "v9.0.0-rc.1"]) {
    git("tag", tag);
  }
  for (const version of ["1.10.1", "1.11.0", "2.0.0"]) {
    expect(check(version).status).toBe(0);
  }
  for (const version of ["1.9.1", "1.10.0", "0.0.0"]) {
    expect(check(version).status).toBe(1);
  }
});

test("a deploy of the last release can be repeated, but not an older one", () => {
  expect(check("1.10.0", sha).status).toBe(0);
  expect(check("1.9.0", sha).status).toBe(1);
});

test("the version has to be three plain numbers", () => {
  for (const version of ["2.0", "v2.0.0", "2.0.0-rc.1", "02.0.0"]) {
    expect(check(version).status).toBe(1);
  }
});
