import { describe, expect, it } from "vitest";
import { allDays, dayRange, SAMPLE_TODAY } from "@/lib/data/sample";
import { buildCoachContext, demoReply } from "./coach";
import { buildSnapshot } from "./dashboard";

const snap = buildSnapshot(allDays(), dayRange, SAMPLE_TODAY);

describe("coach (sample data)", () => {
  it("context names tiers and today's values", () => {
    const ctx = buildCoachContext(snap);
    expect(ctx).toContain("tier 3");
    expect(ctx).toContain("HRV 58ms");
    expect(ctx).toContain("tier 2");
  });
  it("reply cites evidence from both tiers", () => {
    const r = demoReply("계획대로 템포런 해도 될까?", snap);
    expect(r.text).toContain("HRV 58ms");
    expect(r.text).toContain("코치 의견");
    expect(r.evidence.some((e) => e.tier === 3)).toBe(true);
    expect(r.evidence.some((e) => e.tier === 2)).toBe(true);
  });
  it("does not guess when today has no sensor record", () => {
    const empty = { ...snap, sensor: null };
    expect(demoReply("오늘 어때?", empty).evidence).toEqual([]);
  });
});

describe("dashboard snapshot", () => {
  it("'7일 전' point is exactly 7 days before today", () => {
    const week = snap.training.enduranceWeek;
    expect(week).toHaveLength(8);
    expect(week[0].date).toBe("2026-12-01");
    expect(week.at(-1)?.date).toBe(SAMPLE_TODAY);
  });
});
