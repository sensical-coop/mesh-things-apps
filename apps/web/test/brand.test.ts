import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  document.head.innerHTML = "";
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** The brand, with the module loaded under the current env and page. */
async function loadBrand() {
  // Imported per test: the variable is read once, when the module loads.
  const { BRAND_IMAGE, BRAND_TEXT, BRAND_NAME } = await import("@/features/console/brand");
  return { image: BRAND_IMAGE, text: BRAND_TEXT, name: BRAND_NAME };
}

test.each([
  ["", { image: "", text: "", name: "Mesh Things" }],
  ["/brand/acme.svg", { image: "/brand/acme.svg", text: "", name: "Mesh Things" }],
  ["https://acme.test/logo", { image: "https://acme.test/logo", text: "", name: "Mesh Things" }],
  ["Acme Sensors", { image: "", text: "Acme Sensors", name: "Acme Sensors" }],
])("the page's logo %j is an image, a text or the default", async (logo, brand) => {
  vi.stubEnv("VITE_BRAND_LOGO", "");
  document.head.innerHTML = `<meta name="brand-logo" content="${logo}" />`;

  expect(await loadBrand()).toEqual(brand);
});

test("in development the logo comes from VITE_BRAND_LOGO", async () => {
  vi.stubEnv("VITE_BRAND_LOGO", "Acme Sensors");

  expect(await loadBrand()).toEqual({ image: "", text: "Acme Sensors", name: "Acme Sensors" });
});
