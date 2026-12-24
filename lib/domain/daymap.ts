// Where the marker is at a given minute of the day.
// null means "not on this map": outside the area, or no location data.
// The marker is never placed by guessing.

import { toMin, type DayLog, type Segment } from "./daylog";

export type Point = [number, number];

export interface Track {
  from: string;
  to: string;
  by: string;
  pts: Point[];
}

export interface DayMapData {
  width: number;
  height: number;
  layers: Record<string, string>;
  places: { name: string; at: Point }[];
  station: { name: string; at: Point };
  tracks: Track[];
}

/** The part of a line already covered, 0 ≤ share ≤ 1. The last point is the marker. */
export function partOf(pts: Point[], share: number): Point[] {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = len.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, share));
  const out: Point[] = [pts[0]];
  for (let i = 0; i < len.length; i++) {
    if (left >= len[i]) {
      out.push(pts[i + 1]);
      left -= len[i];
      continue;
    }
    if (left > 0) {
      const k = left / len[i];
      out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]);
    }
    break;
  }
  return out;
}

export function segmentAt(day: DayLog, minute: number): Segment {
  return day.segments.find((s) => minute < toMin(s.end)) ?? day.segments[day.segments.length - 1];
}

const share = (t: Track, minute: number) => (minute - toMin(t.from)) / (toMin(t.to) - toMin(t.from));

export function trackAt(map: DayMapData, minute: number): Track | undefined {
  return map.tracks.find((t) => minute >= toMin(t.from) && minute < toMin(t.to));
}

export function positionAt(day: DayLog, map: DayMapData, minute: number): Point | null {
  const track = trackAt(map, minute);
  if (track) return partOf(track.pts, share(track, minute)).at(-1)!;
  const seg = segmentAt(day, minute);
  if (seg.kind !== "stay") return null;
  return map.places.find((p) => p.name === seg.place)?.at ?? null;
}

/** Lines covered so far. */
export function trailAt(map: DayMapData, minute: number): Point[][] {
  return map.tracks.filter((t) => minute > toMin(t.from)).map((t) => partOf(t.pts, share(t, minute)));
}
