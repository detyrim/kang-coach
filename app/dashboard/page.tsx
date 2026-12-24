import SourceHead from "@/components/SourceHead";
import { fmt } from "@/lib/domain/metrics";
import { say } from "@/lib/lang";
import { currentLang } from "@/lib/server/lang";
import { sampleSnapshot } from "@/lib/snapshot";

const TYPE: Record<string, [en: string, ko: string]> = {
  running: ["Run", "러닝"],
  cycling: ["Ride", "사이클"],
  lap_swimming: ["Swim", "수영"],
  strength_training: ["Strength", "근력"],
};

export default async function DashboardPage() {
  const lang = await currentLang();
  const t = say(lang);
  const typeName = (type: string | null) => (type && TYPE[type] ? t(...TYPE[type]) : (type ?? "—"));
  const snap = sampleSnapshot(lang);
  const s = snap.sensor;
  const loads = snap.training.garminLoad14d;
  const maxLoad = Math.max(1, ...loads.map((d) => d.load ?? 0));
  const todayLoad = loads.at(-1)?.load ?? null;
  const week = snap.training.enduranceWeek;
  const now = week.at(-1);
  const weekAgo = week[0]; // exactly 7 days before today
  const e7 = week.slice(-7);

  return (
    <main>
      <div>
        <h1>Dashboard</h1>
        <div className="sub">{snap.today}</div>
      </div>

      {s ? (
        <section className="card">
          <SourceHead icon="⌚" title={t("Measured", "측정")} source="GARMIN" tier={3} lang={lang} date={snap.today} />
          <div className="grid">
            <Tile label={t("Sleep", "수면 시간")} value={fmt(s.sleepDurationH, "h")} />
            <Tile label="HRV" value={fmt(s.hrvOvernight, "ms")} />
            <Tile label={t("Resting HR", "안정시 심박")} value={fmt(s.restingHr, "bpm")} />
            <Tile label={t("Body Battery high/low", "Body Battery 고/저")} value={`${fmt(s.bodyBatteryHigh)} / ${fmt(s.bodyBatteryLow)}`} />
            <Tile label={t("Average stress", "Stress 평균")} value={fmt(s.stressAvg)} />
            <Tile label={t("Steps", "걸음")} value={fmt(s.steps)} />
          </div>
        </section>
      ) : (
        <section className="card card-missing">
          <p className="muted">{t("Nothing measured today. Yesterday's values are not used instead.", "오늘 측정 기록 없음 — 어제 값으로 채우지 않습니다.")}</p>
        </section>
      )}

      <section className="card">
        <SourceHead icon="🏃" title={t("Training", "훈련")} source="GARMIN" tier={3} lang={lang} date={snap.today} />
        <div className="section-title">
          <b>{t("Total training load", "전체 훈련 부하")}</b>
          <span>{t("Garmin load · 14 days", "Garmin 측정 부하 · 14일")}</span>
          <span className="right">{t("Today", "오늘")} {fmt(todayLoad)}</span>
        </div>
        <div className="bars" aria-label={t("Training load over 14 days", "14일 훈련 부하 막대")}>
          {loads.map((d) => (
            <div
              key={d.date}
              title={`${d.date}: ${fmt(d.load)}`}
              className={d.load === null ? "zero" : ""}
              style={d.load === null ? undefined : { height: `${(d.load / maxLoad) * 100}%` }}
            />
          ))}
        </div>
        <div className="axis">
          <span>{loads[0]?.date}</span>
          <span>{loads.at(-1)?.date}</span>
        </div>

        <hr />
        <div className="section-title">
          <b>{t("Endurance fitness", "지구력 피트니스")}</b>
          <span>{t("Run, ride and swim only", "러닝·사이클·수영만")} · CTL 42d · ATL 7d · TSB=CTL−ATL</span>
        </div>
        <div className="grid3">
          <Tile label={t("CTL · fitness", "CTL · 체력")} value={fmt(now?.ctl ?? null)} note={`${t("7 days ago", "7일 전")} ${fmt(weekAgo?.ctl ?? null)}`} />
          <Tile label={t("ATL · fatigue", "ATL · 피로")} value={fmt(now?.atl ?? null)} note={`${t("7 days ago", "7일 전")} ${fmt(weekAgo?.atl ?? null)}`} />
          <Tile label={t("TSB · form", "TSB · 폼")} value={fmt(now?.tsb ?? null)} note={(now?.tsb ?? 0) < 0 ? t("load building", "부하 누적") : t("recovering", "회복 쪽")} />
        </div>
        <div className="tsb-row">
          <small className="muted">TSB</small>
          {e7.map((d) => (
            <span key={d.date} title={d.date}>{fmt(d.tsb)}</span>
          ))}
        </div>

        <hr />
        <div className="section-title">
          <b>{t("Today's activities", "오늘의 활동")}</b>
          <span>{snap.activities.length}{t("", "건")}</span>
        </div>
        {snap.activities.length === 0 ? (
          <p className="muted">{t("No activity recorded today (this is not evidence of rest)", "오늘 활동 기록 없음 (휴식의 증거로 쓰지 않습니다)")}</p>
        ) : (
          snap.activities.map((a) => (
            <div key={a.activityId} className="card activity">
              <div>
                <b>{typeName(a.activityType)}</b>
                <br />
                <small>
                  {a.durationSec === null ? "—" : `${(a.durationSec / 60).toFixed(1)}${t(" min", "분")}`} ·{" "}
                  {a.distanceM === null ? "—" : `${a.distanceM.toLocaleString()}m`} · HR {fmt(a.avgHr)} · TE {fmt(a.teAerobic)}
                </small>
              </div>
              <b>{t("Load", "부하")} {fmt(a.activityTrainingLoad)}</b>
            </div>
          ))
        )}
        <div className="card card-missing" style={{ marginTop: 12 }}>
          <b>{t("How hard it felt", "주관 부하")}</b> <span className="muted">· RPE · {t("entered by a person", "인간 입력")}</span>
          <p className="muted">
            sRPE — · daily_load — · ACWR —{" "}
            {t(
              "(This demo has no RPE input, so nothing is calculated from it. The real app also displays it separately from sensor load and never adds the two.)",
              "(공개 데모는 RPE 입력과 주관 부하 계산을 지원하지 않습니다. 실제 앱에서도 센서 부하와 합치지 않고 따로 보여 줍니다.)",
            )}
          </p>
        </div>
      </section>

      <section className="card card-human">
        <SourceHead icon="✍️" title={t("Journal", "일기")} source="RECORD" tier={2} lang={lang} date={snap.today} />
        {snap.journal.length === 0 ? (
          <p className="muted">{t("No journal today", "오늘 일기 기록 없음")}</p>
        ) : (
          snap.journal.map((j) => (
            <div key={j.kind} className="journal-row">
              <span>{j.kind}</span>
              <b>{j.value}{j.unit ?? ""}</b>
            </div>
          ))
        )}
      </section>
    </main>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="tile">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {note && <div className="note">{note}</div>}
    </div>
  );
}
