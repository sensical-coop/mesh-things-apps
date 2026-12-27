import { describe, expect, it } from "vitest";
import { orderStreams, streamsError } from "../../src/sink/Sink.ts";

describe("sink", () => {
  it("keeps known streams in the API's order, once each", () => {
    expect(orderStreams(["alarms", "decoded", "alarms", "nope"])).toEqual(["decoded", "alarms"]);
  });

  it("needs at least one stream", () => {
    expect(streamsError([])).toBe("This list may not be empty.");
    expect(streamsError(["decoded"])).toBeNull();
  });
});
