import { afterEach, expect, test, vi } from "vitest";
import { scrollToStart } from "@/lib/scroll";

afterEach(() => {
  vi.restoreAllMocks();
});

test.each([
  { reduced: true, behavior: "instant" },
  { reduced: false, behavior: "smooth" },
])("scrolls $behavior when reduced motion is $reduced", ({ reduced, behavior }) => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: reduced } as MediaQueryList);
  const element = document.createElement("div");
  const scrollIntoView = vi.spyOn(element, "scrollIntoView");

  scrollToStart(element);

  expect(scrollIntoView).toHaveBeenCalledWith({ behavior, block: "start" });
});
