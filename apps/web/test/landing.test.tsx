import { readFileSync } from "node:fs";
import { setLocale } from "@mtt/features/locale/locale";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { loadMessages } from "@/lib/messages";
import { renderApp } from "./render";

afterEach(() => {
  vi.restoreAllMocks();
  act(() => setLocale("en"));
});

it("links the landing's hero, header, sections and footer to sections that exist", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  const anchors = [
    ...container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]:not([href="#main-content"]), a[href^="/#"]'),
  ].map((link) => link.hash.slice(1));
  expect(anchors).toHaveLength(13);
  expect(anchors.filter((id) => !container.querySelector(`section#${id}`))).toEqual([]);
  expect(container.querySelector("main#main-content")).not.toBeNull();
});

it("opens a menu that closes when a link to a section is followed", async () => {
  const user = userEvent.setup();
  const { container } = renderApp("/");
  await user.click(await screen.findByRole("button", { name: "Menu" }));

  const menu = within(await screen.findByRole("dialog", { name: "Menu" }));
  expect(menu.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  const plans = menu.getByRole<HTMLAnchorElement>("link", { name: "Plans" });
  expect(container.querySelector(`section${plans.hash}`)).not.toBeNull();
  await user.click(plans);

  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull());
  expect(document.activeElement).not.toBe(screen.getByRole("button", { name: "Menu" }));
});

it("leads from every plan to the sign-up page, and from a custom one to the contact section", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  const links = [...container.querySelectorAll("#plans .landing-button")].map((link) => link.getAttribute("href"));
  expect(links).toEqual(["/signup", "/signup", "/signup", "#contact"]);
});

it("opens the docs and other sites in a new tab that can't reach this one", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  const links = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="http"], a[href="/docs"]')];
  expect(links.length).toBeGreaterThan(0);
  expect(links.filter((link) => link.target !== "_blank" || link.rel !== "noopener noreferrer")).toEqual([]);
});

it("describes the page to search engines, and only while it is open", async () => {
  const { container, unmount } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  expect(document.title).toMatch(/^Mesh Things: /);
  expect(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe("https://things.sensical.es/");
  const types = [...container.querySelectorAll('script[type="application/ld+json"]')].map(
    (script) => (JSON.parse(script.textContent) as { "@type": string })["@type"],
  );
  expect(types).toEqual(["SoftwareApplication", "FAQPage"]);

  unmount();
  expect(document.querySelector('link[rel="canonical"]')).toBeNull();
});

it.each(["en", "es"] as const)("has a value for every tag in its texts (%s)", async (locale) => {
  // react-intl reports a text it can't format, and shows the English one instead.
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  await loadMessages(locale);
  act(() => setLocale(locale));
  renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  expect(report.mock.calls.map(([error]) => String(error)).filter((text) => text.includes("FORMAT_ERROR"))).toEqual([]);
});

it("gives llms.txt the same prices as the plans", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  const llms = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8");
  const plans = container.querySelector("#plans")?.textContent ?? "";
  const monthly = [...plans.matchAll(/(€\d+)(?:per month| a month)/g)].map(([, price]) => price);
  expect(monthly).toHaveLength(4);
  const yearly = [...plans.matchAll(/(€[\d,]+) per year/g)].map(([, price]) => price);
  expect(yearly).toEqual(["€250", "€1,490"]);
  expect([...llms.matchAll(/(€[\d,]+) per year/g)].map(([, price]) => price)).toEqual(yearly);
  expect([...llms.matchAll(/^- .*: (€\d+),/gm)].map(([, price]) => price)).toEqual(monthly);
});

it("keeps the address on the section being read, without adding to the browser's history", async () => {
  const { container, router } = renderApp("/?utm_source=x");
  await screen.findByRole("heading", { level: 1 });
  const entries = router.history.length;
  const tops: Record<string, number> = { features: -900, readings: 100, plans: 1500, faq: 3000, contact: 4500 };
  for (const [id, top] of Object.entries(tops)) {
    const section = container.querySelector(`section#${id}`);
    if (section) {
      section.getBoundingClientRect = () => new DOMRect(0, top, 100, 100);
    }
  }

  window.dispatchEvent(new Event("scroll"));

  await waitFor(() => expect(router.state.location.hash).toBe("readings"));
  expect(router.state.location.searchStr).toBe("?utm_source=x");
  expect(router.history.length).toBe(entries);
});

it("changes only the text when the language changes", async () => {
  await loadMessages("es");
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  renderApp("/");
  const heading = await screen.findByRole("heading", { level: 1 });
  const english = heading.textContent;
  await waitFor(() => expect(scrollTo).toHaveBeenCalled());
  scrollTo.mockClear();

  act(() => setLocale("es"));

  await waitFor(() => expect(heading.textContent).not.toBe(english));
  // The same element: a page drawn again from nothing flashes and loses its place.
  expect(screen.getByRole("heading", { level: 1 })).toBe(heading);
  expect(scrollTo).not.toHaveBeenCalled();
});

it("writes to Sensical from the contact section, with a subject", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  expect(container.querySelector("#contact a")?.getAttribute("href")).toBe(
    "mailto:info@sensical.es?subject=Question%20about%20Mesh%20Things%20plans",
  );
});
