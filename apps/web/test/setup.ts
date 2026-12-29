import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./server.ts";

// The first render of a test file also loads the page's chunk, which takes over the default second on a busy CI runner.
configure({ asyncUtilTimeout: 4000 });

// jsdom has none of these. The chart pages mock their `evilcharts/*` modules themselves.
HTMLCanvasElement.prototype.getContext = () => null;
HTMLElement.prototype.setPointerCapture = () => {};
window.scrollTo = () => {};
Element.prototype.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
HTMLTableRowElement.prototype.getAnimations = () => [];
// Not on Element, where Motion looks to decide between this and its own frames.
HTMLElement.prototype.animate = () => ({ cancel() {} }) as Animation;
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as never;
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// A request no handler answers fails the test, naming the route the test never declared.
const unhandled: Array<string> = [];
server.events.on(
  "request:unhandled",
  ({ request }: { request: Request }) => void unhandled.push(`${request.method} ${request.url}`),
);
beforeAll(() => server.enable());
afterEach(() => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
  if (unhandled.length > 0) {
    throw new Error(`No handler for ${unhandled.splice(0).join(", ")}`);
  }
});
afterAll(() => server.disable());
