/** Brings `element` to the top of the screen: gliding, or at once with reduced motion, which a smooth scroll from JS may ignore. */
export function scrollToStart(element: Element | null): void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "start" });
}
