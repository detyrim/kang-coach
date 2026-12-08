import CoachChat from "@/components/CoachChat";
import SourceHead from "@/components/SourceHead";
import { fmt } from "@/lib/domain/metrics";
import { sampleSnapshot } from "@/lib/snapshot";

export default function CoachPage() {
  const snap = sampleSnapshot();
  const s = snap.sensor;
  const n = snap.confirmedNight;
  return (
    <main>
      <section className="card">
        <SourceHead icon="⌚" title="측정" source="GARMIN" tier={3} date={snap.today} />
        <div className="grid">
          <Mini label="수면 시간" value={fmt(s?.sleepDurationH ?? null, "시간")} />
          <Mini label="HRV" value={fmt(s?.hrvOvernight ?? null, "ms")} />
          <Mini label="안정시 심박" value={fmt(s?.restingHr ?? null, "bpm")} />
          <Mini label="Body Battery 고/저" value={`${fmt(s?.bodyBatteryHigh ?? null)}/${fmt(s?.bodyBatteryLow ?? null)}`} />
        </div>
        {n && (
          <p className="muted">
            🌙 최근 확정 밤({n.calendarDate.slice(5)}) 수면 {fmt(n.sleepDurationH, "시간")} · score {fmt(n.sleepScore)} · 취침{" "}
            {n.bedAt ?? "—"} → 기상 {n.wakeAt ?? "—"} · HRV {fmt(n.hrvOvernight, "ms")}
          </p>
        )}
      </section>
      <CoachChat />
    </main>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="tile">
      <div className="label">{label}</div>
      <div className="value" style={{ fontSize: 18 }}>{value}</div>
    </div>
  );
}
