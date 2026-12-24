// A day as a timeline: stays, moves, workouts, and one-line memos.
//
// Honesty rules:
// - The rules only suggest why a move happened. A human picks; nothing is
//   confirmed on its own, and every suggestion names its evidence.
// - A stretch without location data is shown as a gap, never guessed.
// - The coach reads nothing until the journal is locked, never reads memos
//   that arrive after the lock, and never receives place names.
//
// Times are "HH:MM" on one local day.

import { say, type Lang } from "../lang";

export type MoveMode = "walking" | "subway";

export type Segment =
  | { kind: "stay"; start: string; end: string; place: string }
  | { kind: "move"; start: string; end: string; mode: MoveMode }
  | { kind: "gap"; start: string; end: string };

export interface Workout {
  start: string;
  minutes: number;
  name: string;
}

export interface Memo {
  time: string;
  text: string;
  /** arrived after the journal was locked */
  late?: boolean;
}

export interface DayLog {
  date: string;
  segments: Segment[];
  workouts: Workout[];
  memos: Memo[];
  /** move start time → the reason the user picked */
  reasons: Record<string, Reason>;
  /** null until the user locks the journal */
  journal: string | null;
}

export const REASONS = ["귀가", "출근/일", "운동", "식사", "만남", "공부", "볼일", "쉼"] as const;
export type Reason = (typeof REASONS)[number];
const REASON_EN: Record<Reason, string> = {
  귀가: "Going home",
  "출근/일": "Work",
  운동: "Exercise",
  식사: "Meal",
  만남: "Meeting someone",
  공부: "Study",
  볼일: "Errand",
  쉼: "Rest",
};
/** A reason is stored under its Korean name. This is the name on screen. */
export const reasonName = (r: Reason, lang: Lang = "ko") => (lang === "ko" ? r : REASON_EN[r]);

const MODE: Record<Lang, Record<MoveMode, string>> = {
  en: { walking: "Walk", subway: "Subway" },
  ko: { walking: "걷기", subway: "지하철" },
};
export const modeName = (m: MoveMode, lang: Lang = "ko") => MODE[lang][m];

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const length = (s: { start: string; end: string }) => toMin(s.end) - toMin(s.start);

export function duration(min: number, lang: Lang = "ko"): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === "en") return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

/** Items inside a segment. The last segment also takes items at its end time or later. */
export function within<T>(day: DayLog, index: number, items: T[], at: (x: T) => string): T[] {
  const seg = day.segments[index];
  const last = index === day.segments.length - 1;
  return items.filter((x) => {
    const t = toMin(at(x));
    return t >= toMin(seg.start) && (last || t < toMin(seg.end));
  });
}

const PLACE_HINT: [RegExp, Reason][] = [
  [/집|\bhome\b/i, "귀가"],
  [/학교|도서관|\b(school|library)\b/i, "공부"],
  [/회사|사무실|\boffice\b/i, "출근/일"],
  [/식당|\brestaurant\b/i, "식사"],
  [/헬스장|수영장|\b(gym|pool)\b/i, "운동"],
  [/병원|마트|은행|\b(hospital|supermarket|bank)\b/i, "볼일"],
  [/카페|\bcafé|\bcafe\b/i, "쉼"],
];
const MEMO_HINT: [RegExp, Reason][] = [
  [/러닝|달리기|운동|수영|헬스|\b(runs?|running|jog(ging)?|workouts?|swim(ming)?|gym|exercis(e|ing))\b/i, "운동"],
  [/점심|저녁|아침|밥|\b(lunch|dinner|breakfast)\b/i, "식사"],
  [/친구|약속|만나|\b(friends?|meet|meeting (a|my|up|with))\b/i, "만남"],
  [/공부|과제|수업|시험|\b(study(ing)?|homework|class(es)?|exams?)\b/i, "공부"],
  [/회의|출근|미팅|\b(meetings?(?! (a|my|up|with)\b)|work|working)\b/i, "출근/일"],
  [/병원|마트|은행|택배|\b(doctor|supermarket|bank|parcel)\b/i, "볼일"],
  [/산책|쉬|\b(stroll(ing)?|rest(ing)?)\b/i, "쉼"],
];

