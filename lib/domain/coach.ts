import type { DashboardSnapshot } from "./dashboard";
import { fmt, summarize } from "./metrics";

// Coach logic.
//
// `buildCoachContext()` output is sent to an LLM together with the rules
// below, and the model writes the answer (private app: Claude; this demo:
// Grok, only when an xAI key is set — see lib/server/grok.ts).
// Without a key, `demoReply()` builds the answer with fixed rules instead.
// Both follow the same contract: every number in the answer comes from the
// context block, and the answer names its evidence.

/** Rules the LLM coach follows (generic version — no personal facts). */
export const COACH_RULES = `너는 사용자의 AI 코치다.
- 사용자에 대한 사실은 [오늘 상태] 블록에 있는 것만 쓴다. 없으면 모른다고 말하거나 묻는다.
- 측정값은 측정 사실로, 추천은 "코치 의견"으로 구분해 말한다.
- 센서 값(tier 3)과 본인 기록(tier 2)을 한 숫자로 합치지 않는다.
- 결측은 결측이다. "기록 없음"을 휴식이나 회복의 증거로 쓰지 않는다.
- 운동 강도 추천은 보수적으로 한다. 의학적 진단처럼 단정하지 않는다.
- 답 끝에 근거(어떤 측정값·어떤 일기)를 밝힌다.`;

/** The [오늘 상태] block. Every line names its tier and date. */
export function buildCoachContext(snap: DashboardSnapshot): string {
  const lines: string[] = [`[오늘 상태] ${snap.today}`];
  const s = snap.sensor;
  if (!s) {
    lines.push("- 측정(tier 3): 오늘 센서 기록이 아직 없다.");
  } else {
    lines.push(
      "- 측정(tier 3, Garmin):",
      `  수면 ${fmt(s.sleepDurationH, "h")} · HRV ${fmt(s.hrvOvernight, "ms")} · 안정시 심박 ${fmt(s.restingHr, "bpm")}`,
      `  Body Battery 고/저 ${fmt(s.bodyBatteryHigh)}/${fmt(s.bodyBatteryLow)} · Stress ${fmt(s.stressAvg)} · 걸음 ${fmt(s.steps)}`,
    );
  }
  const n = snap.confirmedNight;
  lines.push(
    n
      ? `- 최근 확정 밤(${n.calendarDate}): 수면 ${fmt(n.sleepDurationH, "h")} · 점수 ${fmt(n.sleepScore)} · 취침 ${n.bedAt ?? "—"} → 기상 ${n.wakeAt ?? "—"}`
      : "- 확정된 밤 수면 기록이 아직 없다.",
  );
  if (snap.journal.length === 0) {
    lines.push("- 일기(tier 2): 오늘 일기 기록이 아직 없다.");
  } else {
    lines.push("- 일기(tier 2, 본인 확정):");
    for (const j of snap.journal) lines.push(`  ${j.kind}: ${j.value}${j.unit ?? ""}`);
  }
  const t = snap.training.enduranceWeek.at(-1);
  if (t) lines.push(`- 훈련(tier 3): CTL ${fmt(t.ctl)} · ATL ${fmt(t.atl)} · TSB ${fmt(t.tsb)}`);
  return lines.join("\n");
}

export interface Evidence {
  tier: 2 | 3;
  label: string;
}

export interface CoachReply {
  text: string;
  evidence: Evidence[];
  /** Who wrote the answer. "demo" = rule-based demoReply (no key, or the LLM call failed). */
  source?: "grok" | "demo";
  /** LLM model id, when source is "grok". */
  model?: string;
}

/** Label shown above an answer, so a demo answer is never mistaken for an LLM answer. */
export function replyBadge(r: CoachReply): string {
  return r.source === "grok" ? `Grok 답변${r.model ? ` · ${r.model}` : ""}` : "데모 답변";
}

