import type {
  DeviceRead,
  MeshHops,
  MeshSignalBucket,
  MeshSilence,
  MeshStatsResponse,
  NodeTrafficResponse,
  Point,
  RfLink,
  Traceroute,
} from "@mtt/contracts";
import { isValidLngLat } from "@mtt/domain/device/Coordinate";
import { DAY_MS, HOUR_MS } from "@mtt/domain/shared/duration";
import { deviceTitle, devicePosition } from "@/features/device/model";
import { parseWindowMs } from "@/lib/time";
import type { TimeRange } from "@/lib/time";

export const MESH_STATS_RANGES = ["1h", "24h", "7d", "30d"] as const;
export type MeshStatsRange = (typeof MESH_STATS_RANGES)[number];
export const RANGE_MS: Record<MeshStatsRange, number> = {
  "1h": HOUR_MS,
  "24h": DAY_MS,
  "7d": 7 * DAY_MS,
  "30d": 30 * DAY_MS,
};

export const CHANNEL_UTILIZATION = "device_metrics.channel_utilization";

/** The whole range the figures were asked for: a node's hourly ones start it, a mesh's end it as they are generated. */
export function statsTimeRange(
  stats: Pick<NodeTrafficResponse, "hourly_start" | "range"> & { generated_at?: string },
): TimeRange {
  const spanMs = parseWindowMs(stats.range) ?? 0;
  const start = stats.generated_at ? Date.parse(stats.generated_at) - spanMs : Date.parse(stats.hourly_start);
  return [start, start + spanMs];
}

/** The rows of a stacked traffic chart: one column per series key, 0 where a kind was not heard. */
export type StackedTraffic = {
  /** `name` is the portnum's Meshtastic name, or null for the summed rest. */
  series: Array<{ key: string; name: string | null }>;
  rows: Array<Record<string, string | number>>;
};

// A 30-day range at its 6h window is 120 buckets; this only guards a bad window.
const MAX_TRAFFIC_ROWS = 2000;
// The API takes a few minutes to write what it received, so the last ones are not a 0 yet.
const WRITE_DELAY_MS = 5 * 60_000;

type TrafficStats = Pick<MeshStatsResponse, "generated_at" | "range" | "silences" | "traffic" | "window">;

/**
 * The time of every whole bucket of a range, each at its end as the API stamps them: from the first one heard, or the
 * silence before it, up to now. A mesh never heard has none.
 */
function trafficGrid(heard: Array<number>, stats: TrafficStats, stepMs: number): Array<number> {
  const now = Date.parse(stats.generated_at);
  const starts = heard.slice(0, 1);
  const silence = stats.silences[0];
  if (silence) {
    // Silences are counted from the whole hour before the range.
    const from = Math.max(Date.parse(silence.start), now - (parseWindowMs(stats.range) ?? 0));
    starts.push((Math.floor(from / stepMs) + 1) * stepMs);
  }
  if (!starts.length) {
    return [];
  }
  const first = Math.ceil(Math.min(...starts) / stepMs);
  const last = Math.floor(Math.max(heard.at(-1) ?? 0, now - WRITE_DELAY_MS) / stepMs);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => (first + index) * stepMs);
}

/** Counts per bucket for the first `top` kinds, the rest summed as `other`; `times` picks the buckets to draw. */
function stackKinds(
  ranked: Array<{ name: string; points: Array<Point> }>,
  top: number,
  times: (heard: Array<number>) => Array<number>,
): StackedTraffic {
  const series: StackedTraffic["series"] = ranked
    .slice(0, top)
    .map((row, index) => ({ key: `s${index}`, name: row.name }));
  if (ranked.length > top) {
    series.push({ key: "other", name: null });
  }
  const byTime = new Map<number, Record<string, string | number>>();
  ranked.forEach((row, index) => {
    const key = series[Math.min(index, top)]!.key;
    for (const point of row.points) {
      const at = Date.parse(point.time);
      const bucket = byTime.get(at) ?? { time: point.time };
      bucket[key] = ((bucket[key] as number | undefined) ?? 0) + (typeof point.value === "number" ? point.value : 0);
      byTime.set(at, bucket);
    }
  });
  const rows = times([...byTime.keys()].sort((a, b) => a - b)).map((at) => {
    const bucket = byTime.get(at) ?? { time: new Date(at).toISOString() };
    for (const { key } of series) {
      bucket[key] ??= 0;
    }
    return bucket;
  });
  return { series, rows };
}

