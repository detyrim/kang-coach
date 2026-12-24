import CoachChat from "@/components/CoachChat";
import SourceHead from "@/components/SourceHead";
import { fmt } from "@/lib/domain/metrics";
import { say } from "@/lib/lang";
import { currentLang } from "@/lib/server/lang";
import { sampleSnapshot } from "@/lib/snapshot";

export default async function CoachPage() {
  const lang = await currentLang();
  const t = say(lang);
  const snap = sampleSnapshot(lang);
  const s = snap.sensor;
  const n = snap.confirmedNight;
  return (
    <main>
      <section className="card">
        <SourceHead icon="⌚" title={t("Measured", "측정")} source="GARMIN" tier={3} lang={lang} date={snap.today} />
        <div className="grid">
          <Mini label={t("Sleep", "수면 시간")} value={fmt(s?.sleepDurationH ?? null, t("h", "시간"))} />
          <Mini label="HRV" value={fmt(s?.hrvOvernight ?? null, "ms")} />
          <Mini label={t("Resting HR", "안정시 심박")} value={fmt(s?.restingHr ?? null, "bpm")} />
          <Mini label={t("Body Battery high/low", "Body Battery 고/저")} value={`${fmt(s?.bodyBatteryHigh ?? null)}/${fmt(s?.bodyBatteryLow ?? null)}`} />
        </div>
        {n && (
          <p className="muted">
            🌙 {t("Last confirmed night", "최근 확정 밤")} ({n.calendarDate.slice(5)}) {t("sleep", "수면")} {fmt(n.sleepDurationH, t("h", "시간"))} · score{" "}
            {fmt(n.sleepScore)} · {t("bed", "취침")} {n.bedAt ?? "—"} → {t("up", "기상")} {n.wakeAt ?? "—"} · HRV {fmt(n.hrvOvernight, "ms")}
          </p>
        )}
      </section>
      <CoachChat key={lang} lang={lang} />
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
