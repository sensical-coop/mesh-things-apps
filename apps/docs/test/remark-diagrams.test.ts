import assert from "node:assert/strict";
import test from "node:test";
import { remarkDiagrams } from "../src/lib/remark-diagrams.ts";

test("a diagram's SVG drops the embedded stylesheet and keeps the colour variables", () => {
  const tree = {
    type: "root",
    children: [{ type: "code", lang: "mermaid", value: 'flowchart LR\n  a["Gateway"] --> b["Decoder"]' }],
  };
  remarkDiagrams()(tree);
  const svg = JSON.stringify(tree.children[0]);
  assert.match(svg, /"value":"<svg /);
  assert.doesNotMatch(svg, /<style>|@import/);
  assert.match(svg, /--fg:var\(--diagram-fg\)/);
  assert.match(svg, />Gateway</);
});

test("remarkDiagrams replaces mermaid code blocks and leaves other code alone", () => {
  const tree = {
    type: "root",
    children: [
      { type: "code", lang: "mermaid", value: "flowchart TD\n  a --> b" },
      { type: "code", lang: "bash", value: "docker compose up" },
      { type: "image", url: "../assets/mesh-grid.svg", alt: "Mesh" },
    ],
  };
  remarkDiagrams()(tree);
  const [diagram, shell, image] = tree.children;
  assert.equal(diagram?.type, "mdxJsxFlowElement");
  assert.deepEqual(shell, { type: "code", lang: "bash", value: "docker compose up" });
  assert.deepEqual(image, { type: "image", url: "../assets/mesh-grid.svg", alt: "Mesh" });
});