/**
 * Receptions per bucket for the `top` busiest payload kinds, the rest summed as `other`, oldest first.
 * The API omits the buckets nothing was heard in; they come back as 0, up to now.
 */
export function stackedTraffic(stats: TrafficStats, top: number): StackedTraffic {
  const ranked = [...stats.traffic].sort((a, b) => b.receptions - a.receptions);
  return stackKinds(ranked, top, (heard) => {
    const stepMs = parseWindowMs(stats.window);
    const grid = stepMs ? trafficGrid(heard, stats, stepMs) : heard;
    return grid.length < MAX_TRAFFIC_ROWS ? grid : heard;
  });
}

/** The buckets heard, with the empty ones between them that the API omits. */
function withEmptyBuckets(heard: Array<number>, window: string): Array<number> {
  const first = heard[0];
  const last = heard.at(-1);
  const stepMs = parseWindowMs(window);
  if (first === undefined || last === undefined || !stepMs || (last - first) / stepMs > MAX_TRAFFIC_ROWS) {
    return heard;
  }
  const times = new Set(heard);
  // The first bucket may be stamped at the start of the range, off the grid.
  for (let at = (Math.floor(first / stepMs) + 1) * stepMs; at < last; at += stepMs) {
    times.add(at);
  }
  return [...times].sort((a, b) => a - b);
}

/** A node's packets per bucket, stacked as in `stackedTraffic`, from the first bucket heard to the last. */
export function stackedPackets(
  { ports, window }: Pick<NodeTrafficResponse, "ports" | "window">,
  top: number,
): StackedTraffic {
  const ranked = [...ports].sort((a, b) => b.packets - a.packets);
  return stackKinds(ranked, top, (heard) => withEmptyBuckets(heard, window));
}

/**
 * The mean SNR per bucket at each of the `top` gateways that heard a node directly the most; `omitted` counts the rest.
 * A bucket a gateway heard nothing directly in is null, a gap in its line.
 */
export function gatewaySnr({ gateways, window }: Pick<NodeTrafficResponse, "gateways" | "window">, top: number) {
  const direct = gateways.filter((gateway) => gateway.snr.length);
  const lines = direct
    .sort((a, b) => b.direct_packets - a.direct_packets)
    .slice(0, top)
    .map((gateway, index) => ({
      key: `g${index}`,
      node: gateway.gateway_id,
      byTime: new Map(gateway.snr.map((point) => [Date.parse(point.time), point.value])),
    }));
  const heard = [...new Set(lines.flatMap(({ byTime }) => [...byTime.keys()]))].sort((a, b) => a - b);
  return {
    series: lines.map(({ key, node }) => ({ key, node })),
    rows: withEmptyBuckets(heard, window).map((at) => ({
      time: new Date(at).toISOString(),
      ...Object.fromEntries(lines.map(({ key, byTime }) => [key, byTime.get(at) ?? null])),
    })),
    omitted: direct.length - lines.length,
  };
}

export function receptionPoints(stats: TrafficStats): Array<Point> {
  return stackedTraffic(stats, 0).rows.map((row) => ({ time: String(row.time), value: row.other ?? 0 }));
}

/** Why nothing was heard: only this mesh went silent, or every mesh did, which can also be the server. */
type SilenceCause = "mesh" | "unknown";
/** By epoch ms of a chart's bucket. */
export type SilenceCauses = Map<number, SilenceCause>;

/** The cause that every silence between two times agrees on. */
function silenceCause(silences: Array<MeshSilence>, from: number, to: number): SilenceCause | null {
  const within = silences.filter((silence) => Date.parse(silence.start) < to && Date.parse(silence.stop) > from);
  const receiving = within[0]?.server_receiving;
  if (receiving === undefined || within.some((silence) => silence.server_receiving !== receiving)) {
    return null;
  }
  return receiving ? "mesh" : "unknown";
}

