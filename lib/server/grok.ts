import type { DashboardSnapshot } from "@/lib/domain/dashboard";
import { say, type Lang } from "@/lib/lang";
import { buildCoachContext, COACH_RULES, COACH_RULES_EN, demoReply, type CoachReply, type Evidence } from "@/lib/domain/coach";
import { fmt } from "@/lib/domain/metrics";

// Server only. Calls the xAI Responses API when a key is set.
// No key, an error or a timeout → the rule-based demoReply answers instead.

export const XAI_KEY_ENV = "XAI_API_KEY";
export const XAI_MODEL_ENV = "XAI_MODEL";
export const XAI_URL = "https://api.x.ai/v1/responses";
export const DEFAULT_XAI_MODEL = "grok-4.3";
export const XAI_TIMEOUT_MS = 20_000;

export interface GrokOptions {
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  /** language of the rules, the block and the answer */
  lang?: Lang;
  fetchImpl?: typeof fetch;
}

/** Evidence lines for an LLM answer: the values the [Today] block gave the model. */
export function contextEvidence(snap: DashboardSnapshot, lang: Lang = "ko"): Evidence[] {
  const t = say(lang);
  const ev: Evidence[] = [];
  const s = snap.sensor;
  if (s) {
    if (s.sleepDurationH !== null) ev.push({ tier: 3, label: `${t("Sleep", "수면")} ${fmt(s.sleepDurationH, "h")}` });
    if (s.hrvOvernight !== null) ev.push({ tier: 3, label: `HRV ${s.hrvOvernight}ms` });
    if (s.restingHr !== null) ev.push({ tier: 3, label: `${t("Resting HR", "안정시 심박")} ${s.restingHr}bpm` });
  }
  const tsb = snap.training.enduranceWeek.at(-1)?.tsb;
  if (tsb !== null && tsb !== undefined) ev.push({ tier: 3, label: `TSB ${tsb}` });
  for (const j of snap.journal) ev.push({ tier: 2, label: `${t("", "일기 ")}${j.kind}: ${j.value}${j.unit ?? ""}` });
  return ev;
}

/** The request body sent to xAI. Exported for tests. */
export function grokRequestBody(question: string, snap: DashboardSnapshot, model: string, lang: Lang = "ko") {
  return {
    model,
    instructions: lang === "ko" ? COACH_RULES : COACH_RULES_EN,
    input: [{ role: "user", content: `${buildCoachContext(snap, lang)}\n\n[${say(lang)("Question", "질문")}]\n${question}` }],
    max_output_tokens: 2000,
    store: false,
  };
}

function outputText(data: unknown): string {
  const d = data as { output_text?: unknown; output?: unknown } | null;
  if (typeof d?.output_text === "string" && d.output_text.trim()) return d.output_text.trim();
  const parts: string[] = [];
  if (Array.isArray(d?.output)) {
    for (const item of d.output as { type?: string; content?: unknown }[]) {
      if (item?.type !== "message" || !Array.isArray(item.content)) continue;
      for (const c of item.content as { type?: string; text?: unknown }[]) {
        if (c?.type === "output_text" && typeof c.text === "string") parts.push(c.text);
      }
    }
  }
  return parts.join("\n").trim();
}

/** One call to Grok. Throws on HTTP error, timeout or empty answer. */
export async function grokReply(question: string, snap: DashboardSnapshot, opts: GrokOptions): Promise<CoachReply> {
  if (!opts.apiKey) throw new Error("xAI key is not set");
  const model = opts.model || DEFAULT_XAI_MODEL;
  const doFetch = opts.fetchImpl ?? fetch;
  const res = await doFetch(XAI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${opts.apiKey}` },
    body: JSON.stringify(grokRequestBody(question, snap, model, opts.lang)),
    signal: AbortSignal.timeout(opts.timeoutMs ?? XAI_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`xAI HTTP ${res.status}`);
  const text = outputText(await res.json());
  if (!text) throw new Error("xAI returned no text");
  return { text, evidence: contextEvidence(snap, opts.lang), source: "grok", model };
}

/** Grok when a key is set; otherwise, or on any failure, the demo answer. */
export async function coachAnswer(question: string, snap: DashboardSnapshot, opts: GrokOptions): Promise<CoachReply> {
  if (opts.apiKey) {
    try {
      return await grokReply(question, snap, opts);
    } catch (e) {
      // Log only the error kind. Never the key or the request.
      console.warn(`[coach] xAI call failed, using demo reply: ${e instanceof Error ? e.name + " " + e.message : "unknown"}`);
    }
  }
  return { ...demoReply(question, snap, opts.lang), source: "demo" };
}

/** Options from the server environment. */
export function grokOptionsFromEnv(env: Record<string, string | undefined> = process.env): GrokOptions {
  return { apiKey: env[XAI_KEY_ENV]?.trim() || undefined, model: env[XAI_MODEL_ENV]?.trim() || undefined };
}
