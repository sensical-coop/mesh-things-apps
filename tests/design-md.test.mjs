// DESIGN.md lints clean, and every color it names is the one the CSS renders.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lint } from "@google/design.md/linter";
import { THEMES, color, over, toHex } from "./theme-css.mjs";

const report = lint(readFileSync(new URL("../DESIGN.md", import.meta.url), "utf8"));

// DESIGN.md color group → theme → the custom property it documents. `light` is the top-level group.
const TOKENS = {
  light: {
    primary: "--oa-primary",
    "primary-fill": "--oa-primary-fill",
    "on-primary": "--oa-on-primary",
    "primary-deep": "--oa-primary-deep",
    "primary-text": "--oa-primary-text",
    "primary-tint": "--color-button-ghost-background",
    "primary-container": "--color-status-accent-background",
    "on-primary-container": "--color-status-accent-text",
    ink: "--ink",
    "on-surface-variant": "--color-text-secondary",
    "on-surface-tertiary": "--color-text-tertiary",
    surface: "--color-background-primary-default",
    stage: "--oa-stage",
    secondary: "--oa-secondary",
    outline: "--color-separator-border",
    hover: "--color-background-primary-hover",
    error: "--color-red-600",
    "warning-container": "--color-warning-background",
    "warning-outline": "--color-warning-border",
    "on-warning-container": "--color-status-yellow-text",
  },
  dark: {
    primary: "--oa-primary",
    "primary-text": "--oa-primary-text",
    ink: "--ink",
    "on-surface-variant": "--color-text-secondary",
    surface: "--color-background-primary-default",
    stage: "--oa-stage",
    secondary: "--oa-secondary",
  },
  console: {
    stage: "--oa-stage",
    rail: "--color-rail",
    secondary: "--oa-secondary",
    "on-surface-variant": "--color-text-secondary",
  },
  "console-dark": {
    ink: "--ink",
    surface: "--color-background-primary-default",
    stage: "--oa-stage",
    rail: "--color-rail",
    secondary: "--oa-secondary",
    "on-surface-variant": "--color-text-secondary",
  },
};

test("DESIGN.md has no lint findings", () => {
  const findings = report.findings.filter(
    ({ severity, rule, path }) =>
      severity !== "info" &&
      // The theme groups are documentation, not component references; motion is ours, outside the spec.
      rule !== "orphaned-tokens" &&
      !(rule === "token-like-ignored" && path === "motion"),
  );
  assert.deepEqual(findings, []);
});

test("every DESIGN.md color is mapped to a CSS custom property", () => {
  const mapped = Object.entries(TOKENS).flatMap(([theme, tokens]) =>
    Object.keys(tokens).map((key) => (theme === "light" ? key : `${theme}.${key}`)),
  );
  assert.deepEqual([...report.designSystem.colors.keys()].sort(), mapped.sort());
});

for (const [theme, tokens] of Object.entries(TOKENS)) {
  test(`DESIGN.md ${theme} colors match the CSS`, () => {
    const resolve = THEMES[theme];
    // Colors with alpha are documented as they render on a plate.
    const plate = color(resolve("--color-background-primary-default"));
    const drift = Object.entries(tokens).flatMap(([key, property]) => {
      const documented = report.designSystem.colors.get(theme === "light" ? key : `${theme}.${key}`);
      const css = over(color(resolve(property)), plate);
      const off = ["r", "g", "b"].some((channel) => Math.abs(css[channel] * 255 - documented[channel]) > 1);
      return off ? [`${key}: DESIGN.md ${documented.hex}, CSS ${toHex(css)} (${property})`] : [];
    });
    assert.deepEqual(drift, []);
  });
}
