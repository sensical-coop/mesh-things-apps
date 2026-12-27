import { onTestFinished, vi } from "vitest";

/** Stops `Date` at `iso` until the test ends; timers stay real, because jsdom draws no frame again after a faked one is dropped. */
export function freezeDate(iso: string) {
  vi.useFakeTimers({ now: new Date(iso), toFake: ["Date"] });
  onTestFinished(() => void vi.useRealTimers());
}
