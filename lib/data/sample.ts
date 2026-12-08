import sample from "@/data/sample/days.json";
import type { DayMetrics } from "@/lib/domain/types";

// The only data source in this public repo: fictional sample data.
// The private app reads the same shapes from a database instead.

interface SampleFile {
  _notice: string;
  today: string;
  days: DayMetrics[];
}

const data = sample as SampleFile;

export const SAMPLE_TODAY = data.today;

export function allDays(): DayMetrics[] {
  return data.days;
}

/** Consecutive days [from, to]; a date without a record becomes an empty day. */
export function dayRange(from: string, to: string): DayMetrics[] {
  const byDate = new Map(data.days.map((d) => [d.calendarDate, d]));
  const out: DayMetrics[] = [];
  const cur = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cur <= end) {
    const date = cur.toISOString().slice(0, 10);
    out.push(byDate.get(date) ?? emptyDay(date));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

export function emptyDay(date: string): DayMetrics {
  return {
    calendarDate: date,
    hasSensorData: false,
    restingHr: null,
    steps: null,
    stressAvg: null,
    bodyBatteryHigh: null,
    bodyBatteryLow: null,
    sleepDurationH: null,
    hrvOvernight: null,
    sleepScore: null,
    bedAt: null,
    wakeAt: null,
    journal: [],
    activities: [],
  };
}
