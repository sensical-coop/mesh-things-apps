import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { renderApp } from "./render";

it("links the landing's hero, header and footer to sections that exist", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  const anchors = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="#"], a[href^="/#"]')].map((link) =>
    link.hash.slice(1),
  );
  expect(anchors).toHaveLength(7);
  expect(anchors.filter((id) => !container.querySelector(`section#${id}`))).toEqual([]);
});

it("opens the docs and other sites in a new tab that can't reach this one", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  const links = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="http"], a[href="/docs"]')];
  expect(links.length).toBeGreaterThan(0);
  expect(links.filter((link) => link.target !== "_blank" || link.rel !== "noopener noreferrer")).toEqual([]);
});
