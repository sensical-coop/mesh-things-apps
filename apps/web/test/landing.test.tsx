import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { renderApp } from "./render";

it("links the landing's header and footer to sections that exist", async () => {
  const { container } = renderApp("/");
  await screen.findByRole("heading", { level: 1 });

  const anchors = [...container.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')].map((link) => link.hash.slice(1));
  expect(anchors).toHaveLength(8);
  expect(anchors.filter((id) => !container.querySelector(`section#${id}`))).toEqual([]);
});
