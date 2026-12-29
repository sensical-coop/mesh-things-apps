import assert from "node:assert/strict";
import type { AlarmRule } from "@mtt/contracts";
import { heatLevels } from "@mtt/ui/vendor/beui/heat-calendar";
import { test } from "vitest";
import {
  alarmDetail,
  configuredAlarms,
  eventsRange,
  ruleLimits,
  splitDuration,
  suggestedDuration,
} from "../src/features/alarm/model.ts";
import { alarmRule, device } from "./fixtures-data.ts";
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

test("the alarms set are listed by device", () => {
  const roof = device({ uuid: uuidOf(2, 1), name: "Roof" });
  const cellar = device({ uuid: uuidOf(2, 2), name: "Cellar" });
  const alarms = configuredAlarms(
    [
      alarmRule(roof.uuid, "environment.temperature"),
      alarmRule(cellar.uuid, "environment.humidity"),
      alarmRule(roof.uuid, null),
    ],
    [roof, cellar],
  );
  assert.deepEqual(
    alarms.map(({ device: owner, rule }) => [owner?.name, rule.channel]),
    [
      ["Cellar", "environment.humidity"],
      ["Roof", "environment.temperature"],
      ["Roof", null],
    ],
  );
});

test("a channel's limits are the tightest of its active range alarms", () => {
  const rule = (overrides: Partial<AlarmRule>) => alarmRule(uuidOf(2, 1), "environment.temperature", overrides);
  const rules = [
    rule({ valid_max: 50 }),
    rule({ valid_min: 0, valid_max: 40 }),
    rule({ valid_min: -10 }),
    rule({ valid_max: 20, is_enabled: false }),
    alarmRule(uuidOf(2, 1), "environment.humidity", { valid_max: 5 }),
  ];
  assert.deepEqual(ruleLimits(rules, "environment.temperature"), { min: 0, max: 40 });
  assert.deepEqual(ruleLimits([], "environment.temperature"), { min: null, max: null });
});

test("a silence alarm is suggested after three missed messages, in whole minutes and within the API's limit", () => {
  assert.equal(suggestedDuration("absence", { publish_interval_seconds: 300 }), 900);
  assert.equal(suggestedDuration("absence", { publish_interval_seconds: 10 }), 60);
  assert.equal(suggestedDuration("absence", { publish_interval_seconds: 25 }), 120);
  assert.equal(suggestedDuration("absence", { publish_interval_seconds: 2_000_000 }), 2_592_000);
  assert.equal(suggestedDuration("absence", { publish_interval_seconds: null }), 3600);
});

test("a duration shows in the largest unit that divides it", () => {
  assert.deepEqual(splitDuration(172_800), { value: 2, unit: "days" });
  assert.deepEqual(splitDuration(5400), { value: 90, unit: "minutes" });
  assert.deepEqual(splitDuration(75), { value: 1.25, unit: "minutes" });
});

test("one terrible day leaves the others apart, and no day with alarms looks empty", () => {
  const levelOf = heatLevels([1, 2, 3, 4000, 0]);
  assert.deepEqual([0, 1, 2, 3, 4000].map(levelOf), [0, 1, 2, 3, 4]);
  assert.equal(heatLevels([5])(5), 1);
  assert.equal(heatLevels([])(0), 0);
});
