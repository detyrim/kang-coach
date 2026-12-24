import sample from "@/data/sample/day.json";
import en from "@/data/sample/day.en.json";
import type { Lang } from "@/lib/lang";
import type { DayLog, Segment } from "@/lib/domain/daylog";

/** One fictional day. Generic place names only — no map, no coordinates. */
export const SAMPLE_DAY: DayLog = {
  date: sample.date,
  segments: sample.segments as Segment[],
  workouts: sample.workouts,
  memos: sample.memos,
  reasons: {},
  journal: null,
};
export const SAMPLE_NOW = sample.now;
export const SAMPLE_JOURNAL_DRAFT = sample.journalDraft;

/** The same day with its words in English. Times, moves and kinds stay as they are. */
const SAMPLE_DAY_EN: DayLog = {
  ...SAMPLE_DAY,
  segments: SAMPLE_DAY.segments.map((s) => (s.kind === "stay" ? { ...s, place: toEn(en.places, s.place) } : s)),
  workouts: SAMPLE_DAY.workouts.map((w) => ({ ...w, name: toEn(en.workouts, w.name) })),
  memos: SAMPLE_DAY.memos.map((m, i) => ({ ...m, text: en.memos[i] })),
};

/** Look a word up. A missing word is an error, not a silent mix of languages. */
export function toEn(words: Record<string, string>, ko: string): string {
  if (!(ko in words)) throw new Error("sample word has no English");
  return words[ko];
}

export const sampleDay = (lang: Lang) => (lang === "ko" ? SAMPLE_DAY : SAMPLE_DAY_EN);
export const sampleDraft = (lang: Lang) => (lang === "ko" ? SAMPLE_JOURNAL_DRAFT : en.journalDraft);
