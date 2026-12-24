import sample from "@/data/sample/day.json";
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
