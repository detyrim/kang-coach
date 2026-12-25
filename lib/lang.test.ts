import { describe, expect, it } from "vitest";
import journalEn from "@/data/sample/journal.en.json";
import journalKo from "@/data/sample/journal.json";
import { sampleDay, sampleDraft } from "@/lib/data/sampleDay";
import { sampleMap } from "@/lib/data/sampleMap";
import { buildCoachContext, COACH_RULES_EN, demoReply, replyBadge } from "@/lib/domain/coach";
import { coachDayBlock, duration, suggestReasons } from "@/lib/domain/daylog";
import { positionAt } from "@/lib/domain/daymap";
import { aiInput, checkReply, decisionLines } from "@/lib/domain/journal";
import { demoHref, parseLang } from "@/lib/lang";
import { grokRequestBody } from "@/lib/server/grok";
import { sampleSnapshot } from "@/lib/snapshot";
import { POST } from "@/app/api/coach/route";

const HANGUL = /[가-힣]/;
const en = sampleDay("en");
const ko = sampleDay("ko");
const Q = "I did intervals yesterday and my legs feel heavy. Should I still do my tempo run?";
const Q_KO = "어제 인터벌 했더니 오늘 다리가 좀 무거워. 계획대로 템포런 해도 될까?";

it("opens in English unless Korean was chosen", () => {
  expect([undefined, "", "fr", "en", "ko"].map(parseLang)).toEqual(["en", "en", "en", "en", "ko"]);
});

it("links to the same page in the other language", () => {
  expect(demoHref("/kang-coach", "ko", "/record/journal/")).toBe("/kang-coach/ko/record/journal/");
  expect(demoHref("/kang-coach", "en", "/coach/")).toBe("/kang-coach/coach/");
});

describe("English has no Korean left in it", () => {
  it("in the sample day, the map and the text the coach gets", () => {
    const { places, station } = sampleMap("en");
    const block = coachDayBlock({ ...en, journal: sampleDraft("en"), reasons: { "08:10": "공부" } }, "en")!;
    expect(block).toContain("08:10 Subway 35 min · Study");
    expect(block).toContain("no location data 25 min");
    for (const x of [en, places, station, block]) expect(JSON.stringify(x)).not.toMatch(HANGUL);
  });
  it("in the coach's rules, block, answers and badges", () => {
    const snap = sampleSnapshot("en");
    const body = grokRequestBody(Q, snap, "m", "en");
    expect(body.instructions).toBe(COACH_RULES_EN);
    for (const x of [body, buildCoachContext(snap, "en"), demoReply(Q, snap, "en"), demoReply("How am I?", { ...snap, sensor: null }, "en")])
      expect(JSON.stringify(x)).not.toMatch(HANGUL);
    expect(replyBadge({ text: "", evidence: [], source: "demo" }, "en")).toBe("Demo answer");
  });
  it("in the journal sample", () => {
    expect(JSON.stringify(journalEn)).not.toMatch(HANGUL);
    expect(aiInput(journalEn.sections, "en")).not.toMatch(HANGUL);
  });
});

describe("both languages follow the same rules", () => {
  it("suggest the same reasons for every move", () => {
    en.segments.forEach((_, i) =>
      expect(suggestReasons(en, i, "en").map((s) => s.reason)).toEqual(suggestReasons(ko, i).map((s) => s.reason)),
    );
  });
  it("put the marker in the same place all day", () => {
    for (let m = 0; m < 24 * 60; m += 5) expect(positionAt(en, sampleMap("en"), m)).toEqual(positionAt(ko, sampleMap("ko"), m));
  });
  it("give the same kind of advice from the same number of facts", () => {
    const a = demoReply(Q, sampleSnapshot("en"), "en");
    const b = demoReply(Q_KO, sampleSnapshot("ko"), "ko");
    expect(a.evidence.map((e) => e.tier)).toEqual(b.evidence.map((e) => e.tier));
    expect(a.text.split("\n").length).toBe(b.text.split("\n").length);
    expect(a.text).toContain("Coach's view");
  });
  it("keep and drop the same number of quotes, and find the decision", () => {
    const a = checkReply(journalEn.aiReply, journalEn.sections);
    const b = checkReply(journalKo.aiReply, journalKo.sections);
    expect(a.kept.map((q) => [q.field, q.section])).toEqual(b.kept.map((q) => [q.field, q.section]));
    expect(a.dropped).toHaveLength(b.dropped.length);
    expect(decisionLines(journalEn.sections.free)).toEqual(["rest tomorrow"]);
  });
});

