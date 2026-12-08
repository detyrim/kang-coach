import type { EvidenceTier, MetricSource } from "./types";

// Every value shown on screen or given to the coach carries its tier.
// The rule: a sensor value and a self-report are never merged into one
// number. They are shown side by side, each with its own label.

export function tierOf(source: MetricSource): EvidenceTier {
  return source === "garmin_sensor" ? 3 : 2;
}

export function tierLabel(tier: EvidenceTier): string {
  return tier === 3 ? "tier 3 · 센서" : "tier 2 · 인간확정";
}

export interface MetricResult<T> {
  /** null when input is missing — no interpolation, no estimate */
  value: T | null;
  source: MetricSource;
  /** ids of the raw records this value came from (activity id or date) */
  basis: string[];
}

/** Throws when results from different sources would be combined.
 *  A mechanical guard: it does not rely on code review. */
export function assertSameSource(
  results: MetricResult<unknown>[],
  label: string,
): MetricSource {
  const sources = new Set(results.map((r) => r.source));
  if (sources.size > 1) {
    throw new Error(
      `${label}: garmin_sensor와 self_report를 한 지표로 합칠 수 없습니다 — ` +
        `섞인 출처: ${[...sources].join(", ")}`,
    );
  }
  return results[0]?.source ?? "garmin_sensor";
}
