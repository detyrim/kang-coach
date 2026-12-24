import en from "@/data/sample/day.en.json";
import { allDays, dayRange, SAMPLE_TODAY } from "@/lib/data/sample";
import { buildSnapshot } from "@/lib/domain/dashboard";
import type { Lang } from "@/lib/lang";

/** Today's snapshot from the fictional sample data. */
export function sampleSnapshot(lang: Lang = "ko") {
  const snap = buildSnapshot(allDays(), dayRange, SAMPLE_TODAY);
  if (lang === "ko") return snap;
  const words: Record<string, string> = en.journalValues; // numbers have no entry and stay as they are
  return { ...snap, journal: snap.journal.map((j) => ({ ...j, value: words[j.value] ?? j.value })) };
}