/** Causes for the zeros of `stackedTraffic`, whose buckets are stamped at their end. */
export function trafficSilences({ series, rows }: StackedTraffic, stats: TrafficStats): SilenceCauses {
  const stepMs = parseWindowMs(stats.window) ?? 0;
  const causes: SilenceCauses = new Map();
  for (const row of rows) {
    const at = Date.parse(String(row.time));
    const cause = silenceCause(stats.silences, at - stepMs, at);
    if (cause && series.every(({ key }) => row[key] === 0)) {
      causes.set(at, cause);
    }
  }
  return causes;
}

/**
 * Causes for the zeros of the active nodes, whose buckets are stamped at their start. Read from the gateways: with
 * only rejected nodes on air there are 0 active nodes, but the mesh was heard.
 */
export function activitySilences(
  stats: Pick<MeshStatsResponse, "activity" | "activity_window" | "silences">,
): SilenceCauses {
  const stepMs = parseWindowMs(stats.activity_window) ?? 1;
  const causes: SilenceCauses = new Map();
  for (const point of stats.activity.gateways) {
    const at = Date.parse(point.time);
    // The first bucket may be stamped inside itself, at the start of the range.
    const cause = silenceCause(stats.silences, at, (Math.floor(at / stepMs) + 1) * stepMs);
    if (cause && point.value === 0) {
      causes.set(at, cause);
    }
  }
  return causes;
}

export function silentHours(silences: Array<MeshSilence>): Record<SilenceCause, number> {
  const hours = { mesh: 0, unknown: 0 };
  for (const { start, stop, server_receiving } of silences) {
    hours[server_receiving ? "mesh" : "unknown"] += (Date.parse(stop) - Date.parse(start)) / HOUR_MS;
  }
  return hours;
}

/** Signal buckets from the weakest heard to the strongest, the empty `step`s between them as 0. */
export function fillSignalBuckets(buckets: Array<MeshSignalBucket>, step: number): Array<MeshSignalBucket> {
  const sorted = [...buckets].sort((a, b) => a.bucket - b.bucket);
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) {
    return [];
  }
  const heard = new Map(sorted.map((row) => [row.bucket.toFixed(2), row.receptions]));
  const steps = Math.round((last.bucket - first.bucket) / step);
  return Array.from({ length: steps + 1 }, (_, index) => {
    const bucket = first.bucket + index * step;
    return { bucket, receptions: heard.get(bucket.toFixed(2)) ?? 0 };
  });
}

/** Hop counts from direct to the farthest heard, missing ones as 0, unreported last. */
export function fillHops(hops: Array<MeshHops>): Array<MeshHops> {
  const known = new Map(hops.flatMap((row) => (row.hops == null ? [] : [[row.hops, row.packets] as const])));
  const farthest = Math.max(-1, ...known.keys());
  const filled = Array.from({ length: farthest + 1 }, (_, hops) => ({ hops, packets: known.get(hops) ?? 0 }));
  const unreported = hops.find((row) => row.hops == null);
  return unreported ? [...filled, unreported] : filled;
}

/** `TEXT_MESSAGE_APP` -> `text message`: Meshtastic's portnum name without the shouting. */
export function portnumLabel(name: string): string {
  return name.replace(/_APP$/, "").replaceAll("_", " ").toLowerCase();
}

function nodeHex(nodeId: number): string {
  return `!${nodeId.toString(16).padStart(8, "0")}`;
}

export function nodeLabel(device: DeviceRead | undefined, nodeId: number): string {
  return device ? deviceTitle(device) : nodeHex(nodeId);
}

export function trafficNodeLabel(
  entry: { node_id: number; device_uuid: string | null },
  devices: Map<string, DeviceRead>,
): string {
  return nodeLabel(entry.device_uuid ? devices.get(entry.device_uuid) : undefined, entry.node_id);
}

/** The links window that matches a stats range; links are only kept by the day. */
export const LINK_WINDOWS: Record<MeshStatsRange, "24h" | "7d" | "30d"> = {
  "1h": "24h",
  "24h": "24h",
  "7d": "7d",
  "30d": "30d",
};

/** Two nodes that hear each other, whichever way and by whatever source. */
export type LinkPair = {
  key: string;
  a: number;
  b: number;
  /** The best mean SNR among the pair's links, in dB. */
  snr: number;
  samples: number;
  sources: Array<RfLink["source"]>;
  distanceKm: number | null;
  lastSeen: string;
};

