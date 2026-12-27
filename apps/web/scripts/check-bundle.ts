// Fails when a cold visit downloads more than the budget, all sizes Brotli as served. Run after `vite build`.
// Cold entry: the entry chunk and everything it imports statically, plus their CSS. Route: what a page's
// lazy chunk adds on top of that. Budgets sit a little above today's sizes; raise one only on purpose.
import { readFileSync } from "node:fs";
import { brotliCompressSync } from "node:zlib";

const BUDGET_KB = { coldJs: 195, coldCss: 65, route: 465 };

type Chunk = { file: string; isEntry?: boolean; imports?: Array<string>; css?: Array<string> };

const dir = new URL("../.output/public/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL(".vite/manifest.json", dir), "utf8")) as Record<string, Chunk>;
function chunk(key: string): Chunk {
  const found = manifest[key];
  if (!found) {
    throw new Error(`${key} is not in the Vite manifest.`);
  }
  return found;
}
const kb = (file: string) => brotliCompressSync(readFileSync(new URL(file, dir))).length / 1024;

function closure(key: string, skip: ReadonlySet<string> = new Set(), into = new Set<string>()): Set<string> {
  if (skip.has(key) || into.has(key)) {
    return into;
  }
  into.add(key);
  for (const next of chunk(key).imports ?? []) {
    closure(next, skip, into);
  }
  return into;
}

const entry = Object.keys(manifest).find((key) => chunk(key).isEntry);
if (!entry) {
  throw new Error("No entry in the Vite manifest; was the build run with build.manifest?");
}
const cold = closure(entry);
const sum = (files: Iterable<string>) => [...files].reduce((total, file) => total + kb(file), 0);
const rows: Array<[string, number, number]> = [
  ["cold entry JS", sum([...cold].map((key) => chunk(key).file)), BUDGET_KB.coldJs],
  ["cold entry CSS", sum(new Set([...cold].flatMap((key) => chunk(key).css ?? []))), BUDGET_KB.coldCss],
];
for (const key of Object.keys(manifest).filter((key) => /src\/pages\/.+\/page\.tsx$/.test(key))) {
  const route = [...closure(key, cold)].map((part) => chunk(part).file);
  rows.push([key.replaceAll(/^src\/pages\/|\/page\.tsx$/g, ""), sum(route), BUDGET_KB.route]);
}

let over = false;
for (const [name, size, budget] of rows) {
  over ||= size > budget;
  console.log(`${size > budget ? "OVER" : "ok  "} ${size.toFixed(1).padStart(7)} / ${budget} kB  ${name}`);
}
if (over) {
  process.exit(1);
}
