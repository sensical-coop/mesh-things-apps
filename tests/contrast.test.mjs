// WCAG 2.2 AA contrast of the theme tokens: 4.5:1 for text (1.4.3), 3:1 for focus rings and accents (1.4.11).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { THEMES, color, contrast, over } from "./theme-css.mjs";

const LOGO = readFileSync(new URL("../apps/web/public/brand/mesh-things-icon.svg", import.meta.url), "utf8");

const SURFACES = ["background-full", "background-primary-default", "background-secondary-default"];
const TEXT = [
  "text-primary",
  "text-secondary",
  "text-tertiary",
  "text-placeholder",
  "accent-600",
  "button-ghost-foreground",
];
// [foreground, background, minimum]; a background with alpha sits on a plate (background-primary-default).
const PAIRS = [
  ...TEXT.flatMap((fg) => SURFACES.map((bg) => [fg, bg, 4.5])),
  ["status-accent-text", "status-accent-background", 4.5],
  ...["button-ghost-background", "button-ghost-hover", "button-ghost-active"].map((bg) => [
    "button-ghost-foreground",
    bg,
    4.5,
  ]),
  ["--oa-on-primary", "--oa-primary-text", 4.5],
  ["status-yellow-text", "warning-background", 4.5],
  // The one exception to AA: Sensical chose the logo's coral under a white label, as in the logo (3.26:1).
  ["primary-foreground", "primary", 3],
  ["text-white", "--oa-primary", 3],
  // White labels on the danger button, which never gets lighter than red-600.
  ["text-white", "red-600", 4.5],
  ...["border-focus-ring", "accent-500"].flatMap((fg) => SURFACES.map((bg) => [fg, bg, 3])),
];

for (const [name, resolve] of Object.entries(THEMES)) {
  // The console's rail carries navigation labels and section titles; the public pages have none in light.
  const rail =
    name !== "light" ? ["text-primary", "text-secondary", "text-tertiary"].map((fg) => [fg, "rail", 4.5]) : [];
  test(`${name} theme tokens meet WCAG AA contrast`, () => {
    const token = (key) => color(resolve(key.startsWith("--") ? key : `--color-${key}`));
    const plate = token("background-primary-default");
    const failures = [...PAIRS, ...rail].flatMap(([fg, bg, min]) => {
      const background = over(token(bg), plate);
      const ratio = contrast(over(token(fg), background), background);
      return ratio < min ? [`${fg} on ${bg}: ${ratio.toFixed(2)}:1 < ${min}:1`] : [];
    });
    assert.deepEqual(failures, []);
  });

  test(`${name} theme paints primary in the logo's coral`, () => {
    const [, coral] = /<rect [^>]*fill="(#[\da-f]{6})"/i.exec(LOGO);
    assert.equal(resolve("--color-primary"), coral.toLowerCase());
    assert.equal(resolve("--oa-primary"), coral.toLowerCase());
  });
}