function absorb(
  entry: { sources: Array<RfLink["source"]>; distanceKm: number | null; lastSeen: string },
  link: RfLink,
): void {
  if (!entry.sources.includes(link.source)) {
    entry.sources.push(link.source);
  }
  entry.distanceKm ??= link.distance_km;
  if (Date.parse(link.last_seen) > Date.parse(entry.lastSeen)) {
    entry.lastSeen = link.last_seen;
  }
}

/** Merges directional links into one entry per pair of nodes, longest first. */
export function pairLinks(links: Array<RfLink>): Array<LinkPair> {
  const pairs = new Map<string, LinkPair>();
  for (const link of links) {
    const [a, b] = link.from_node < link.to_node ? [link.from_node, link.to_node] : [link.to_node, link.from_node];
    const key = `${a}-${b}`;
    const pair = pairs.get(key) ?? {
      key,
      a,
      b,
      snr: link.snr_mean,
      samples: 0,
      sources: [],
      distanceKm: link.distance_km,
      lastSeen: link.last_seen,
    };
    pair.snr = Math.max(pair.snr, link.snr_mean);
    pair.samples += link.samples;
    absorb(pair, link);
    pairs.set(key, pair);
  }
  return [...pairs.values()].sort((x, y) => (y.distanceKm ?? -1) - (x.distanceKm ?? -1) || y.samples - x.samples);
}

export function longestLink<T extends { distanceKm: number | null }>(
  items: Array<T>,
): (T & { distanceKm: number }) | null {
  let longest: (T & { distanceKm: number }) | null = null;
  for (const item of items) {
    if (item.distanceKm != null && (!longest || item.distanceKm > longest.distanceKm)) {
      longest = item as T & { distanceKm: number };
    }
  }
  return longest;
}

export type Neighbour = {
  node: number;
  /** SNR at which this device hears the neighbour, null if it never did. */
  hears: number | null;
  /** SNR at which the neighbour hears this device, null if it never did. */
  heardBy: number | null;
  sources: Array<RfLink["source"]>;
  distanceKm: number | null;
  lastSeen: string;
};

/** Every node on the other end of `node`'s links, both directions merged, strongest first. */
export function deviceNeighbours(links: Array<RfLink>, node: number): Array<Neighbour> {
  const best = (current: number | null, snr: number) => (current == null ? snr : Math.max(current, snr));
  const byNode = new Map<number, Neighbour>();
  for (const link of links) {
    const inbound = link.to_node === node;
    if (!inbound && link.from_node !== node) {
      continue;
    }
    const other = inbound ? link.from_node : link.to_node;
    const entry = byNode.get(other) ?? {
      node: other,
      hears: null,
      heardBy: null,
      sources: [],
      distanceKm: link.distance_km,
      lastSeen: link.last_seen,
    };
    if (inbound) {
      entry.hears = best(entry.hears, link.snr_mean);
    } else {
      entry.heardBy = best(entry.heardBy, link.snr_mean);
    }
    absorb(entry, link);
    byNode.set(other, entry);
  }
  const strongest = (n: Neighbour) => Math.max(n.hears ?? -Infinity, n.heardBy ?? -Infinity);
  return [...byNode.values()].sort((x, y) => strongest(y) - strongest(x));
}

/** The LoRa spreading factor of each Meshtastic modem preset, as the firmware sets it. */
const SPREADING_FACTOR: Record<string, number> = {
  VERY_LONG_SLOW: 12,
  LONG_SLOW: 12,
  LONG_MODERATE: 11,
  LONG_FAST: 11,
  LONG_TURBO: 11,
  MEDIUM_SLOW: 10,
  MEDIUM_FAST: 9,
  MEDIUM_TURBO: 9,
  SHORT_SLOW: 8,
  SHORT_FAST: 7,
  SHORT_TURBO: 7,
  LITE_SLOW: 10,
  LITE_FAST: 9,
  NARROW_SLOW: 8,
  NARROW_FAST: 7,
  TINY_SLOW: 8,
  TINY_FAST: 7,
};

/**
 * The lowest SNR in dB a preset still decodes: -7.5 at SF7 and 2.5 less per step, as Semtech gives it.
 * An unknown preset counts as LongFast, the firmware's default.
 */
