import assert from "node:assert/strict";
import type { Traceroute } from "@mtt/contracts";
import { test } from "vitest";
import {
  confirmedRelays,
  heardHours,
  hullAreaKm2,
  linkGraph,
  positionTrack,
  deviceNeighbours,
  expectedPerHour,
  fillHops,
  fillSignalBuckets,
  newDevices,
  nodeHex,
  pairLinks,
  routeCoordinates,
  snrStrength,
  portnumLabel,
  receptionPoints,
  stackedTraffic,
  tracerouteSummary,
  trafficNodeLabel,
  weakestHop,
} from "../src/features/mesh-network/model.ts";

const kind = (name: string, receptions: number, points: Array<[string, number]>) => ({
  portnum: 1,
  name,
  packets: receptions,
  receptions,
  points: points.map(([time, value]) => ({ time, value })),
});

test("stackedTraffic keeps the busiest kinds, sums the rest and fills skipped buckets with 0", () => {
  const traffic = [
    kind("POSITION_APP", 1, [["2026-10-01T00:00:00Z", 1]]),
    kind("TELEMETRY_APP", 9, [
      ["2026-10-01T02:00:00Z", 4],
      ["2026-10-01T00:00:00Z", 5],
    ]),
    kind("TEXT_MESSAGE_APP", 2, [["2026-10-01T02:00:00Z", 2]]),
  ];
  const { series, rows } = stackedTraffic(traffic, 1, 3_600_000);
  assert.deepEqual(series, [
    { key: "s0", name: "TELEMETRY_APP" },
    { key: "other", name: null },
  ]);
  assert.deepEqual(rows, [
    { time: "2026-10-01T00:00:00Z", s0: 5, other: 1 },
    { time: "2026-10-01T01:00:00.000Z", s0: 0, other: 0 },
    { time: "2026-10-01T02:00:00Z", s0: 4, other: 2 },
  ]);
});

test("heardHours tells an hour with no signal from one that isn't known", () => {
  const at = (hour: string) => ({ time: `2026-10-01T${hour}:00:00+00:00`, value: 1 });
  const day = (generated: string) => ({
    activity: { nodes: [], gateways: [at("02")] },
    hourly_start: "2026-10-01T00:00:00Z",
    generated_at: generated,
  });
  // The mesh was made at 00:30, and the hour going on at 04:30 is left out.
  assert.deepEqual(heardHours(day("2026-10-01T04:30:00Z"), "2026-10-01T00:30:00Z"), [null, false, true, false]);
  // 03:00 to 04:00 has only just ended.
  assert.deepEqual(heardHours(day("2026-10-01T04:02:00Z"), "2026-09-01T00:00:00Z"), [false, false, true, null]);
});

test("receptionPoints sums every kind of several meshes by bucket and fills skipped ones with 0", () => {
  const garden = [
    kind("TELEMETRY_APP", 5, [["2026-10-01T00:00:00Z", 5]]),
    kind("POSITION_APP", 1, [["2026-10-01T00:00:00Z", 1]]),
  ];
  const roof = [
    kind("TELEMETRY_APP", 5, [
      ["2026-10-01T00:00:00Z", 3],
      ["2026-10-01T02:00:00Z", 2],
    ]),
  ];
  assert.deepEqual(receptionPoints([...garden, ...roof], 3_600_000), [
    { time: "2026-10-01T00:00:00Z", value: 9 },
    { time: "2026-10-01T01:00:00.000Z", value: 0 },
    { time: "2026-10-01T02:00:00Z", value: 2 },
  ]);
  assert.deepEqual(receptionPoints([], 3_600_000), []);
});

test("fillSignalBuckets runs from the weakest to the strongest bucket with no gaps", () => {
  assert.deepEqual(
    fillSignalBuckets(
      [
        { bucket: -5, receptions: 3 },
        { bucket: -12.5, receptions: 1 },
      ],
      2.5,
    ),
    [
      { bucket: -12.5, receptions: 1 },
      { bucket: -10, receptions: 0 },
      { bucket: -7.5, receptions: 0 },
      { bucket: -5, receptions: 3 },
    ],
  );
  assert.deepEqual(fillSignalBuckets([], 10), []);
});

test("fillHops counts every hop up to the farthest and keeps unreported last", () => {
  assert.deepEqual(
    fillHops([
      { hops: null, packets: 4 },
      { hops: 2, packets: 1 },
      { hops: 0, packets: 9 },
    ]),
    [
      { hops: 0, packets: 9 },
      { hops: 1, packets: 0 },
      { hops: 2, packets: 1 },
      { hops: null, packets: 4 },
    ],
  );
});

test("portnumLabel turns the Meshtastic name into words", () => {
  assert.equal(portnumLabel("TEXT_MESSAGE_APP"), "text message");
  assert.equal(portnumLabel("ENCRYPTED"), "encrypted");
  assert.equal(portnumLabel("PORTNUM_300"), "portnum 300");
});

