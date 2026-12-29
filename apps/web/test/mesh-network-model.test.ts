import assert from "node:assert/strict";
import type { MeshStatsResponse, Traceroute } from "@mtt/contracts";
import { test } from "vitest";
import {
  activitySilences,
  confirmedRelays,
  hullAreaKm2,
  linkGraph,
  positionTrack,
  deviceNeighbours,
  expectedPerHour,
  fillHops,
  gatewaySnr,
  fillSignalBuckets,
  newDevices,
  pairLinks,
  routeCoordinates,
  snrGrade,
  snrLimit,
  snrReach,
  snrStrength,
  portnumLabel,
  receptionPoints,
  stackedPackets,
  stackedTraffic,
  statsTimeRange,
  tracerouteSummary,
  trafficSilences,
  trafficNodeLabel,
  weakestHop,
} from "../src/features/mesh-network/model.ts";
import { MESH_ID, meshStats } from "./fixtures-data.ts";

test("figures span the range asked for, however little of it has data", () => {
  const hourly_start = "2026-06-01T10:00:00Z";
  assert.deepEqual(statsTimeRange({ range: "24h", hourly_start }), [
    Date.parse(hourly_start),
    Date.parse("2026-06-02T10:00:00Z"),
  ]);
  const generated_at = "2026-06-02T10:40:00Z";
  assert.deepEqual(statsTimeRange({ range: "24h", hourly_start, generated_at }), [
    Date.parse("2026-06-01T10:40:00Z"),
    Date.parse(generated_at),
  ]);
});

const kind = (name: string, receptions: number, points: Array<[string, number]>) => ({
  portnum: 1,
  name,
  packets: receptions,
  receptions,
  points: points.map(([time, value]) => ({ time, value })),
});

/** Stats of 1 October 2026, generated at `now`. */
const octoberStats = (now: string, overrides: Partial<MeshStatsResponse>) =>
  meshStats(MESH_ID, { generated_at: `2026-10-01T${now}:00Z`, ...overrides });