const HARD_WORDS = /인터벌|템포|고강도|대회|빡세|세게|레이스/;
const TIRED_WORDS = /무거|피곤|뻐근|아프|통증|지침|힘들/;

/** Rule-based demo coach. Deterministic: same snapshot + question → same answer. */
export function demoReply(question: string, snap: DashboardSnapshot): CoachReply {
  const s = snap.sensor;
  const evidence: Evidence[] = [];
  if (!s) {
    return {
      text: "오늘 측정 기록이 아직 없어요. 기록 없이 컨디션을 짐작하지 않을게요. 오늘 몸 상태를 한 줄로 알려 주실래요?",
      evidence: [],
    };
  }

  const prev = snap.last7.slice(0, -1);
  const hrvAvg = summarize(prev.map((d) => d.hrvOvernight)).avg;
  const rhrAvg = summarize(prev.map((d) => d.restingHr)).avg;
  const tsb = snap.training.enduranceWeek.at(-1)?.tsb ?? null;

  const parts: string[] = [];
  if (s.hrvOvernight !== null && hrvAvg !== null) {
    const diff = s.hrvOvernight - hrvAvg;
    const avg = `지난 6일 평균(${Math.round(hrvAvg)}ms)`;
    const word = diff < -2 ? `${avg}보다 조금 낮고` : diff > 2 ? `${avg}보다 조금 높고` : `${avg}과 비슷하고`;
    parts.push(`오늘 HRV ${s.hrvOvernight}ms는 ${word}`);
    evidence.push({ tier: 3, label: `HRV ${s.hrvOvernight}ms (6일 평균 ${Math.round(hrvAvg)}ms)` });
  }
  if (s.restingHr !== null && rhrAvg !== null) {
    const high = s.restingHr - rhrAvg > 3;
    parts.push(`안정시 심박 ${s.restingHr}bpm은 ${high ? "평소보다 높아요" : "평소 범위예요"}`);
    evidence.push({ tier: 3, label: `안정시 심박 ${s.restingHr}bpm` });
  }
  if (tsb !== null) evidence.push({ tier: 3, label: `TSB ${tsb}` });
  for (const j of snap.journal) {
    evidence.push({ tier: 2, label: `일기 ${j.kind}: ${j.value}${j.unit ?? ""}` });
  }

  // The body's own report counts too: a tier 2 journal note or the question itself.
  const feelsTired =
    TIRED_WORDS.test(question) ||
    snap.journal.some((j) => TIRED_WORDS.test(j.value) || (j.kind === "condition" && Number(j.value) <= 5));
  const loaded = tsb !== null && tsb < -5;
  const lowHrv = s.hrvOvernight !== null && hrvAvg !== null && s.hrvOvernight < hrvAvg - 2;

  // Only the reasons that actually hold are named.
  const reasons: string[] = [];
  if (loaded) reasons.push(`TSB ${tsb}로 부하가 쌓인 구간`);
  if (lowHrv) reasons.push("HRV가 평소보다 낮은 날");
  if (feelsTired) reasons.push("일기와 말씀에 피로 신호가 있는 날");
  const why = reasons.join("이고, ");

  let advice: string;
  if (HARD_WORDS.test(question)) {
    advice =
      reasons.length > 0
        ? `코치 의견: ${why}이라 강도 훈련은 하되 양을 줄이길 권해요.\n· 주 세트를 절반 가까이 줄이기\n· 앞뒤는 Z2로 편하게`
        : "코치 의견: 측정값으로는 계획대로 해도 무리가 없어 보여요. 몸이 다르게 느껴지면 그 느낌을 먼저 믿으세요.";
  } else {
    advice =
      reasons.length > 0
        ? `코치 의견: ${why}이라 오늘은 가볍게 움직이는 쪽을 권해요.`
        : "코치 의견: 평소 흐름대로 가도 괜찮아 보여요.";
  }

  return { text: `${parts.join(", ")}.\n\n${advice}`, evidence };
}