test("trafficNodeLabel names registered nodes and falls back to the hex node ID", () => {
  const device = { uuid: "u1", name: "Hilltop" } as never;
  const devices = new Map([["u1", device]]);
  assert.equal(trafficNodeLabel({ node_id: 1, device_uuid: "u1" }, devices), "Hilltop");
  assert.equal(trafficNodeLabel({ node_id: 0x1a_2b_3c_4d, device_uuid: null }, devices), "!1a2b3c4d");
});

const link = (from_node: number, to_node: number, overrides: Record<string, unknown> = {}) =>
  ({
    from_node,
    to_node,
    from_device: null,
    to_device: null,
    source: "traceroute",
    samples: 1,
    snr_mean: 2,
    last_snr: 2,
    first_seen: "2026-10-01T00:00:00Z",
    last_seen: "2026-10-01T00:00:00Z",
    distance_km: null,
    ...overrides,
  }) as never;

test("pairLinks merges both directions and every source into one pair, longest first", () => {
  const pairs = pairLinks([
    link(1, 2, { snr_mean: 3, samples: 2, distance_km: 1.5 }),
    link(2, 1, { snr_mean: 6, samples: 1, source: "direct", last_seen: "2026-10-02T00:00:00Z", distance_km: 1.5 }),
    link(3, 4, { distance_km: 9 }),
    link(5, 6),
  ]);

  assert.deepEqual(
    pairs.map((p) => p.key),
    ["3-4", "1-2", "5-6"],
  );
  assert.deepEqual(pairs[1], {
    key: "1-2",
    a: 1,
    b: 2,
    snr: 6,
    samples: 3,
    sources: ["traceroute", "direct"],
    distanceKm: 1.5,
    lastSeen: "2026-10-02T00:00:00Z",
  });
});

test("deviceNeighbours keeps each direction's best SNR per neighbour, strongest first", () => {
  const neighbours = deviceNeighbours(
    [
      link(2, 1, { snr_mean: -4, distance_km: 3 }),
      link(2, 1, { snr_mean: -1, source: "direct", last_seen: "2026-10-03T00:00:00Z", distance_km: 3 }),
      link(1, 2, { snr_mean: -8, distance_km: 3 }),
      link(1, 3, { snr_mean: 5 }),
      link(4, 5, { snr_mean: 9 }),
    ],
    1,
  );

  assert.deepEqual(neighbours, [
    { node: 3, hears: null, heardBy: 5, sources: ["traceroute"], distanceKm: null, lastSeen: "2026-10-01T00:00:00Z" },
    {
      node: 2,
      hears: -1,
      heardBy: -8,
      sources: ["traceroute", "direct"],
      distanceKm: 3,
      lastSeen: "2026-10-03T00:00:00Z",
    },
  ]);
});

test("snrStrength clamps to the decodable range", () => {
  assert.equal(snrStrength(-20), 0);
  assert.equal(snrStrength(-2.5), 0.5);
  assert.equal(snrStrength(15), 1);
});

function traceroute(overrides: Partial<Traceroute>): Traceroute {
  return {
    id: 1,
    from_node: 1,
    to_node: 9,
    packet_id: 1,
    request_id: null,
    origin: 1,
    target: 9,
    towards: [],
    snr_towards: [],
    back: [],
    snr_back: [],
    complete: true,
    gateway_ids: [],
    heard_at: "2026-09-26T12:00:00Z",
    distance_km: null,
    ...overrides,
  };
}

test("weakestHop names the worst-heard hop on the way out", () => {
  const t = traceroute({ towards: [1, 5, 6, 9], snr_towards: [4, -17, null] });
  assert.deepEqual(weakestHop(t), { from: 5, to: 6, snr: -17 });
  assert.equal(weakestHop(traceroute({ towards: [1, 9], snr_towards: [null] })), null);
});

test("tracerouteSummary counts each relay once per route, busiest first", () => {
  const summary = tracerouteSummary([
    // Relay 5 carries this one both ways: still one route.
    traceroute({ towards: [1, 5, 9], back: [9, 5, 1] }),
    traceroute({ towards: [1, 5, 6, 9], back: [9, 6, 1] }),
    traceroute({ towards: [1, 9] }),
    // Never answered: its relays still carried it; the unnamed hop is nobody's.
    traceroute({ towards: [1, 5, 0xff_ff_ff_ff, 7], complete: false }),
  ]);
  assert.equal(summary.total, 4);
  assert.equal(summary.complete, 3);
  assert.equal(summary.medianHops, 1);
  assert.deepEqual(summary.relays.slice(0, 1), [{ node: 5, routes: 3 }]);
  assert.deepEqual(new Set(summary.relays.slice(1).map((relay) => relay.node)), new Set([6, 7]));
});

