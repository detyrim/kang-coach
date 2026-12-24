import { describe, expect, it } from "vitest";
import { SAMPLE_DAY } from "@/lib/data/sampleDay";
import { SAMPLE_MAP } from "@/lib/data/sampleMap";
import { coachDayBlock, toMin } from "./daylog";
import { partOf, positionAt, segmentAt, trailAt } from "./daymap";

const pos = (t: string) => positionAt(SAMPLE_DAY, SAMPLE_MAP, toMin(t));

describe("day map", () => {
  it("measures progress along the line, not by point count", () => {
    expect(partOf([[0, 0], [10, 0], [10, 30]], 0.5).at(-1)).toEqual([10, 10]);
    expect(partOf([[0, 0], [10, 0]], 1).at(-1)).toEqual([10, 0]);
  });
  it("never shows where home is", () => {
    expect(pos("03:00")).toBeNull();
    expect(pos("20:30")).toBeNull();
    expect(SAMPLE_MAP.places.map((p) => p.name)).not.toContain("집");
  });
  it("shows no marker while location data is missing", () => {
    expect(segmentAt(SAMPLE_DAY, toMin("15:50")).kind).toBe("gap");
    expect(pos("15:50")).toBeNull();
  });
  it("stands at the place during a stay and ends each walk there", () => {
    const food = SAMPLE_MAP.places.find((p) => p.name === "식당")!.at;
    expect(pos("12:30")).toEqual(food);
    expect(SAMPLE_MAP.tracks.find((t) => t.to === "12:20")!.pts.at(-1)).toEqual(food);
  });
  it("keeps every track inside a move or a workout", () => {
    for (const t of SAMPLE_MAP.tracks) {
      const seg = segmentAt(SAMPLE_DAY, toMin(t.from));
      expect(toMin(t.to)).toBeLessThanOrEqual(toMin(seg.end));
      expect(seg.kind === "move" || t.by === "running").toBe(true);
    }
  });
  it("grows the trail over the day", () => {
    expect(trailAt(SAMPLE_MAP, toMin("08:00"))).toHaveLength(0);
    expect(trailAt(SAMPLE_MAP, toMin("21:30"))).toHaveLength(SAMPLE_MAP.tracks.length);
  });
  it("gives the coach no map data", () => {
    const block = coachDayBlock({ ...SAMPLE_DAY, journal: "끝" })!;
    expect(block).not.toMatch(/인하대|37\.\d|126\.\d/);
  });
});