describe("the same words mean the same thing in both languages", () => {
  // No tiredness in the journal, normal load and HRV: only the question can change the advice.
  const base = sampleSnapshot("en");
  const calm = {
    ...base,
    journal: [],
    training: { ...base.training, enduranceWeek: base.training.enduranceWeek.map((d) => ({ ...d, tsb: 0 })) },
  };
  const kind = (q: string, lang: "en" | "ko") => {
    const text = demoReply(q, calm, lang).text;
    if (/주 세트|main set/.test(text)) return "less volume";
    if (/가볍게|keep today light/.test(text)) return "light day";
    if (/계획대로|your plan looks fine/.test(text)) return "as planned";
    return /평소 흐름|as usual looks fine/.test(text) ? "as usual" : text;
  };
  it.each([
    ["오늘 운동 어때?", "How about training today?", "as usual"],
    ["고강도 운동 해도 될까?", "Can I do a high-intensity workout?", "as planned"],
    ["세게 달려도 될까?", "Can I run hard?", "as planned"],
    ["피곤한데 운동할까?", "I'm fatigued. Should I train?", "light day"],
    ["다리가 아프다", "My legs are aching", "light day"],
    ["피곤한데 인터벌 할까?", "I'm tired. Should I do intervals?", "less volume"],
  ])("coach: %s / %s", (koQ, enQ, want) => {
    expect([kind(koQ, "ko"), kind(enQ, "en")]).toEqual([want, want]);
  });
  it.each([
    ["달리기", "Running"],
    ["수영하러 간다", "Going swimming"],
    ["친구 만나러 간다", "Meeting a friend"],
    ["회의 있음", "Team meeting"],
    ["시험 공부", "Studying for exams"],
    ["저녁 먹자", "Time for dinner"],
    ["좀 쉬자", "Resting a bit"],
    ["아무 말", "Nothing much"],
  ])("memo: %s / %s", (koText, enText) => {
    const last = ko.segments.length - 2;
    const why = (day: typeof ko, text: string) => suggestReasons({ ...day, memos: [{ time: "21:30", text }] }, last).map((s) => s.reason);
    expect(why(en, enText)).toEqual(why(ko, koText));
  });
});

describe("English keeps the limits on what an AI may read", () => {
  it("gives nothing before the lock", () => expect(coachDayBlock(en, "en")).toBeNull());
  it("leaves out place names and late memos", () => {
    const block = coachDayBlock({ ...en, journal: "Fine", memos: [{ time: "12:31", text: "early" }, { time: "21:31", text: "too late", late: true }] }, "en")!;
    for (const s of en.segments) if (s.kind === "stay") expect(block).not.toContain(s.place);
    expect(block).toContain("early");
    expect(block).not.toContain("too late");
  });
  it("never sends gratitude, and drops a quote from it", () => {
    const { gratitude } = journalEn.sections;
    expect(aiInput(journalEn.sections, "en")).not.toContain(gratitude);
    expect(checkReply({ mood: [gratitude] }, journalEn.sections)).toEqual({ kept: [], dropped: [gratitude] });
  });
});

it("the coach route answers in the language it is asked for", async () => {
  const saved = process.env.XAI_API_KEY;
  delete process.env.XAI_API_KEY;
  try {
    const res = await POST(new Request("http://localhost/api/coach", { method: "POST", body: JSON.stringify({ message: Q, lang: "en" }) }));
    expect(await res.json()).toEqual({ ...demoReply(Q, sampleSnapshot("en"), "en"), source: "demo" });
  } finally {
    if (saved !== undefined) process.env.XAI_API_KEY = saved;
  }
});

it("formats time in English", () => {
  expect([0, 45, 60, 95].map((m) => duration(m, "en"))).toEqual(["0 min", "45 min", "1 h", "1 h 35 min"]);
});