test("routeCoordinates keeps only positioned nodes, in order", () => {
  const positions = new Map<number, [number, number]>([
    [1, [2.1, 41.3]],
    [3, [2.2, 41.4]],
  ]);
  assert.deepEqual(routeCoordinates([1, 2, 3], positions), [
    [2.1, 41.3],
    [2.2, 41.4],
  ]);
});

test("newDevices counts discovery, or registration when not discovered", () => {
  const now = Date.parse("2026-10-08T00:00:00Z");
  const devices = [
    { created_at: "2026-10-07T12:00:00Z", discovered_at: null },
    { created_at: "2026-01-01T00:00:00Z", discovered_at: "2026-10-07T20:00:00Z" },
    { created_at: "2026-10-01T00:00:00Z", discovered_at: null },
  ] as Array<never>;
  assert.equal(newDevices(devices, 86_400_000, now), 2);
});

test("nodeHex pads to eight digits", () => {
  assert.equal(nodeHex(0xab_cd), "!0000abcd");
});

test("hullAreaKm2 measures the hull, ignoring points inside it", () => {
  // About 1.11 km by 1.11 km at the equator, with one point in the middle.
  const square: Array<[number, number]> = [
    [0, 0],
    [0.01, 0],
    [0.01, 0.01],
    [0, 0.01],
    [0.005, 0.005],
  ];
  assert.ok(Math.abs(hullAreaKm2(square)! - 1.239) < 0.01);
  assert.equal(
    hullAreaKm2([
      [0, 0],
      [1, 1],
    ]),
    null,
  );
  assert.equal(
    hullAreaKm2([
      [0, 0],
      [1, 1],
      [2, 2],
    ]),
    null,
  );
});

test("confirmedRelays keeps candidates the gateway heard", () => {
  const links = [link(0x11_4d, 100), link(0x22_4d, 200), link(100, 0x33_4d)];
  assert.deepEqual([...confirmedRelays([0x11_4d, 0x22_4d, 0x33_4d], 100, links)], [0x11_4d]);
});

test("positionTrack pairs latitude and longitude by time, oldest first", () => {
  const lat = [
    { time: "2026-10-01T02:00:00Z", value: 41.2 },
    { time: "2026-10-01T01:00:00Z", value: 41.1 },
    { time: "2026-10-01T02:00:00Z", value: 41.2 },
    { time: "2026-10-01T03:00:00Z", value: 41.3 },
  ];
  const lon = [
    { time: "2026-10-01T01:00:00Z", value: 2.1 },
    { time: "2026-10-01T02:00:00Z", value: 2.2 },
  ];
  assert.deepEqual(positionTrack(lat, lon), [
    [2.1, 41.1],
    [2.2, 41.2],
  ]);
});

test("linkGraph lists every node once", () => {
  const graph = linkGraph([
    { key: "1-2", a: 1, b: 2, snr: 3, samples: 1, sources: [], distanceKm: null, lastSeen: "" },
    { key: "2-3", a: 2, b: 3, snr: 1, samples: 1, sources: [], distanceKm: null, lastSeen: "" },
  ]);
  assert.deepEqual(
    graph.nodes.map((n) => n.node),
    [1, 2, 3],
  );
  assert.equal(graph.edges.length, 2);
});

test("linkGraph marks a route's hops and adds those no link covers", () => {
  const graph = linkGraph(
    [
      { key: "1-2", a: 1, b: 2, snr: 3, samples: 1, sources: [], distanceKm: null, lastSeen: "" },
      { key: "2-3", a: 2, b: 3, snr: 1, samples: 1, sources: [], distanceKm: null, lastSeen: "" },
    ],
    [3, 2, 9],
  );
  assert.deepEqual(
    graph.nodes.filter((n) => n.onRoute).map((n) => n.node),
    [2, 3, 9],
  );
  assert.deepEqual(
    graph.edges.map((e) => [e.a, e.b, e.onRoute]),
    [
      [1, 2, false],
      [2, 3, true],
      [2, 9, true],
    ],
  );
});

test("positionTrack skips fixes MapLibre would reject", () => {
  const lat = [
    { time: "2026-10-01T00:00:00Z", value: 41.38 },
    { time: "2026-10-01T00:01:00Z", value: 913 },
  ];
  const lon = [
    { time: "2026-10-01T00:00:00Z", value: 2.17 },
    { time: "2026-10-01T00:01:00Z", value: 2.18 },
  ];
  assert.deepEqual(positionTrack(lat, lon), [[2.17, 41.38]]);
});

test("expectedPerHour sums one packet per variant per interval, and gives up on an unknown interval", () => {
  assert.equal(expectedPerHour([900, 1800]), 6);
  assert.equal(expectedPerHour([900, null]), null);
  assert.equal(expectedPerHour([]), null);
});
