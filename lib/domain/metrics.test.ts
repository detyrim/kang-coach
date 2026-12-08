import { describe, expect, it } from "vitest";
import { fmt, summarize } from "./metrics";
import { tierLabel, tierOf } from "./tier";

describe("summarize", () => {
  it("leaves missing days out of the average and counts them", () => {
    expect(summarize([60, null, 50])).toEqual({ avg: 55, measuredDays: 2, missingDays: 1 });
  });
  it("is null when nothing was measured", () => {
    expect(summarize([null, null]).avg).toBeNull();
  });
});

describe("display and tiers", () => {
  it("shows missing as a dash", () => {
    expect(fmt(null, "ms")).toBe("—");
    expect(fmt(58, "ms")).toBe("58ms");
  });
  it("maps sources to tiers", () => {
    expect(tierOf("garmin_sensor")).toBe(3);
    expect(tierOf("self_report")).toBe(2);
    expect(tierLabel(2)).toBe("tier 2 · 인간확정");
  });
});