const silence = (start: string, stop: string, server_receiving: boolean) => ({
  start: `2026-10-01T${start}:00Z`,
  stop: `2026-10-01T${stop}:00Z`,
  server_receiving,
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
  const { series, rows } = stackedTraffic(octoberStats("02:04", { window: "1h", traffic }), 1);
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

test("stackedPackets fills the buckets a node was silent in with 0, from a first bucket off the grid", () => {
  const { rows } = stackedPackets(
    {
      window: "6h",
      ports: [
        kind("POSITION_APP", 1, [["2026-10-01T18:00:00Z", 1]]),
        kind("TELEMETRY_APP", 9, [["2026-10-01T05:00:00Z", 9]]),
      ],
    },
    5,
  );
  assert.deepEqual(rows, [
    { time: "2026-10-01T05:00:00Z", s0: 9, s1: 0 },
    { time: "2026-10-01T06:00:00.000Z", s0: 0, s1: 0 },
    { time: "2026-10-01T12:00:00.000Z", s0: 0, s1: 0 },
    { time: "2026-10-01T18:00:00Z", s0: 0, s1: 1 },
  ]);
});

test("gatewaySnr draws the gateways that heard a node directly the most, with a gap where they heard nothing", () => {
  const gateway = (gateway_id: number, direct_packets: number, snr: Array<[string, number]>) => ({
    gateway_id,
    gateway_uuid: null,
    packets: 100,
    direct_packets,
    snr_mean: null,
    snr: snr.map(([hour, value]) => ({ time: `2026-10-01T${hour}:00:00Z`, value })),
  });
  const { series, rows, omitted } = gatewaySnr(
    {
      window: "1h",
      gateways: [
        gateway(1, 0, []),
        gateway(2, 1, [["09", 3]]),
        gateway(3, 2, [["02", -7.5]]),
        gateway(4, 5, [
          ["00", 0],
          ["02", 6],
        ]),
      ],
    },
    2,
  );
  assert.deepEqual(series, [
    { key: "g0", node: 4 },
    { key: "g1", node: 3 },
  ]);
  assert.deepEqual(rows, [
    { time: "2026-10-01T00:00:00.000Z", g0: 0, g1: null },
    { time: "2026-10-01T01:00:00.000Z", g0: null, g1: null },
    { time: "2026-10-01T02:00:00.000Z", g0: 6, g1: -7.5 },
  ]);
  assert.equal(omitted, 1);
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
  assert.deepEqual(receptionPoints(octoberStats("02:04", { window: "1h", traffic: [...garden, ...roof] })), [
    { time: "2026-10-01T00:00:00Z", value: 9 },
    { time: "2026-10-01T01:00:00.000Z", value: 0 },
    { time: "2026-10-01T02:00:00Z", value: 2 },
  ]);
  assert.deepEqual(receptionPoints(octoberStats("02:04", {})), []);
});

test("receptionPoints runs from the silence before the first bucket heard up to now", () => {
  const heardAt = (...times: Array<string>) => [
    kind(
      "TELEMETRY_APP",
      1,
      times.map((time): [string, number] => [`2026-10-01T${time}:00Z`, 1]),
    ),
  ];
  const drawn = (now: string, overrides: Partial<MeshStatsResponse>) =>
    receptionPoints(octoberStats(now, overrides)).map(({ time, value }) => `${time.slice(11, 16)}=${value}`);

  // Stopped after 10:15; 11:00 may not be written yet at 11:04.
  assert.deepEqual(drawn("11:04", { traffic: heardAt("10:15") }), ["10:15=1", "10:30=0", "10:45=0"]);
  assert.deepEqual(drawn("11:05", { traffic: heardAt("10:15") }).at(-1), "11:00=0");
  // A bucket is stamped at its end, so the first one of a silence from 09:00 is 09:15.
  assert.deepEqual(drawn("10:15", { traffic: heardAt("10:15"), silences: [silence("09:00", "10:00", true)] }), [
    "09:15=0",
    "09:30=0",
    "09:45=0",
    "10:00=0",
    "10:15=1",
  ]);
  // The API stamps the bucket still filling at now, off the grid.
  assert.deepEqual(drawn("10:22", { traffic: heardAt("10:00", "10:22") }), ["10:00=1", "10:15=0"]);
  // Nothing heard at all, and a range that starts inside the silence.
  assert.deepEqual(drawn("10:50", { range: "1h", window: "15m", silences: [silence("09:00", "10:00", false)] }), [
    "10:00=0",
    "10:15=0",
    "10:30=0",
    "10:45=0",
  ]);
  // No bucket ends in the future.
  assert.deepEqual(
    drawn("14:30", { window: "6h", traffic: heardAt("06:00"), silences: [silence("12:00", "14:00", true)] }),
    ["06:00=1", "12:00=0"],
  );
});

test("a 0 is a silence of this mesh, of every mesh, or of neither when it isn't one or the causes differ", () => {
  const silences = [silence("01:00", "02:00", true), silence("02:00", "03:00", false)];
  const traffic = [kind("TELEMETRY_APP", 1, [["2026-10-01T01:00:00Z", 1]])];
  const causes = (window: string) => {
    const stats = octoberStats("04:30", { window, traffic, silences });
    return [...trafficSilences(stackedTraffic(stats, 1), stats)].map(
      ([at, cause]) => `${new Date(at).toISOString().slice(11, 16)} ${cause}`,
    );
  };
  assert.deepEqual(causes("1h"), ["02:00 mesh", "03:00 unknown"]);
  assert.deepEqual(causes("4h"), []);

  const activity = (activity_window: string, gateways: Array<[string, number]>) => [
    ...activitySilences({
      activity_window,
      silences,
      activity: { nodes: [], gateways: gateways.map(([time, value]) => ({ time: `2026-10-01T${time}:00Z`, value })) },
    }).values(),
  ];
  assert.deepEqual(
    activity("1h", [
      ["01:00", 0],
      ["02:00", 0],
      ["03:00", 0],
    ]),
    ["mesh", "unknown"],
  );
  // Heard by a gateway, if only from rejected nodes.
  assert.deepEqual(activity("1h", [["01:00", 1]]), []);
  assert.deepEqual(activity("1d", [["00:00", 0]]), []);
  // The first daily bucket is stamped where the range starts and ends with its day.
  assert.deepEqual(activity("1d", [["02:00", 0]]), ["unknown"]);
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

test("SNR is rated against the lowest the modem preset decodes", () => {
  const longFast = snrLimit("LONG_FAST");
  const shortFast = snrLimit("SHORT_FAST");
  assert.deepEqual([longFast, shortFast, snrLimit(null), snrLimit("NEW_PRESET")], [-17.5, -7.5, -17.5, -17.5]);
  // The same SNR is a good link on LongFast and barely decodes on ShortFast.
  assert.deepEqual([snrGrade(-7.5, longFast), snrGrade(-7.5, shortFast)], ["good", "weak"]);
  assert.deepEqual([snrGrade(-12.5, longFast), snrGrade(-12.6, longFast)], ["fair", "weak"]);
  assert.deepEqual([snrStrength(-20, longFast), snrStrength(15, longFast)], [0, 1]);
});

test("an SNR axis keeps the good and weak lines in view", () => {
  assert.deepEqual(snrReach([4, 6], -17.5), { min: -15, max: 10 });
  assert.deepEqual(snrReach([-19], -17.5), { min: -20, max: -5 });
  assert.deepEqual(snrReach([], -10), { min: -10, max: 5 });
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

test("linkGraph marks a route's hops and adds those no link covers", () => {
  const graph = linkGraph(
    [
      { key: "1-2", a: 1, b: 2, snr: 3, samples: 1, sources: [], distanceKm: null, lastSeen: "" },
      { key: "2-3", a: 2, b: 3, snr: 1, samples: 1, sources: [], distanceKm: null, lastSeen: "" },
    ],
    [3, 2, 9],
  );
  assert.deepEqual(
    graph.nodes.map((n) => n.node),
    [1, 2, 3, 9],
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
