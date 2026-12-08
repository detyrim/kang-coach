import { allDays, dayRange, SAMPLE_TODAY } from "@/lib/data/sample";
import { buildSnapshot } from "@/lib/domain/dashboard";

/** Today's snapshot from the fictional sample data. */
export function sampleSnapshot() {
  return buildSnapshot(allDays(), dayRange, SAMPLE_TODAY);
}