export function snrLimit(preset: string | null): number {
  return -7.5 - 2.5 * ((SPREADING_FACTOR[preset ?? ""] ?? SPREADING_FACTOR.LONG_FAST!) - 7);
}

/** The SNR a good link starts at and the one a weak link stays below: 10 dB over the limit is the usual LoRa margin. */
export function snrBands(limit: number): { good: number; weak: number } {
  return { good: limit + 10, weak: limit + 5 };
}

/** 0 for a link at the edge of decoding to 1 for a strong one (+10 dB). */
export function snrStrength(snr: number, limit: number): number {
  return Math.min(1, Math.max(0, (snr - limit) / (10 - limit)));
}

export type SnrGrade = "good" | "fair" | "weak";

export function snrGrade(snr: number, limit: number): SnrGrade {
  const { good, weak } = snrBands(limit);
  return snr >= good ? "good" : snr < weak ? "weak" : "fair";
}

/** Where an SNR axis runs, in steps of 5 dB: over the values, with both bands' lines always in view. */
export function snrReach(values: Array<number>, limit: number): { min: number; max: number } {
  const { good, weak } = snrBands(limit);
  return {
    min: 5 * Math.floor((Math.min(weak, ...values) - 1) / 5),
    max: 5 * Math.ceil((Math.max(good, ...values) + 1) / 5),
  };
}

/** Packets per hour a device owes: one per interval of each variant it reports. Null when an interval is unknown. */
export function expectedPerHour(intervalsSeconds: Array<number | null | undefined>): number | null {
  if (!intervalsSeconds.length || intervalsSeconds.some((s) => !s)) {
    return null;
  }
  return intervalsSeconds.reduce<number>((sum, s) => sum + 3600 / s!, 0);
}

/** The worst-heard hop of a traceroute on its way to the target, or null when no hop has an SNR. */
export function weakestHop(
  traceroute: Pick<Traceroute, "origin" | "target" | "towards" | "snr_towards">,
): { from: number; to: number; snr: number } | null {
  let weakest: { from: number; to: number; snr: number } | null = null;
  traceroute.snr_towards.forEach((snr, index) => {
    if (snr == null || (weakest && weakest.snr <= snr)) {
      return;
    }
    const from = traceroute.towards[index] ?? traceroute.origin;
    weakest = { from, to: traceroute.towards[index + 1] ?? traceroute.target, snr };
  });
  return weakest;
}

/** The firmware's broadcast number, written into a traceroute for a hop that didn't say who it was. */
export const UNKNOWN_NODE = 0xff_ff_ff_ff;

type TracerouteSummary = {
  total: number;
  complete: number;
  /** Hops of the middle complete route, or null when none completed. */
  medianHops: number | null;
  /** The nodes relaying the most routes, busiest first; each route counts a node once. */
  relays: Array<{ node: number; routes: number }>;
};

/** The nodes a route went through between its origin and target; a route that got no reply ends where it was last heard. */
export function tracerouteRelays(t: Pick<Traceroute, "towards" | "target" | "complete">): Array<number> {
  return t.towards.slice(1, t.complete ? -1 : undefined).filter((node) => node !== t.target);
}

export function tracerouteSummary(traceroutes: Array<Traceroute>, top = 3): TracerouteSummary {
  const hops = traceroutes
    .filter((t) => t.complete)
    .map((t) => tracerouteRelays(t).length)
    .sort((a, b) => a - b);
  const routes = new Map<number, number>();
  for (const t of traceroutes) {
    const relays = new Set([...t.towards, ...t.back]);
    relays.delete(t.origin);
    relays.delete(t.target);
    relays.delete(UNKNOWN_NODE);
    for (const node of relays) {
      routes.set(node, (routes.get(node) ?? 0) + 1);
    }
  }
  return {
    total: traceroutes.length,
    complete: hops.length,
    medianHops: hops.length ? hops[Math.floor(hops.length / 2)]! : null,
    relays: [...routes]
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([node, count]) => ({ node, routes: count })),
  };
}

/** [longitude, latitude] of each device with a position, by node number. */
export function nodePositions(devices: Array<DeviceRead>): Map<number, [number, number]> {
  const positions = new Map<number, [number, number]>();
  for (const device of devices) {
    const position = devicePosition(device);
    if (position) {
      positions.set(device.node_id, position);
    }
  }
  return positions;
}

