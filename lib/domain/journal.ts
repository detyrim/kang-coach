// From a locked journal to records: what an AI may pick out, and what counts.
//
// Rules:
// - The locked text never changes. Everything here only points into it.
// - The AI may only quote. A quote that is not in the text, letter for letter,
//   is dropped. It is never repaired into something close.
// - This checks letters, not meaning. A quote filed under the wrong field, or cut
//   so short that it means something else, passes. The person confirming catches it.
// - Gratitude is private: it is never sent to the AI, so it can't be quoted.
// - "Decision:" (결정:) lines are read by a plain rule, not by the AI.
// - What the AI picked stays "auto, unreviewed" until a person confirms it.

import type { Lang } from "../lang";

export const SECTIONS = ["exercise", "diet", "gratitude", "free"] as const;
export type Section = (typeof SECTIONS)[number];
export const SECTION_NAME: Record<Lang, Record<Section, string>> = {
  en: { exercise: "Exercise", diet: "Food", gratitude: "Gratitude", free: "Journal" },
  ko: { exercise: "운동", diet: "식단", gratitude: "감사", free: "자유일기" },
};
export type Journal = Record<Section, string>;

/** The only sections the AI reads, so also the only ones it can quote. */
export const AI_SECTIONS = ["exercise", "diet", "free"] as const satisfies readonly Section[];

export const FIELDS = ["training", "meals", "mood", "changed_thoughts"] as const;
export type Field = (typeof FIELDS)[number];
export const FIELD_NAME: Record<Lang, Record<Field, string>> = {
  en: { training: "Training", meals: "Meals", mood: "Mood", changed_thoughts: "Changes of mind" },
  ko: { training: "운동", meals: "식사", mood: "기분", changed_thoughts: "바뀐 생각" },
};

/** `journal[section].slice(start, end)` is exactly the quote. */
export interface Quote {
  field: Field;
  quote: string;
  section: Section;
  start: number;
  end: number;
}

/** Exactly what the AI gets. Empty sections are left out, not filled in. */
export function aiInput(journal: Journal, lang: Lang = "ko"): string {
  return AI_SECTIONS.filter((s) => journal[s].trim())
    .map((s) => `[${SECTION_NAME[lang][s]}]\n${journal[s]}`)
    .join("\n\n");
}

function find(journal: Journal, text: string, taken: Set<string>) {
  for (const section of AI_SECTIONS) {
    for (let i = journal[section].indexOf(text); i !== -1; i = journal[section].indexOf(text, i + 1)) {
      const key = `${section}:${i}:${text.length}`;
      if (taken.has(key)) continue;
      taken.add(key);
      return { section, start: i, end: i + text.length };
    }
  }
  return null;
}

/**
 * Check an AI reply against the locked text.
 * A reply of the wrong shape is refused whole: half a reply is not trusted.
 */
export function checkReply(reply: unknown, journal: Journal): { kept: Quote[]; dropped: string[] } {
  if (typeof reply !== "object" || reply === null || Array.isArray(reply)) throw new Error("reply is not an object");
  const input = reply as Record<string, unknown>;
  const unknown = Object.keys(input).find((k) => !(FIELDS as readonly string[]).includes(k));
  if (unknown !== undefined) throw new Error("reply has an unknown field");

  const kept: Quote[] = [];
  const dropped: string[] = [];
  for (const field of FIELDS) {
    // A field left out means "nothing picked". null is a wrong shape.
    const list = field in input ? input[field] : [];
    if (!Array.isArray(list) || list.some((x) => typeof x !== "string")) throw new Error(`${field} is not a list of text`);
    const taken = new Set<string>();
    for (const quote of list as string[]) {
      if (!quote.trim()) continue;
      const at = find(journal, quote, taken);
      if (at) kept.push({ field, quote, ...at });
      else dropped.push(quote);
    }
  }
  return { kept, dropped };
}

const DECISION = /^\s*(?:-\s+)?(?:결정|Decision)[:：]\s*(.*)$/i;

/** "Decision: …" (결정: …) lines in the free section, in order and as written. No AI. */
export function decisionLines(free: string): string[] {
  return free
    .split(/\r?\n/)
    .map((line) => DECISION.exec(line)?.[1] ?? "")
    .filter((x) => x.trim() !== "");
}

/** What becomes a tier 2 record: the user's own decision lines and the quotes they confirmed. */
export function confirmedRecord(journal: Journal, kept: Quote[], confirmed: ReadonlySet<number>) {
  return {
    decisions: decisionLines(journal.free),
    ...Object.fromEntries(
      FIELDS.map((f) => [f, kept.filter((q, i) => q.field === f && confirmed.has(i)).map((q) => q.quote)]),
    ),
  } as Record<"decisions" | Field, string[]>;
}

/** Split a section into plain and quoted pieces, for highlighting. Overlaps are merged. */
export function pieces(text: string, quotes: { start: number; end: number }[]): { text: string; quoted: boolean }[] {
  const out: { text: string; quoted: boolean }[] = [];
  let at = 0;
  for (const q of [...quotes].sort((a, b) => a.start - b.start)) {
    const start = Math.max(q.start, at);
    if (q.end <= start) continue;
    if (start > at) out.push({ text: text.slice(at, start), quoted: false });
    out.push({ text: text.slice(start, q.end), quoted: true });
    at = q.end;
  }
  if (at < text.length) out.push({ text: text.slice(at), quoted: false });
  return out;
}
