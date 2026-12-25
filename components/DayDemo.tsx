"use client";

import Link from "next/link";
import { useState } from "react";
import DayMap from "@/components/DayMap";
import { SAMPLE_NOW, sampleDay, sampleDraft } from "@/lib/data/sampleDay";
import {
  coachDayBlock,
  duration,
  length,
  modeName,
  reasonName,
  REASONS,
  suggestReasons,
  toMin,
  totals,
  toTime,
  within,
  type DayLog,
  type Reason,
} from "@/lib/domain/daylog";
import { say, type Lang } from "@/lib/lang";

const MEMO_EXAMPLES: Record<Lang, string[]> = {
  en: ["Sleepy after dinner", "Rest day tomorrow", "Seeing a friend at the weekend"],
  ko: ["저녁 먹고 나니 졸리다", "내일은 쉬는 날로", "친구랑 주말 약속 잡음"],
};

// Everything typed here stays in this browser tab. Nothing is saved or sent.
export default function DayDemo({ lang }: { lang: Lang }) {
  const t = say(lang);
  const SAMPLE_DAY = sampleDay(lang);
  const [day, setDay] = useState<DayLog>(SAMPLE_DAY);
  const [now, setNow] = useState(SAMPLE_NOW);
  const [memo, setMemo] = useState("");
  const [draft, setDraft] = useState(sampleDraft(lang));

  const sum = totals(day);
  const locked = day.journal !== null;
  const block = coachDayBlock(day, lang);

  function addMemo(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setDay((d) => ({ ...d, memos: [...d.memos, { time: now, text, late: d.journal !== null || undefined }] }));
    setNow((n) => toTime(Math.min(toMin(n) + 1, 23 * 60 + 59)));
    setMemo("");
  }
  function pick(start: string, reason: Reason | null) {
    setDay((d) => {
      const reasons = { ...d.reasons };
      if (reason) reasons[start] = reason;
      else delete reasons[start];
      return { ...d, reasons };
    });
  }
  function reset() {
    setDay(SAMPLE_DAY);
    setNow(SAMPLE_NOW);
    setMemo("");
    setDraft(sampleDraft(lang));
  }

  return (
    <>
      <ol className="flow" aria-label={t("How a day becomes a record", "하루가 기록이 되는 순서")}>
        <li className="done"><b>1</b>{t("Data collected", "자동으로 모임")}</li>
        <li className={sum.memos > SAMPLE_DAY.memos.length ? "done" : ""}><b>2</b>{t("Memos", "한 줄 메모")}</li>
        <li className={sum.unpicked === 0 ? "done" : ""}><b>3</b>{t("Reasons", "이유 고르기")}</li>
        <li className={locked ? "done" : ""}><b>4</b>{t("Lock", "일기 잠금")}</li>
        <li className={locked ? "done" : ""}><b>5</b>{t("Coach reads", "코치가 읽음")}</li>
      </ol>

      <DayMap day={day} lang={lang} />

      <section className="card grid3" aria-label={t("Today in numbers", "오늘 숫자")}>
        <Num label={t("Moving", "이동")} value={duration(sum.moveMin, lang)} note={t(`${sum.moves} journeys`, `${sum.moves}번`)} />
        <Num label={t("Exercise", "운동")} value={duration(sum.workoutMin, lang)} note={day.workouts.map((w) => w.name).join(", ")} />
        <Num label={t("Memos", "메모")} value={t(`${sum.memos}`, `${sum.memos}개`)} />
      </section>

      <section>
        <div className="section-title">
          <b>{t("The day", "하루 시간표")}</b>
          <span className="right">{sum.unpicked > 0
              ? t(`${sum.unpicked} ${sum.unpicked === 1 ? "journey" : "journeys"} without a reason`, `이유 안 고른 이동 ${sum.unpicked}개`)
              : t("Every reason picked", "이유를 다 골랐어요")}</span>
        </div>
        <ol className="card timeline">
          {day.segments.map((s, i) => (
            <li key={s.start} className={s.kind}>
              <span className="time">{s.start}</span>
              <div className="what">
                <div className="line">
                  {s.kind === "stay" && <b>{s.place}</b>}
                  {s.kind === "gap" && <span className="muted">{t("No location data", "위치 기록 없음")}</span>}
                  {s.kind === "move" && <span className="muted">{modeName(s.mode, lang)}</span>}
                  <small>{duration(length(s), lang)}</small>
                </div>
                {s.kind === "move" && (
                  <ReasonPicker
                    picked={day.reasons[s.start]}
                    suggestions={suggestReasons(day, i, lang)}
                    locked={locked}
                    lang={lang}
                    onPick={(r) => pick(s.start, r)}
                  />
                )}
                {within(day, i, day.workouts, (w) => w.start).map((w) => (
                  <div key={w.start} className="workout">
                    <span><b>{w.name}</b> {duration(w.minutes, lang)}</span>
                    <small>Garmin {w.start}</small>
                  </div>
                ))}
                {within(day, i, day.memos, (m) => m.time).map((m) => (
                  <p key={m.time + m.text} className="memo">
                    <small>{m.time}</small>
                    <span>
                      {m.text}
                      {m.late && <em>{t("Added after the lock · the coach doesn't read it", "잠근 뒤 들어옴 · 코치는 읽지 않아요")}</em>}
                    </span>
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <div className="section-title">
          <b>{t("One-line memo", "한 줄 메모")}</b>
          <span className="right">{t("Demo time", "데모 시각")} {now}</span>
        </div>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            addMemo(memo);
          }}
        >
          <input value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={200} placeholder={t("One line, right now", "지금 한 줄")} aria-label={t("One-line memo", "한 줄 메모")} />
          <button type="submit" className="btn" disabled={!memo.trim()}>{t("Add", "남기기")}</button>
        </form>
        <div className="picks">
          {MEMO_EXAMPLES[lang].map((x) => (
            <button key={x} type="button" className="pick" onClick={() => addMemo(x)}>{x}</button>
          ))}
        </div>
        <p className="muted">
          {t("A memo goes straight onto the timeline above, and helps suggest reasons for a journey.", "남긴 메모는 위 시간표에 바로 들어가고, 이동 이유 후보에도 쓰입니다.")}
        </p>
      </section>

      <section>
        <div className="section-title">
          <b>{t("Journal", "일기")}</b>
          <span className="right">{locked ? t("Locked · tier 2", "잠금 · tier 2") : t("Draft", "쓰는 중")}</span>
        </div>
        {locked ? (
          <p className="card journal-text">{day.journal}</p>
        ) : (
          <>
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} maxLength={1000} aria-label={t("Journal", "일기")} />
            <button type="button" className="btn wide" disabled={!draft.trim()} onClick={() => setDay((d) => ({ ...d, journal: draft.trim() }))}>
              {t("Lock the journal", "일기 잠그기")}
            </button>
          </>
        )}
        <Link href="/record/journal" transitionTypes={["push"]} className="go">
          {t("See what an AI may do with a locked journal", "잠근 일기에서 AI가 할 수 있는 일 보기")}
        </Link>
      </section>

      <section>
        <div className="section-title">
          <b>{t("What the coach reads", "코치가 읽는 것")}</b>
          <span className="right">{t("Word for word", "글자 그대로")}</span>
        </div>
        {block === null ? (
          <p className="card card-missing muted">
            {t("The coach doesn't read this day until the journal is locked.", "일기를 잠그기 전에는 코치가 이 하루를 읽지 않습니다.")}
          </p>
        ) : (
          <>
            <pre className="card context">{block}</pre>
            <p className="muted">
              {t(
                "Place names from the timeline are left out (words you typed in a memo or the journal do go through). Try adding a memo after the lock: it shows on the timeline, but not here.",
                "시간표의 장소 이름은 넘기지 않습니다(메모와 일기에 직접 쓴 말은 그대로 갑니다). 잠근 뒤에 메모를 하나 더 남겨 보세요. 시간표에는 보이지만 여기에는 들어오지 않습니다.",
              )}
            </p>
          </>
        )}
      </section>

      <button type="button" className="pick reset" onClick={reset}>{t("Start again", "처음부터 다시 보기")}</button>
    </>
  );
}

function ReasonPicker(props: {
  picked: Reason | undefined;
  suggestions: { reason: Reason; why: string[] }[];
  locked: boolean;
  lang: Lang;
  onPick: (r: Reason | null) => void;
}) {
  const t = say(props.lang);
  const [all, setAll] = useState(false);
  if (props.picked) {
    return (
      <div className="picked">
        <span>{reasonName(props.picked, props.lang)}</span>
        {!props.locked && <button type="button" onClick={() => props.onPick(null)}>{t("Change", "바꾸기")}</button>}
      </div>
    );
  }
  if (props.locked) return <p className="muted">{t("No reason picked", "이유 안 고름")}</p>;
  const choose = (r: Reason) => {
    setAll(false);
    props.onPick(r);
  };
  return (
    <div className="picks">
      {props.suggestions.map((s) => (
        <button key={s.reason} type="button" className="pick" onClick={() => choose(s.reason)}>
          {reasonName(s.reason, props.lang)} <small>{s.why.join(" · ")}</small>
        </button>
      ))}
      {all &&
        REASONS.filter((r) => !props.suggestions.some((s) => s.reason === r)).map((r) => (
          <button key={r} type="button" className="pick" onClick={() => choose(r)}>{reasonName(r, props.lang)}</button>
        ))}
      <button type="button" className="more" onClick={() => setAll((x) => !x)}>{all ? t("Close", "닫기") : t("Other reasons", "다른 이유")}</button>
    </div>
  );
}

function Num({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="num">
      <small>{label}</small>
      <b>{value}</b>
      {note && <small>{note}</small>}
    </div>
  );
}
