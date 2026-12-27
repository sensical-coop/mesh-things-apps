import assert from "node:assert/strict";
import { heatLevels } from "@mtt/ui/vendor/beui/heat-calendar";
import { test } from "vitest";
import { alarmDetail, configuredAlarms, eventsRange } from "../src/features/alarm/model.ts";
import { device, meshDetector } from "./fixtures-data.ts";
import { uuidOf } from "./fixtures.ts";

test("the days picked are asked for whole, and only those whose alarms are still kept", () => {
  assert.deepEqual(eventsRange(null, "2026-05-01"), { start: "-30d" });
  assert.deepEqual(eventsRange({ start: "2026-05-30", stop: "2026-05-31" }, "2026-05-01"), {
    start: "2026-05-30T00:00:00Z",
    stop: "2026-06-01T00:00:00Z",
  });
  assert.deepEqual(eventsRange({ start: "2026-04-01", stop: "2026-05-01" }, "2026-05-01"), {
    start: "2026-05-01T00:00:00Z",
    stop: "2026-05-02T00:00:00Z",
  });
  assert.equal(eventsRange({ start: "2026-04-01", stop: "2026-04-30" }, "2026-05-01"), null);
});

test("an alarm's value reads as what its detector measures", () => {
  assert.deepEqual(alarmDetail({ detector: "absence", value: 900 }), { kind: "silence", seconds: 900 });
  assert.deepEqual(alarmDetail({ detector: "completeness", value: 0.4 }), { kind: "received", ratio: 0.4 });
  assert.deepEqual(alarmDetail({ detector: "completeness", value: 7200 }), { kind: "gap", seconds: 7200 });
  assert.deepEqual(alarmDetail({ detector: "range", value: 0 }), { kind: "reading", value: 0 });
  assert.deepEqual(alarmDetail({ detector: "range", value: null }), { kind: "message" });
  assert.deepEqual(alarmDetail({ detector: "drift", value: 3 }), { kind: "message" });
});

test("the alarms set are the watched channels and the devices watched for silence, not the quality channels", () => {
  const roof = device({ uuid: uuidOf(2, 1), name: "Roof", absence_detection_enabled: true });
  const cellar = device({ uuid: uuidOf(2, 2), name: "Cellar" });
  const alarms = configuredAlarms(
    [
      meshDetector(roof.uuid, "environment.temperature", ["range"]),
      meshDetector(cellar.uuid, "environment.humidity", ["flat_value"]),
      meshDetector(cellar.uuid, "quality.completeness_ratio", ["range"], { origin: "computed" }),
    ],
    [roof, cellar],
  );
  assert.deepEqual(
    alarms.map((alarm) => [alarm.device?.name, alarm.watched?.measurement_type.channel, alarm.detectors]),
    [
      ["Cellar", "environment.humidity", ["flat_value"]],
      ["Roof", undefined, ["absence"]],
      ["Roof", "environment.temperature", ["range"]],
    ],
  );
});

test("one terrible day leaves the others apart, and no day with alarms looks empty", () => {
  const levelOf = heatLevels([1, 2, 3, 4000, 0]);
  assert.deepEqual([0, 1, 2, 3, 4000].map(levelOf), [0, 1, 2, 3, 4]);
  assert.equal(heatLevels([5])(5), 1);
  assert.equal(heatLevels([])(0), 0);
});