export function routeCoordinates(
  nodes: Array<number>,
  positions: Map<number, [number, number]>,
): Array<[number, number]> {
  return nodes.flatMap((node) => {
    const position = positions.get(node);
    return position ? [position] : [];
  });
}

export function newDevices(devices: Array<DeviceRead>, spanMs: number, now: number): number {
  return devices.filter((device) => now - Date.parse(device.discovered_at ?? device.created_at) <= spanMs).length;
}

/** Area in km² of the convex hull around [longitude, latitude] points, or null for fewer than three. */
export function hullAreaKm2(points: Array<[number, number]>): number | null {
  if (points.length < 3) {
    return null;
  }
  // Equirectangular around the centroid: plenty accurate at mesh scale.
  const lat0 = (points.reduce((sum, [, lat]) => sum + lat, 0) / points.length) * (Math.PI / 180);
  const kmPerDegree = 111.32;
  const flat = points.map(([lon, lat]) => [lon * kmPerDegree * Math.cos(lat0), lat * kmPerDegree] as [number, number]);
  flat.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (pts: Array<[number, number]>) => {
    const out: Array<[number, number]> = [];
    for (const p of pts) {
      while (out.length >= 2 && cross(out.at(-2)!, out.at(-1)!, p) <= 0) {
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  const hull = [...half(flat), ...half([...flat].reverse())];
  if (hull.length < 3) {
    return null;
  }
  let twice = 0;
  for (let i = 0; i < hull.length; i++) {
    const [x1, y1] = hull[i]!;
    const [x2, y2] = hull[(i + 1) % hull.length]!;
    twice += x1 * y2 - x2 * y1;
  }
  return Math.abs(twice) / 2;
}

/** Candidates for a relay byte that were heard directly by the gateway, so most likely the relay. */
export function confirmedRelays(candidates: Array<number>, gatewayId: number, links: Array<RfLink>): Set<number> {
  const heard = new Set(links.filter((l) => l.to_node === gatewayId).map((l) => l.from_node));
  return new Set(candidates.filter((node) => heard.has(node)));
}

/**
 * A position history as [longitude, latitude] pairs in time order, from its two channels.
 * Repeats in a row are dropped: a packet heard by several gateways is stored once per gateway.
 */
export function positionTrack(latitudes: Array<Point>, longitudes: Array<Point>): Array<[number, number]> {
  const lon = new Map(longitudes.map((p) => [p.time, p.value]));
  const ordered = latitudes
    .flatMap((p) => {
      const lng = lon.get(p.time);
      return typeof p.value === "number" && typeof lng === "number" && isValidLngLat(lng, p.value)
        ? [{ time: p.time, at: [lng, p.value] as [number, number] }]
        : [];
    })
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  return ordered
    .filter((p, i) => i === 0 || p.at[0] !== ordered[i - 1]!.at[0] || p.at[1] !== ordered[i - 1]!.at[1])
    .map((p) => p.at);
}

/** Nodes and edges for a graph of every link pair, positioned or not, marking the hops of `route`. */
export function linkGraph(
  pairs: Array<LinkPair>,
  route: Array<number> = [],
): {
  nodes: Array<{ node: number; onRoute: boolean }>;
  edges: Array<{ a: number; b: number; snr: number | null; onRoute: boolean }>;
} {
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const hops = new Map<string, [number, number]>();
  route.forEach((node, i) => {
    const previous = route[i - 1];
    if (previous !== undefined && previous !== node) {
      hops.set(key(previous, node), [previous, node]);
    }
  });
  const nodes = new Set<number>(route);
  const edges = pairs.map(({ a, b, snr }): { a: number; b: number; snr: number | null; onRoute: boolean } => {
    nodes.add(a);
    nodes.add(b);
    const onRoute = hops.delete(key(a, b));
    return { a, b, snr, onRoute };
  });
  // Hops no link pair covers, such as a traceroute older than the range, are still drawn.
  for (const [a, b] of hops.values()) {
    edges.push({ a, b, snr: null, onRoute: true });
  }
  const onRoute = new Set(route);
  return {
    nodes: [...nodes].sort((x, y) => x - y).map((node) => ({ node, onRoute: onRoute.has(node) })),
    edges,
  };
}
