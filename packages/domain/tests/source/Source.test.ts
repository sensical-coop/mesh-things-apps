import { describe, expect, it } from "vitest";
import { validateSource } from "../../src/source/Source.ts";

describe("source", () => {
  it("accepts host:port and refuses anything else", () => {
    const server = (value: string) => validateSource({ server: value }).server;
    expect(server("mqtt.meshtastic.org:1883")).toBeUndefined();
    expect(server("[::1]:8883")).toBeUndefined();
    for (const bad of ["mqtt.meshtastic.org", ":1883", "host:0", "host:65536", "host:88a"]) {
      expect(server(bad)).toBeDefined();
    }
  });

  it("refuses $share and $SYS topics", () => {
    const topic = (value: string) => validateSource({ topic: value }).topic;
    expect(topic("msh/EU_868/2/e/MyChannel/#")).toBeUndefined();
    for (const bad of ["$SYS/#", "$share/g/msh/#", ""]) {
      expect(topic(bad)).toBeDefined();
    }
  });

  it("reports each bad field with the API's message", () => {
    expect(validateSource({ server: "nope", topic: "$SYS/#", qos: 2 })).toEqual({
      server: "Must be host:port.",
      topic: "Must be a plain topic filter; $share and $SYS topics are not accepted.",
      qos: "Must be 0 or 1.",
    });
    expect(validateSource({ server: "broker:1883", topic: "msh/#", qos: 1 })).toEqual({});
  });
});
