// Generates data/sample/map.json — a small base map plus FICTIONAL routes (지어낸 이동).
// Streets come from OpenStreetMap (© OpenStreetMap contributors, ODbL).
// The person, times and stops are made up. Home is left off the map on purpose.
//
// Run: node scripts/make-map.mjs <overpass.json>
// where the input is an Overpass "out geom" result for the area below.
import { readFileSync, writeFileSync } from "node:fs";

const BOX = { south: 37.4432, north: 37.456, west: 126.6385, east: 126.6605 };
const W = 1000;
const kx = Math.cos((37.45 * Math.PI) / 180);
const S = W / ((BOX.east - BOX.west) * kx);
const H = Math.round((BOX.north - BOX.south) * S);
const xy = (p) => [(p.lon - BOX.west) * kx * S, (BOX.north - p.lat) * S];
const METERS = 111_320 / S; // meters per map unit

const els = JSON.parse(readFileSync(process.argv[2], "utf8")).elements.filter((e) => e.type === "way");
const inside = ([x, y]) => x >= -20 && x <= W + 20 && y >= -20 && y <= H + 20;
const path = (ways, close) =>
  ways
    .map((w) => w.geometry.map(xy))
    .filter((pts) => pts.some(inside))
    .map((pts) => {
      const out = pts.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).filter((s, i, a) => s !== a[i - 1]);
      return out.length > 1 ? `M${out.join("L")}${close ? "Z" : ""}` : "";
    })
    .join("");
const tag = (k, re) => els.filter((e) => re.test(e.tags?.[k] ?? ""));

const layers = {
  parks: path(tag("leisure", /^(park|garden|pitch)$/), true),
  campus: path(tag("amenity", /^university$/), true),
  water: path(tag("natural", /^water$/), true),
  buildings: path(tag("building", /./), true),
  minor: path(tag("highway", /^(service|footway|path|pedestrian|steps|living_street|track)$/)),
  streets: path(tag("highway", /^(residential|unclassified|tertiary|tertiary_link)$/)),
  major: path(tag("highway", /^(secondary|secondary_link|primary|trunk|trunk_link)$/)),
  rail: path(tag("railway", /^(rail|subway)$/)),
};

// Shortest walk along the streets.
const key = (p) => `${p.lat},${p.lon}`;
const nodes = new Map();
const link = (a, b) => {
  const [x1, y1] = xy(a);
  const [x2, y2] = xy(b);
  const d = Math.hypot(x1 - x2, y1 - y2);
  for (const [p, q] of [[a, b], [b, a]]) {
    if (!nodes.has(key(p))) nodes.set(key(p), { at: xy(p), next: [] });
    nodes.get(key(p)).next.push([key(q), d]);
  }
};
for (const w of tag("highway", /./)) {
  if (/^(motorway|construction)/.test(w.tags.highway)) continue;
  w.geometry.slice(1).forEach((p, i) => link(w.geometry[i], p));
}
// Keep only the largest connected piece so every stop can be reached.
const seen = new Set();
let main = [];
for (const start of nodes.keys()) {
  if (seen.has(start)) continue;
  const group = [start];
  seen.add(start);
  for (const k of group) for (const [n] of nodes.get(k).next) if (!seen.has(n)) seen.add(n), group.push(n);
  if (group.length > main.length) main = group;
}
const nearest = ([x, y]) =>
  main.reduce((best, k) => {
    const [a, b] = nodes.get(k).at;
    const d = Math.hypot(a - x, b - y);
    return d < best.d ? { k, d } : best;
  }, { k: "", d: Infinity }).k;

function walk(from, to) {
  const a = nearest(from);
  const b = nearest(to);
  const dist = new Map([[a, 0]]);
  const prev = new Map();
  const open = new Set([a]);
  while (open.size) {
    let u = null;
    for (const k of open) if (u === null || dist.get(k) < dist.get(u)) u = k;
    if (u === b) break;
    open.delete(u);
    for (const [n, d] of nodes.get(u).next) {
      const nd = dist.get(u) + d;
      if (nd < (dist.get(n) ?? Infinity)) dist.set(n, nd), prev.set(n, u), open.add(n);
    }
  }
  if (!dist.has(b)) throw new Error("no path");
  const pts = [];
  for (let k = b; k; k = prev.get(k)) pts.unshift(nodes.get(k).at);
  return [from, ...pts, to];
}

const at = (lat, lon) => xy({ lat, lon });
const stops = {
  station: at(37.44825, 126.64978),
  school: at(37.4497, 126.654),
  food: at(37.45145, 126.6583),
  library: at(37.44929, 126.6525),
  park: at(37.45, 126.642),
};

// The train enters and leaves at the map's edge.
const rail = tag("railway", /^rail$/)[0].geometry.map(xy);
const near = rail.reduce((b, p, i) => (Math.hypot(p[0] - stops.station[0], p[1] - stops.station[1]) < b.d ? { i, d: Math.hypot(p[0] - stops.station[0], p[1] - stops.station[1]) } : b), { i: 0, d: Infinity }).i;
const south = rail[0][1] > rail.at(-1)[1] ? rail.slice(0, near + 1).reverse() : rail.slice(near);
const cut = south.findIndex(([, y]) => y > H + 10);
const out = [stops.station, ...south.slice(0, cut + 1)];

// Laps inside the park outline.
const park = els.find((e) => e.tags?.name === "용정근린공원").geometry.map(xy);
const c = park.reduce((s, p) => [s[0] + p[0] / park.length, s[1] + p[1] / park.length], [0, 0]);
const lap = park.map(([x, y]) => [c[0] + (x - c[0]) * 0.8, c[1] + (y - c[1]) * 0.8]);
stops.park = lap[0];

const round = (pts) => pts.map(([x, y]) => [Math.round(x), Math.round(y)]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
const tracks = [
  { from: "08:36", to: "08:38", by: "subway", pts: [...out].reverse() },
  { from: "08:38", to: "08:45", by: "walking", pts: walk(stops.station, stops.school) },
  { from: "12:10", to: "12:20", by: "walking", pts: walk(stops.school, stops.food) },
  { from: "13:05", to: "13:15", by: "walking", pts: walk(stops.food, stops.library) },
  { from: "17:30", to: "18:00", by: "walking", pts: walk(stops.library, stops.park) },
  { from: "18:08", to: "18:53", by: "running", pts: [...lap, ...Array.from({ length: 7 }, () => lap.slice(1)).flat()] },
  { from: "19:00", to: "19:22", by: "walking", pts: walk(stops.park, stops.station) },
  { from: "19:22", to: "19:24", by: "subway", pts: out },
].map((t) => ({ ...t, pts: round(t.pts) }));

for (const t of tracks) {
  const m = t.pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - t.pts[i][0], p[1] - t.pts[i][1]), 0) * METERS;
  console.log(t.from, t.by, `${Math.round(m)} m`);
}

const [sx, sy] = stops.station.map(Math.round);
writeFileSync(
  new URL("../data/sample/map.json", import.meta.url),
  JSON.stringify({
    _notice: "바탕 길은 OpenStreetMap(© OpenStreetMap contributors, ODbL). 이동 경로·시각·머문 곳은 지어낸 값(FICTIONAL ROUTES).",
    width: W,
    height: H,
    layers,
    places: [
      { name: "학교", at: stops.school.map(Math.round) },
      { name: "식당", at: stops.food.map(Math.round) },
      { name: "도서관", at: stops.library.map(Math.round) },
      { name: "공원", at: stops.park.map(Math.round) },
    ],
    station: { name: "인하대역", at: [sx, sy] },
    tracks,
  }) + "\n",
);
