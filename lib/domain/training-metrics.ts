import type { ActivitySummary, DayMetrics } from "./types";
import { assertSameSource, type MetricResult } from "./tier";

// Training metrics — pure functions only. Nothing here is stored; every
// value is recomputed when a page or the coach asks for it.

function sum(values: (number | null)[]): number | null {
  const present = values.filter((v): v is number => v !== null);
  return present.length === 0 ? null : present.reduce((a, b) => a + b, 0);
}

// Endurance sports for CTL/ATL/TSB. Strength and HIIT sessions are left
// out on purpose: a TSS-style model was built for endurance work, and
// forcing other load types into it would produce a misleading number.
export const ENDURANCE_ACTIVITY_TYPES: ReadonlySet<string> = new Set([
  "running",
  "treadmill_running",
  "indoor_running",
  "cycling",
  "road_biking",
  "indoor_cycling",
  "lap_swimming",
  "open_water_swimming",
]);

function isEndurance(a: ActivitySummary): boolean {
  return a.activityType !== null && ENDURANCE_ACTIVITY_TYPES.has(a.activityType);
}

/** Sum of Garmin's measured training load, all sports. */
export function garminLoad(activities: ActivitySummary[]): MetricResult<number> {
  return {
    value: sum(activities.map((a) => a.activityTrainingLoad)),
    source: "garmin_sensor",
    basis: activities
      .filter((a) => a.activityTrainingLoad !== null)
      .map((a) => a.activityId),
  };
}

/** Same as garminLoad, endurance sessions only. */
export function enduranceLoad(activities: ActivitySummary[]): MetricResult<number> {
  return garminLoad(activities.filter(isEndurance));
}

export interface EnduranceCtlAtlTsb {
  date: string;
  ctl: number | null;
  atl: number | null;
  tsb: number | null;
}

const CTL_DAYS = 42;
const ATL_DAYS = 7;
const round2 = (n: number) => Math.round(n * 100) / 100;

// Standard exponentially weighted average, lambda = 2 / (N + 1).
// `days` must be consecutive, empty days included. A day without endurance
// training has load 0 — that is "no endurance training", not "missing".
export function enduranceCtlAtlTsb(
  days: { date: string; activities: ActivitySummary[] }[],
): EnduranceCtlAtlTsb[] {
  const ctlLambda = 2 / (CTL_DAYS + 1);
  const atlLambda = 2 / (ATL_DAYS + 1);
  let ctl: number | null = null;
  let atl: number | null = null;
  return days.map((day) => {
    const load = enduranceLoad(day.activities).value ?? 0;
    ctl = ctl === null ? load : ctl + ctlLambda * (load - ctl);
    atl = atl === null ? load : atl + atlLambda * (load - atl);
    return { date: day.date, ctl: round2(ctl), atl: round2(atl), tsb: round2(ctl - atl) };
  });
}

// CTL is a 42-day average. Starting it on the first requested day makes it
// look falsely low, so the series is computed over a 90-day warm-up window
// and only the requested range is returned.
export const WARMUP_DAYS = 90;

export function enduranceSeries(
  allDays: DayMetrics[],
  from: string,
  to: string,
): EnduranceCtlAtlTsb[] {
  const warmupFrom = shiftDate(from, -WARMUP_DAYS);
  const window = allDays.filter(
    (d) => d.calendarDate >= warmupFrom && d.calendarDate <= to,
  );
  return enduranceCtlAtlTsb(
    window.map((d) => ({ date: d.calendarDate, activities: d.activities })),
  ).filter((s) => s.date >= from && s.date <= to);
}

export interface DailyGarminLoad {
  date: string;
  load: number | null;
}

export function dailyGarminLoad(days: DayMetrics[]): DailyGarminLoad[] {
  return days.map((d) => ({ date: d.calendarDate, load: garminLoad(d.activities).value }));
}

// --- Self-report load (RPE). Kept separate from sensor load. -----------

/** session RPE x duration (minutes). null when either input is missing. */
export function sessionSrpe(
  rpe: number | null,
  durationMin: number | null,
  journalDate: string,
): MetricResult<number> {
  if (rpe === null || durationMin === null) {
    return { value: null, source: "self_report", basis: [] };
  }
  return { value: rpe * durationMin, source: "self_report", basis: [journalDate] };
}

/** Daily load from sessions. Throws if a sensor value is mixed in. */
export function dailyLoad(sessions: MetricResult<number>[]): MetricResult<number> {
  if (sessions.length === 0) return { value: null, source: "self_report", basis: [] };
  const source = assertSameSource(sessions, "dailyLoad");
  return {
    value: sum(sessions.map((s) => s.value)),
    source,
    basis: sessions.flatMap((s) => s.basis),
  };
}

export function shiftDate(iso: string, deltaDays: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}
