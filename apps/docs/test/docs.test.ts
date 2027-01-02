import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { createServer } from "vite";

const content = new URL("../content/docs/en/", import.meta.url);

// meta.json orders the sidebar: "---Title---" entries are separators, and folders have their own.
const pagesIn = (folder: string): Array<string> => {
  const meta: { pages: Array<string> } = JSON.parse(readFileSync(new URL(`${folder}meta.json`, content), "utf8"));
  return meta.pages
    .filter((entry) => !entry.startsWith("---"))
    .flatMap((entry) =>
      existsSync(new URL(`${folder}${entry}/meta.json`, content))
        ? pagesIn(`${folder}${entry}/`)
        : [`${folder}${entry}`.replace(/\/index$/, "")],
    );
};
const pages = pagesIn("");

test("Fumadocs serves the same documentation pages in English and Spanish", async () => {
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true },
    plugins: [fumadocsMdx()],
    server: { middlewareMode: true },
  });
  try {
    const { docsSource } = await server.ssrLoadModule("/src/lib/source.ts");
    for (const language of ["en", "es"]) {
      const urls = docsSource.getPages(language).map((page: { url: string }) => page.url);
      assert.deepEqual(new Set(urls), new Set(pages.map((slug) => `/${slug}`)));
      for (const slug of pages) {
        const page = docsSource.getPage(slug.split("/"), language);
        assert.equal(page?.url, `/${slug}`);
        assert.equal(typeof page?.data.title, "string");
        assert.equal(typeof page?.data.body, "function");
      }
    }
    const overview = docsSource.getPage(["overview"], "es");
    assert.equal(overview?.data.title, "Visión general");
    assert.equal(docsSource.getPage(["missing-page"]), undefined);
  } finally {
    await server.close();
  }
});
