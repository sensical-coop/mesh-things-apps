import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./server.ts";

// jsdom has no canvas (the globe and charts draw nothing on a null context), no scrolling
// (the router's scroll restoration calls it on every navigation) and no ResizeObserver (the
// data table and charts construct one on mount).
HTMLCanvasElement.prototype.getContext = () => null;
window.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// A request no handler answers fails as a network error in the page, and fails the test: the
// page called a route the test never declared.
const unhandled: Array<string> = [];
server.events.on("request:unhandled", ({ request }) => void unhandled.push(`${request.method} ${request.url}`));
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  if (unhandled.length > 0) {
    throw new Error(`No handler for ${unhandled.splice(0).join(", ")}`);
  }
});
afterAll(() => server.close());
