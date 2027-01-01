// Theme tokens as the browser resolves them: the web app's stylesheet with its `@import` chain inlined in order.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

/** The stylesheet's source with every imported stylesheet ahead of it; fonts are not tokens and are skipped. A bare `tailwindcss` import stands for its `theme.css`, whose tokens `index.css` nests in a layer. */
function inlined(file) {
  const source = readFileSync(file, "utf8");
  const imports = [...source.replaceAll(/\/\*[\s\S]*?\*\//g, "").matchAll(/@import\s+"([^"]+)"/g)]
    .map((match) => match[1])
    .filter((specifier) => !specifier.startsWith("@fontsource"));
  const needs = createRequire(file);
  const found = imports.map((specifier) =>
    specifier.startsWith(".")
      ? resolvePath(dirname(file), specifier)
      : needs.resolve(specifier.endsWith(".css") ? specifier : `${specifier}/theme.css`),
  );
  return [...found.map(inlined), source];
}

const FILES = inlined(resolvePath(root, "apps/web/src/styles.css")).flat(Infinity);

const BASE = ["@theme default", "@theme", "@theme inline", ":root"];
const CONSOLE = ":root:has([data-console-shell])";
const SELECTORS = {
  light: BASE,
  dark: [...BASE, ".dark"],
  console: [...BASE, CONSOLE, ":root:not(.dark):has([data-console-shell])"],
};

/** `--name: value` pairs of the top-level rules whose selector is listed; nested blocks (@media) are skipped. */
function declarations(source, selectors) {
  const text = source.replaceAll(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  let depth = 0;
  let start = 0;
  let selector = "";
  let body = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") {
      if (depth === 0) {
        selector = text.slice(start, i).split(";").pop().trim();
        body = "";
      } else if (depth === 1) {
        body += `${text.slice(start, i)};`;
      }
      depth++;
      start = i + 1;
    } else if (text[i] === "}") {
      if (depth === 1) {
        body += text.slice(start, i);
        if (selector.split(",").some((part) => selectors.includes(part.trim()))) {
          out.push(body);
        }
      }
      depth--;
      start = i + 1;
    }
  }
  return out.flatMap((block) =>
    block.split(";").flatMap((decl) => {
      const match = /^\s*(--[\w-]+)\s*:\s*([\s\S]+?)\s*$/.exec(decl);
      return match ? [[match[1], match[2].replaceAll(/\s+/g, " ")]] : [];
    }),
  );
}

/** A resolver from a custom property to its literal value; equal specificity, so the later declaration wins. */
function theme(selectors) {
  // `@theme inline { --x: var(--x) }` only registers a utility; the value comes from :root.
  const vars = new Map(
    FILES.flatMap((file) => declarations(file, selectors)).filter(([name, value]) => value !== `var(${name})`),
  );
  const resolve = (name, seen = []) => {
    assert.ok(!seen.includes(name) && vars.has(name), `CSS has no value for ${name}`);
    return vars.get(name).replaceAll(/var\((--[\w-]+)\)/g, (_, ref) => resolve(ref, [...seen, name]));
  };
  return resolve;
}

export const THEMES = Object.fromEntries(Object.entries(SELECTORS).map(([name, list]) => [name, theme(list)]));

// sRGB <-> OKLCH, https://bottosson.github.io/posts/oklab/
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (c) => Math.min(1, Math.max(0, c));

function rgbToOklch({ r, g, b, a }) {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180) / Math.PI, a };
}

function oklchToRgb({ L, C, H, a }) {
  const [A, B] = [C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180)];
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => clamp(toGamma(c)));
  return { r: rgb[0], g: rgb[1], b: rgb[2], a };
}

/** Splits on the commas that are not inside parentheses. */
function args(text) {
  const out = [""];
  let depth = 0;
  for (const char of text) {
    if (char === "," && depth === 0) {
      out.push("");
    } else {
      depth += char === "(" ? 1 : char === ")" ? -1 : 0;
      out[out.length - 1] += char;
    }
  }
  return out.map((part) => part.trim());
}

// color-mix interpolates premultiplied; a colour without chroma (white, black, transparent) takes the other's hue.
function mix(first, second, p) {
  const [x, y] = [rgbToOklch(first), rgbToOklch(second)];
  const a = x.a * p + y.a * (1 - p);
  if (a === 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const [from, to] = [x.C < 1e-4 ? y.H : x.H, y.C < 1e-4 ? x.H : y.H];
  const turn = ((((to - from) % 360) + 540) % 360) - 180;
  const weigh = (key) => (x[key] * x.a * p + y[key] * y.a * (1 - p)) / a;
  return oklchToRgb({ L: weigh("L"), C: weigh("C"), H: from + turn * (1 - p), a });
}

/** A resolved CSS colour (hex, white, black, transparent, oklch(), color-mix(in oklch, …)) as sRGB 0–1 plus alpha. */
export function color(value) {
  const text = value.trim();
  if (text === "white") {
    return { r: 1, g: 1, b: 1, a: 1 };
  }
  if (text === "black") {
    return { r: 0, g: 0, b: 0, a: 1 };
  }
  if (text === "transparent") {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const hex = /^#([\da-f]{3,8})$/i.exec(text)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? hex.replaceAll(/./g, (digit) => digit + digit) : hex;
    const [r, g, b, a = 1] = full.match(/../g).map((pair, i) => Number.parseInt(pair, 16) / 255);
    return { r, g, b, a };
  }
  const lch = /^oklch\(([\d.]+)(%?) ([\d.]+) ([\d.]+)(?:deg)?\)$/.exec(text);
  if (lch) {
    return oklchToRgb({ L: lch[1] / (lch[2] ? 100 : 1), C: Number(lch[3]), H: Number(lch[4]), a: 1 });
  }
  const colorMix = /^color-mix\(in oklch,([\s\S]+)\)$/.exec(text);
  assert.ok(colorMix, `not a colour this test reads: ${text}`);
  const [[first, p1], [second, p2]] = args(colorMix[1]).map((part) => {
    const match = /^([\s\S]+?)(?: ([\d.]+)%)?$/.exec(part);
    return [color(match[1]), match[2] === undefined ? undefined : match[2] / 100];
  });
  return mix(first, second, p1 ?? (p2 === undefined ? 0.5 : 1 - p2));
}

/** `top` painted over `bottom`, which must be opaque. */
export function over(top, bottom) {
  const blend = (key) => top[key] * top.a + bottom[key] * (1 - top.a);
  return { r: blend("r"), g: blend("g"), b: blend("b"), a: 1 };
}

const luminance = ({ r, g, b }) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

/** WCAG 2 contrast ratio of two opaque colours. */
export function contrast(first, second) {
  const [light, dark] = [luminance(first), luminance(second)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