export interface Suggestion {
  reason: Reason;
  why: string[];
}

/** Why did this move happen? Up to 3 suggestions, strongest first. */
export function suggestReasons(day: DayLog, index: number, lang: Lang = "ko"): Suggestion[] {
  const t = say(lang);
  const move = day.segments[index];
  const dest = day.segments[index + 1];
  if (move?.kind !== "move" || dest?.kind !== "stay") return [];

  const found = new Map<Reason, { score: number; why: string[] }>();
  const add = (reason: Reason, score: number, why: string) => {
    const c = found.get(reason) ?? { score: 0, why: [] };
    c.score += score;
    if (!c.why.includes(why)) c.why.push(why);
    found.set(reason, c);
  };

  for (const w of within(day, index + 1, day.workouts, (x) => x.start)) add("운동", 3, t(`workout ${w.start}`, `운동 기록 ${w.start}`));

  const lastStop = index + 1 === day.segments.length - 1;
  const from = toMin(move.start) - 30;
  for (const m of day.memos) {
    const at = toMin(m.time);
    if (at < from || (!lastStop && at > toMin(dest.end))) continue;
    for (const [re, reason] of MEMO_HINT) if (re.test(m.text)) add(reason, 3, t(`memo ${m.time}`, `메모 ${m.time}`));
  }
  for (const [re, reason] of PLACE_HINT) if (re.test(dest.place)) add(reason, 2, t("place name", "장소 이름"));

  return [...found]
    .sort(([a, x], [b, y]) => y.score - x.score || REASONS.indexOf(a) - REASONS.indexOf(b))
    .slice(0, 3)
    .map(([reason, c]) => ({ reason, why: c.why }));
}

export function totals(day: DayLog) {
  const moves = day.segments.filter((s) => s.kind === "move");
  return {
    moves: moves.length,
    moveMin: moves.reduce((n, s) => n + length(s), 0),
    workoutMin: day.workouts.reduce((n, w) => n + w.minutes, 0),
    memos: day.memos.length,
    unpicked: moves.filter((s) => !day.reasons[s.start]).length,
  };
}

/** Exactly what the coach gets for this day. null = not locked yet, so nothing. */
export function coachDayBlock(day: DayLog, lang: Lang = "ko"): string | null {
  if (day.journal === null) return null;
  const t = say(lang);
  const none = t("  not recorded", "  기록 없음");
  const lines = [t(`[Day] ${day.date}`, `[하루 기록] ${day.date}`), t("- Moves (how, how long, the reason you picked):", "- 이동(수단·시간·본인이 고른 이유):")];
  for (const s of day.segments) {
    if (s.kind === "gap") lines.push(`  ${s.start} ${t("no location data", "위치 기록 없음")} ${duration(length(s), lang)}`);
    if (s.kind !== "move") continue;
    const reason = day.reasons[s.start];
    lines.push(`  ${s.start} ${modeName(s.mode, lang)} ${duration(length(s), lang)} · ${reason ? reasonName(reason, lang) : t("no reason picked", "이유 안 고름")}`);
  }
  lines.push(t("- Workouts (tier 3, Garmin):", "- 운동(tier 3, Garmin):"));
  lines.push(...(day.workouts.length ? day.workouts.map((w) => `  ${w.start} ${w.name} ${duration(w.minutes, lang)}`) : [none]));
  lines.push(t("- Memos (tier 2, only those before the lock):", "- 메모(tier 2, 잠그기 전에 남긴 것만):"));
  const memos = day.memos.filter((m) => !m.late);
  lines.push(...(memos.length ? memos.map((m) => `  ${m.time} "${m.text}"`) : [none]));
  lines.push(t("- Journal (tier 2, locked by you):", "- 일기(tier 2, 본인이 잠금):"), `  ${day.journal.trim() || t("empty", "비어 있음")}`);
  return lines.join("\n");
}
