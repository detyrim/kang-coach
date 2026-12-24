import { describe, expect, it } from "vitest";
import sample from "@/data/sample/journal.json";
import { aiInput, checkReply, confirmedRecord, decisionLines, pieces, type Journal } from "./journal";

const journal: Journal = sample.sections;
const result = checkReply(sample.aiReply, journal);

describe("aiInput", () => {
  it("never contains the gratitude section", () => {
    expect(aiInput(journal)).not.toContain(journal.gratitude);
    expect(aiInput(journal)).not.toContain("감사");
  });
  it("leaves out empty sections", () => {
    expect(aiInput({ exercise: " ", diet: "", gratitude: "고맙다", free: "좋다" })).toBe("[자유일기]\n좋다");
  });
});

describe("checkReply", () => {
  it("keeps only text that is in the journal, with its exact place", () => {
    expect(result.kept).toHaveLength(4);
    for (const q of result.kept) expect(journal[q.section].slice(q.start, q.end)).toBe(q.quote);
  });
  it("drops what the AI rephrased or made up", () => {
    expect(result.dropped).toEqual(["피로가 많이 쌓인 상태였다", "앞으로는 꾸준히 쉬기로 마음먹었다"]);
  });
  it("drops a quote that differs by one letter or space", () => {
    expect(checkReply({ meals: ["점심은  비빔밥", "점심은 비빔밥을"] }, journal).kept).toEqual([]);
  });
  it("can't quote gratitude even when the text matches", () => {
    expect(checkReply({ mood: [journal.gratitude] }, journal)).toEqual({ kept: [], dropped: [journal.gratitude] });
  });
  it("gives a repeated quote its own place, and drops the one too many", () => {
    const twice = { ...journal, free: "쉬자. 쉬자." };
    const r = checkReply({ changed_thoughts: ["쉬자", "쉬자", "쉬자"] }, twice);
    expect(r.kept.map((q) => q.start)).toEqual([0, 4]);
    expect(r.dropped).toEqual(["쉬자"]);
  });
  it("keeps a quote that includes the original line break", () => {
    const free = "첫 줄\n둘째 줄";
    expect(checkReply({ mood: [free] }, { ...journal, free }).kept[0]).toMatchObject({ quote: free, section: "free", start: 0 });
  });
  it("drops a quote that joins two sections, or two lines without the line break", () => {
    const joined = `${journal.exercise}\n${journal.diet}`;
    expect(checkReply({ training: [joined, "생각했다. - 결정"] }, journal)).toEqual({ kept: [], dropped: [joined, "생각했다. - 결정"] });
  });
  it("finds text that is also in gratitude only where the AI could read it", () => {
    const both = { ...journal, gratitude: "비가 왔다", free: "아침에 비가 왔다" };
    expect(checkReply({ mood: ["비가 왔다"] }, both).kept).toEqual([{ field: "mood", quote: "비가 왔다", section: "free", start: 4, end: 9 }]);
  });
  it("keeps nothing from an empty journal, and ignores empty quotes", () => {
    const none = { exercise: "", diet: "", gratitude: "", free: "" };
    expect(checkReply({ mood: ["", " ", "좋다"] }, none)).toEqual({ kept: [], dropped: ["좋다"] });
  });
  it("never changes the journal", () => {
    const frozen = Object.freeze({ ...journal });
    checkReply(sample.aiReply, frozen);
    expect(frozen).toEqual(sample.sections);
  });
  it("checks letters, not meaning: a wrong field passes, so a person must confirm", () => {
    const { kept } = checkReply({ mood: ["다리가 무거웠다"] }, journal);
    expect(kept).toHaveLength(1);
    expect(confirmedRecord(journal, kept, new Set()).mood).toEqual([]);
  });
  it("refuses a reply of the wrong shape whole", () => {
    for (const bad of [null, [], "글", { score: ["80"] }, { meals: "점심은 비빔밥" }, { meals: [1] }, { training: ["다리가 무거웠다"], mood: null }]) {
      expect(() => checkReply(bad, journal)).toThrow();
    }
  });
});

describe("decisionLines", () => {
  it("reads only lines that start with 결정:", () => {
    const free = "결정: 쉰다\n  - 결정：수영 등록\n결정 : 미룬다\n오늘 결정: 보류\n* 결정: 아니다\n결정:  ";
    expect(decisionLines(free)).toEqual(["쉰다", "수영 등록"]);
  });
});

describe("confirmedRecord", () => {
  it("holds nothing from the AI until a person confirms it", () => {
    expect(confirmedRecord(journal, result.kept, new Set())).toEqual({
      decisions: ["내일은 쉰다"], training: [], meals: [], mood: [], changed_thoughts: [],
    });
  });
  it("holds only the confirmed quotes", () => {
    expect(confirmedRecord(journal, result.kept, new Set([1]))).toEqual({
      decisions: ["내일은 쉰다"], training: [], meals: ["점심은 비빔밥"], mood: [], changed_thoughts: [],
    });
  });
});

it("splits text for highlighting without losing a letter", () => {
  const parts = pieces("abcdef", [{ start: 3, end: 5 }, { start: 1, end: 4 }]);
  expect(parts).toEqual([
    { text: "a", quoted: false }, { text: "bcd", quoted: true }, { text: "e", quoted: true }, { text: "f", quoted: false },
  ]);
});
