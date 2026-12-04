import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function git(args) {
  return execSync(`git ${args}`, { cwd: root, encoding: "utf8" }).trim();
}

function inside(parent, child) {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

let hooksDir;
let gitCommon;
try {
  hooksDir = git("rev-parse --git-path hooks");
  const common = git("rev-parse --git-common-dir");
  gitCommon = isAbsolute(common) ? common : resolve(root, common);
} catch {
  process.exit(0);
}

const destinationDir = isAbsolute(hooksDir) ? hooksDir : resolve(root, hooksDir);

if (!inside(root, destinationDir) && !inside(gitCommon, destinationDir)) {
  console.warn("Skipping pre-commit install: Git hooks path is outside this repository.");
  process.exit(0);
}

mkdirSync(destinationDir, { recursive: true });

for (const hook of ["pre-commit", "commit-msg"]) {
  const destination = resolve(destinationDir, hook);
  const next = readFileSync(resolve(root, "scripts", hook));

  if (existsSync(destination)) {
    const current = readFileSync(destination);
    const text = current.toString("utf8");
    const ours =
      current.equals(next) || text.includes(`mesh-things-apps ${hook}`) || text.includes("xargs -0 pnpm exec stylelint");
    if (!ours) {
      console.warn(`Skipping ${hook} install: an existing ${hook} hook was left in place.`);
      continue;
    }
    if (current.equals(next)) continue;
  }

  copyFileSync(resolve(root, "scripts", hook), destination);
  chmodSync(destination, 0o755);
}
