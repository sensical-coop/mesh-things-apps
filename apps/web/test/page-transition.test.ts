import { expect, test } from "vitest";
import { pageMove } from "@/lib/page-transition";

const MESH = "/console/meshes/m1";
const DEVICE = "/console/devices/d1";

test.each([
  ["a list opens a record", "/console/meshes", MESH, "forward"],
  ["the home opens a record", "/console", DEVICE, "forward"],
  ["a mesh opens its device", MESH, DEVICE, "forward"],
  ["a device goes up to its mesh", DEVICE, MESH, "back"],
  ["a device goes up to the meshes", DEVICE, "/console/meshes", "back"],
  ["a record goes up to its list", MESH, "/console/meshes", "back"],
  ["a record goes up to the home", MESH, "/console", "back"],
  ["sections are not above each other", "/console/devices", "/console/meshes", "fade"],
  ["a record leaves for another section", MESH, "/console/alarms", "fade"],
  ["signing in", "/login", "/console/meshes", null],
  ["leaving the console", MESH, "/", null],
])("%s", (_, from, to, move) => {
  expect(pageMove(from, to, 1)).toBe(move);
});

test("the browser's Back is back wherever it lands, and a fade is undone by a fade", () => {
  expect(pageMove(MESH, "/console/meshes", -1)).toBe("back");
  expect(pageMove("/console/meshes", MESH, -1)).toBe("back");
  expect(pageMove("/console/alarms", MESH, -1)).toBe("fade");
  expect(pageMove("/console/alarms", "/console/devices", -1)).toBe("fade");
});
