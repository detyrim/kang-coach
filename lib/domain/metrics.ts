import type { DayMetrics } from "./types";

// Range summary — deterministic, no interpretation.
// Missing days are left out of the average and reported separately,
// so a gap in the data cannot bend a trend.

export interface MetricSummary {
  /** average over measured days only (2 decimals); null if none measured */
  avg: number | null;
  measuredDays: number;
  missingDays: number;
}

export function summarize(values: (number | null)[]): MetricSummary {
  const present = values.filter((v): v is number => v !== null);
  const avg =
    present.length === 0
      ? null
      : Math.round((present.reduce((a, b) => a + b, 0) / present.length) * 100) / 100;
  return { avg, measuredDays: present.length, missingDays: values.length - present.length };
}

export interface RangeSummary {
  from: string;
  to: string;
  totalDays: number;
  sleepDurationH: MetricSummary;
  hrvOvernight: MetricSummary;
  restingHr: MetricSummary;
  stressAvg: MetricSummary;
}

export function summarizeRange(days: DayMetrics[]): RangeSummary {
  return {
    from: days[0]?.calendarDate ?? "",
    to: days[days.length - 1]?.calendarDate ?? "",
    totalDays: days.length,
    sleepDurationH: summarize(days.map((d) => d.sleepDurationH)),
    hrvOvernight: summarize(days.map((d) => d.hrvOvernight)),
    restingHr: summarize(days.map((d) => d.restingHr)),
    stressAvg: summarize(days.map((d) => d.stressAvg)),
  };
}

/** Latest day on or before `before` that has a sleep record. */
export function latestConfirmedNight(
  days: DayMetrics[],
  before: string,
): DayMetrics | null {
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.calendarDate <= before && d.sleepScore !== null) return d;
  }
  return null;
}

/** null -> "—". Never shows a placeholder number. */
export function fmt(v: number | null, unit = ""): string {
  return v === null ? "—" : `${v}${unit}`;
}
