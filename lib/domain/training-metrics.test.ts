import { describe, expect, it } from "vitest";
import {
  dailyLoad,
  enduranceCtlAtlTsb,
  garminLoad,
  sessionSrpe,
} from "./training-metrics";
import type { ActivitySummary } from "./types";

const act = (id: string, type: string, load: number | null): ActivitySummary => ({
  activityId: id,
  activityType: type,
  durationSec: 3600,
  distanceM: null,
  avgHr: null,
  teAerobic: null,
  activityTrainingLoad: load,
});

describe("garminLoad", () => {
  it("sums all sports and lists its basis", () => {
    const r = garminLoad([act("a", "running", 100), act("b", "strength_training", 50)]);
    expect(r).toEqual({ value: 150, source: "garmin_sensor", basis: ["a", "b"] });
  });
  it("returns null, not 0, when no load exists", () => {
    expect(garminLoad([act("a", "running", null)]).value).toBeNull();
    expect(garminLoad([]).value).toBeNull();
  });
});

describe("enduranceCtlAtlTsb", () => {
  it("ignores strength sessions", () => {
    const [d] = enduranceCtlAtlTsb([
      { date: "2026-01-01", activities: [act("a", "strength_training", 200)] },
    ]);
    expect(d.ctl).toBe(0);
  });
  it("uses EWMA with lambda 2/(N+1)", () => {
    const out = enduranceCtlAtlTsb([
      { date: "2026-01-01", activities: [act("a", "running", 100)] },
      { date: "2026-01-02", activities: [] },
    ]);
    expect(out[1].ctl).toBeCloseTo(100 - (2 / 43) * 100, 2);
    expect(out[1].atl).toBeCloseTo(100 - (2 / 8) * 100, 2);
    expect(out[1].tsb).toBeCloseTo((out[1].ctl ?? 0) - (out[1].atl ?? 0), 1);
  });
});

describe("self-report load", () => {
  it("sRPE is null when RPE is missing", () => {
    expect(sessionSrpe(null, 60, "2026-01-01").value).toBeNull();
    expect(sessionSrpe(6, 50, "2026-01-01").value).toBe(300);
  });
  it("refuses to merge sensor and self-report values", () => {
    expect(() =>
      dailyLoad([
        sessionSrpe(6, 50, "2026-01-01"),
        garminLoad([act("a", "running", 100)]),
      ]),
    ).toThrow(/합칠 수 없습니다/);
  });
});
