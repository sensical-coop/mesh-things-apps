#!/usr/bin/env node
// `pnpm shadcn <command>`: the shadcn CLI, run in packages/ui, where each registry's code lives in src/vendor/<registry>.
// shadcn has one install path for every registry: its own primitives land in vendor/shadcn (`aliases.ui`), while
// another registry either pins a target (`components/reui/…`, written under src/components) or ships flat files that
// land next to the primitives. After `add`, this moves each namespaced registry's files into vendor/<registry>.
import { spawnSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, relative } from "node:path";

const ui = new URL("../packages/ui/", import.meta.url).pathname;
const src = join(ui, "src");
const components = join(src, "components");
const vendor = join(src, "vendor");
const args = process.argv.slice(2);

const shadcn = (cliArgs, stdio = "inherit") => {
  const run = spawnSync("pnpm", ["dlx", "shadcn@latest", ...cliArgs], { cwd: ui, stdio });
  if (run.status !== 0) {
    process.exit(run.status ?? 1);
  }
};
// shadcn exits before a piped stdout drains, cutting long JSON: `view` writes to a file instead.
const view = (address) => {
  const out = join(tmpdir(), `shadcn-view-${process.pid}.json`);
  const fd = openSync(out, "w");
  shadcn(["view", address], ["ignore", fd, "inherit"]);
  closeSync(fd);
  const [item] = JSON.parse(readFileSync(out, "utf8"));
  rmSync(out);
  return item;
};

const namespaced = (address) => /^@[\w.-]+\/./.test(address) && !address.startsWith("@shadcn/");
const previewOnly = args.some((arg) => ["--dry-run", "--diff", "--view"].includes(arg.split("=")[0]));
const items = args[0] === "add" && !previewOnly ? args.slice(1).filter(namespaced) : [];

// Where shadcn writes each file of the namespaced items (their own registry dependencies too; bare names are
// shadcn primitives and stay in vendor/shadcn), and where it belongs.
const moves = new Map();
const seen = new Set();
const collect = (address) => {
  if (seen.has(address)) {
    return;
  }
  seen.add(address);
  const registry = address.slice(1, address.indexOf("/"));
  const item = view(address);
  for (const file of item.files ?? []) {
    let from;
    let rest;
    if (file.target?.startsWith("components/")) {
      from = join(src, file.target);
      rest = file.target.slice("components/".length).replace(new RegExp(`^${registry}/`), "");
    } else if (!file.target && (file.type === "registry:ui" || file.type === "registry:component")) {
      from = join(file.type === "registry:ui" ? join(vendor, "shadcn") : vendor, basename(file.path));
      rest = basename(file.path);
    } else {
      continue; // Hooks, libs, pages and rooted targets keep the place their alias gives them.
    }
    moves.set(from, join(vendor, registry, rest));
  }
  for (const dependency of item.registryDependencies ?? []) {
    if (namespaced(dependency)) {
      collect(dependency);
    }
  }
};
for (const item of items) {
  collect(item);
}

// A path taken before the install is shadcn's or the house's: never move it away.
const taken = new Set([...moves.keys()].filter((from) => existsSync(from)));
shadcn(args, "inherit");

// shadcn spells an import as the alias plus the path under it, `#vendor/<x>` for both src/components/<x> and
// src/vendor/<x>; a registry file importing a targeted sibling gets `#/<target>` instead.
const specifiers = (file) => {
  const path = file.slice(0, -extname(file).length);
  return [`#vendor/${relative(file.startsWith(vendor) ? vendor : components, path)}`, `#/${relative(src, path)}`];
};
const overwrite = args.includes("-o") || args.includes("--overwrite");
const renamed = [];
for (const [from, to] of moves) {
  if (taken.has(from)) {
    if (from !== to) {
      console.warn(`shadcn: left ${relative(ui, from)} in place; it existed before this install.`);
    }
    continue;
  }
  if (from === to || !existsSync(from)) {
    continue;
  }
  // shadcn asks before replacing a file, but it never saw the copy in vendor: the same rule applies here.
  if (existsSync(to) && !overwrite) {
    rmSync(from);
    console.warn(`shadcn: kept ${relative(ui, to)}; pass --overwrite to replace it.`);
  } else {
    mkdirSync(dirname(to), { recursive: true });
    renameSync(from, to);
    console.log(`shadcn: ${relative(ui, from)} → ${relative(ui, to)}`);
  }
  const [after] = specifiers(to);
  for (const before of specifiers(from)) {
    renamed.push([before, after]);
  }
  for (let dir = dirname(from); dir.startsWith(components) && dir !== components; dir = dirname(dir)) {
    if (readdirSync(dir).length > 0) {
      break;
    }
    rmdirSync(dir);
  }
}

const changed = renamed.filter(([before, after]) => before !== after);
if (changed.length > 0) {
  for (const file of readdirSync(vendor, { recursive: true, encoding: "utf8" })) {
    if (!/\.(ts|tsx)$/.test(file)) {
      continue;
    }
    const path = join(vendor, file);
    const code = readFileSync(path, "utf8");
    const next = changed.reduce(
      (text, [before, after]) => text.replaceAll(`"${before}"`, `"${after}"`).replaceAll(`'${before}'`, `'${after}'`),
      code,
    );
    if (next !== code) {
      writeFileSync(path, next);
    }
  }
}
