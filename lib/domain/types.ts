// Shared shapes. Pages and components depend on these — never the other way.
//
// Honesty rules (apply everywhere):
// - A missing value is `null`, shown as "—". It is never filled with
//   yesterday's value, an estimate, or 0.
// - A day with no record still exists as an empty day (explicit "nothing").

/** Evidence tier — how much a value can be trusted, by where it came from.
 *  3 = device sensor (Garmin). 2 = human-confirmed (a journal entry the user
 *  checked and locked). AI drafts are not evidence until a human confirms. */
export type EvidenceTier = 2 | 3;

export type MetricSource = "garmin_sensor" | "self_report";

export interface JournalValue {
  kind: string;
  value: string;
  unit: string | null;
}

export interface ActivitySummary {
  activityId: string;
  activityType: string | null;
  durationSec: number | null;
  distanceM: number | null;
  avgHr: number | null;
  teAerobic: number | null;
  activityTrainingLoad: number | null;
}

export interface DayMetrics {
  calendarDate: string;
  /** true when the day has at least one sensor record */
  hasSensorData: boolean;
  restingHr: number | null;
  steps: number | null;
  stressAvg: number | null;
  bodyBatteryHigh: number | null;
  bodyBatteryLow: number | null;
  sleepDurationH: number | null;
  hrvOvernight: number | null;
  sleepScore: number | null;
  /** "HH:MM" local time */
  bedAt: string | null;
  wakeAt: string | null;
  /** tier 2 — values a human confirmed from the handwritten journal */
  journal: JournalValue[];
  activities: ActivitySummary[];
}
