import { describe, expect, it } from "vitest";
import { SAMPLE_DAY } from "@/lib/data/sampleDay";
import { coachDayBlock, duration, suggestReasons, toMin, totals, within, type DayLog } from "./daylog";

const at = (start: string) => SAMPLE_DAY.segments.findIndex((s) => s.kind === "move" && s.start === start);
const locked = (over: Partial<DayLog> = {}): DayLog => ({ ...SAMPLE_DAY, journal: "가벼웠다", ...over });

describe("sample day", () => {
  it("has no holes: each segment starts where the last one ended", () => {
    SAMPLE_DAY.segments.slice(1).forEach((s, i) => expect(s.start).toBe(SAMPLE_DAY.segments[i].end));
  });
  it("puts every memo and workout in exactly one segment", () => {
    const count = <T,>(items: T[], f: (x: T) => string) =>
      SAMPLE_DAY.segments.reduce((n, _, i) => n + within(SAMPLE_DAY, i, items, f).length, 0);
    expect(count(SAMPLE_DAY.memos, (m) => m.time)).toBe(SAMPLE_DAY.memos.length);
    expect(count(SAMPLE_DAY.workouts, (w) => w.start)).toBe(SAMPLE_DAY.workouts.length);
  });
});

describe("suggestReasons", () => {
  it("ranks a workout record plus a memo first and names both", () => {
    const [top] = suggestReasons(SAMPLE_DAY, at("17:30"));
    expect(top.reason).toBe("운동");
    expect(top.why).toEqual(["운동 기록 18:08", "메모 17:20"]);
  });
  it("uses a new memo right away", () => {
    const day = { ...SAMPLE_DAY, memos: [{ time: "19:05", text: "친구 만나러 간다" }] };
    expect(suggestReasons(day, at("19:00"))[0].reason).toBe("만남");
  });
  it("suggests nothing for a stay", () => {
    expect(suggestReasons(SAMPLE_DAY, 0)).toEqual([]);
  });
  it("never confirms a reason on its own", () => {
    expect(totals(SAMPLE_DAY).unpicked).toBe(totals(SAMPLE_DAY).moves);
  });
});

describe("coachDayBlock", () => {
  it("gives the coach nothing before the journal is locked", () => {
    expect(coachDayBlock(SAMPLE_DAY)).toBeNull();
  });
  it("leaves out place names", () => {
    const block = coachDayBlock(locked({ memos: [] }))!;
    for (const s of SAMPLE_DAY.segments) if (s.kind === "stay") expect(block).not.toContain(s.place);
  });
  it("leaves out memos that arrived after the lock", () => {
    const block = coachDayBlock(locked({ memos: [{ time: "12:31", text: "먼저" }, { time: "21:31", text: "나중", late: true }] }))!;
    expect(block).toContain("먼저");
    expect(block).not.toContain("나중");
  });
  it("says when a reason was not picked and when location is missing", () => {
    const block = coachDayBlock(locked({ reasons: { "08:10": "공부" } }))!;
    expect(block).toContain("08:10 지하철 35분 · 공부");
    expect(block).toContain("이유 안 고름");
    expect(block).toContain("위치 기록 없음 25분");
  });
});

it("formats time", () => {
  expect([duration(45), duration(60), duration(95)]).toEqual(["45분", "1시간", "1시간 35분"]);
  expect(toMin("21:30")).toBe(1290);
});
