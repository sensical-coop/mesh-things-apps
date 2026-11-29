import { describe, expect, it } from "vitest";
import { isChoosableProtocol, protocolMismatch, ProtocolStatus } from "../../src/mesh/protocol.ts";

describe("protocol", () => {
  it("hides a sunset version unless the mesh is already on it", () => {
    const sunset = { version: "2.5", status: ProtocolStatus.Sunset };
    expect(isChoosableProtocol(sunset, "2.8")).toBe(false);
    expect(isChoosableProtocol(sunset, "2.5")).toBe(true);
    expect(isChoosableProtocol({ version: "2.8", status: ProtocolStatus.Current }, null)).toBe(true);
  });

  it("tells a newer device from an older firmware", () => {
    const base = { protocol: "2.8", mismatch: true };
    expect(protocolMismatch({ ...base, mismatch: false })).toBeNull();
    expect(protocolMismatch({ ...base, observedProtocol: "unsupported" })).toEqual({ kind: "unsupported" });
    expect(protocolMismatch({ ...base, firmwareProtocol: "2.7" })).toEqual({ kind: "behind", version: "2.7" });
    expect(protocolMismatch({ ...base, observedProtocol: "2.9" })).toEqual({ kind: "ahead", version: "2.9" });
    expect(protocolMismatch(base)).toEqual({ kind: "ahead", version: "2.8" });
  });
});
