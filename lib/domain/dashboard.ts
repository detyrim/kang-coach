import type { DayMetrics } from "./types";
import { latestConfirmedNight } from "./metrics";
import {
  dailyGarminLoad,
  enduranceSeries,
  shiftDate,
  type DailyGarminLoad,
  type EnduranceCtlAtlTsb,
} from "./training-metrics";

// "Today" snapshot for the dashboard and the coach. All computation ends
// here; pages only draw the values.

export interface DashboardSnapshot {
  today: string;
  /** null when today has no sensor record yet — not filled from yesterday */
  sensor: DayMetrics | null;
  journal: DayMetrics["journal"];
  /** most recent night with a sleep record, shown with its own date label */
  confirmedNight: DayMetrics | null;
  activities: DayMetrics["activities"];
  training: {
    garminLoad14d: DailyGarminLoad[];
    /** 8 points: 7 days ago .. today, so "7일 전" is really 7 days back */
    enduranceWeek: EnduranceCtlAtlTsb[];
  };
  /** last 7 days incl. today, for "compared to your usual" */
  last7: DayMetrics[];
}

export function buildSnapshot(
  allDays: DayMetrics[],
  range: (from: string, to: string) => DayMetrics[],
  today: string,
): DashboardSnapshot {
  const last14 = range(shiftDate(today, -13), today);
  const todayRow = last14[last14.length - 1];
  return {
    today,
    sensor: todayRow.hasSensorData ? todayRow : null,
    journal: todayRow.journal,
    confirmedNight: latestConfirmedNight(allDays, today),
    activities: todayRow.activities,
    training: {
      garminLoad14d: dailyGarminLoad(last14),
      enduranceWeek: enduranceSeries(allDays, shiftDate(today, -7), today),
    },
    last7: last14.slice(-7),
  };
}
