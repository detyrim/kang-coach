"use client";

import Link from "next/link";
import { useState } from "react";
import DayMap from "@/components/DayMap";
import { SAMPLE_DAY, SAMPLE_JOURNAL_DRAFT, SAMPLE_NOW } from "@/lib/data/sampleDay";
import {
  coachDayBlock,
  duration,
  length,
  MODE_KO,
  REASONS,
  suggestReasons,
  toMin,
  totals,
  toTime,
  within,
  type DayLog,
  type Reason,
} from "@/lib/domain/daylog";

const MEMO_EXAMPLES = ["저녁 먹고 나니 졸리다", "내일은 쉬는 날로", "친구랑 주말 약속 잡음"];

// Everything typed here stays in this browser tab. Nothing is saved or sent.
export default function DayDemo() {
  const [day, setDay] = useState<DayLog>(SAMPLE_DAY);
  const [now, setNow] = useState(SAMPLE_NOW);
  const [memo, setMemo] = useState("");
  const [draft, setDraft] = useState(SAMPLE_JOURNAL_DRAFT);

  const t = totals(day);
  const locked = day.journal !== null;
  const block = coachDayBlock(day);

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
    setDraft(SAMPLE_JOURNAL_DRAFT);
  }

  return (
    <>
      <ol className="flow" aria-label="하루가 기록이 되는 순서">
        <li className="done"><b>1</b>자동으로 모임</li>
        <li className={t.memos > SAMPLE_DAY.memos.length ? "done" : ""}><b>2</b>한 줄 메모</li>
        <li className={t.unpicked === 0 ? "done" : ""}><b>3</b>이유 고르기</li>
        <li className={locked ? "done" : ""}><b>4</b>일기 잠금</li>
        <li className={locked ? "done" : ""}><b>5</b>코치가 읽음</li>
      </ol>

      <DayMap day={day} />

      <section className="card grid3" aria-label="오늘 숫자">
        <Num label="이동" value={duration(t.moveMin)} note={`${t.moves}번`} />
        <Num label="운동" value={duration(t.workoutMin)} note={day.workouts.map((w) => w.name).join(", ")} />
        <Num label="메모" value={`${t.memos}개`} />
      </section>

      <section>
        <div className="section-title">
          <b>하루 시간표</b>
          <span className="right">{t.unpicked > 0 ? `이유 안 고른 이동 ${t.unpicked}개` : "이유를 다 골랐어요"}</span>
        </div>
        <ol className="card timeline">
          {day.segments.map((s, i) => (
            <li key={s.start} className={s.kind}>
              <span className="time">{s.start}</span>
              <div className="what">
                <div className="line">
                  {s.kind === "stay" && <b>{s.place}</b>}
                  {s.kind === "gap" && <span className="muted">위치 기록 없음</span>}
                  {s.kind === "move" && <span className="muted">{MODE_KO[s.mode]}</span>}
                  <small>{duration(length(s))}</small>
                </div>
                {s.kind === "move" && (
                  <ReasonPicker
                    picked={day.reasons[s.start]}
                    suggestions={suggestReasons(day, i)}
                    locked={locked}
                    onPick={(r) => pick(s.start, r)}
                  />
                )}
                {within(day, i, day.workouts, (w) => w.start).map((w) => (
                  <div key={w.start} className="workout">
                    <span><b>{w.name}</b> {duration(w.minutes)}</span>
                    <small>Garmin {w.start}</small>
                  </div>
                ))}
                {within(day, i, day.memos, (m) => m.time).map((m) => (
                  <p key={m.time + m.text} className="memo">
                    <small>{m.time}</small>
                    <span>
                      {m.text}
                      {m.late && <em>잠근 뒤 들어옴 · 코치는 읽지 않아요</em>}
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
          <b>한 줄 메모</b>
          <span className="right">데모 시각 {now}</span>
        </div>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            addMemo(memo);
          }}
        >
          <input value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={200} placeholder="지금 한 줄" aria-label="한 줄 메모" />
          <button type="submit" className="btn" disabled={!memo.trim()}>남기기</button>
        </form>
        <div className="picks">
          {MEMO_EXAMPLES.map((x) => (
            <button key={x} type="button" className="pick" onClick={() => addMemo(x)}>{x}</button>
          ))}
        </div>
        <p className="muted">남긴 메모는 위 시간표에 바로 들어가고, 이동 이유 후보에도 쓰입니다.</p>
      </section>

      <section>
        <div className="section-title">
          <b>일기</b>
          <span className="right">{locked ? "잠금 · tier 2" : "쓰는 중"}</span>
        </div>
        {locked ? (
          <p className="card journal-text">{day.journal}</p>
        ) : (
          <>
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} maxLength={1000} aria-label="일기" />
            <button type="button" className="btn wide" disabled={!draft.trim()} onClick={() => setDay((d) => ({ ...d, journal: draft.trim() }))}>
              일기 잠그기
            </button>
          </>
        )}
        <Link href="/record/journal" className="go">잠근 일기에서 AI가 할 수 있는 일 보기</Link>
      </section>

      <section>
        <div className="section-title">
          <b>코치가 읽는 것</b>
          <span className="right">글자 그대로</span>
        </div>
        {block === null ? (
          <p className="card card-missing muted">일기를 잠그기 전에는 코치가 이 하루를 읽지 않습니다.</p>
        ) : (
          <>
            <pre className="card context">{block}</pre>
            <p className="muted">
              장소 이름은 넘기지 않습니다(메모와 일기에 직접 쓴 말은 그대로 갑니다). 잠근 뒤에 메모를 하나 더 남겨 보세요. 시간표에는
              보이지만 여기에는 들어오지 않습니다.
            </p>
          </>
        )}
      </section>

      <button type="button" className="pick reset" onClick={reset}>처음부터 다시 보기</button>
    </>
  );
}

function ReasonPicker(props: {
  picked: Reason | undefined;
  suggestions: { reason: Reason; why: string[] }[];
  locked: boolean;
  onPick: (r: Reason | null) => void;
}) {
  const [all, setAll] = useState(false);
  if (props.picked) {
    return (
      <div className="picked">
        <span>{props.picked}</span>
        {!props.locked && <button type="button" onClick={() => props.onPick(null)}>바꾸기</button>}
      </div>
    );
  }
  if (props.locked) return <p className="muted">이유 안 고름</p>;
  const choose = (r: Reason) => {
    setAll(false);
    props.onPick(r);
  };
  return (
    <div className="picks">
      {props.suggestions.map((s) => (
        <button key={s.reason} type="button" className="pick" onClick={() => choose(s.reason)}>
          {s.reason} <small>{s.why.join(" · ")}</small>
        </button>
      ))}
      {all &&
        REASONS.filter((r) => !props.suggestions.some((s) => s.reason === r)).map((r) => (
          <button key={r} type="button" className="pick" onClick={() => choose(r)}>{r}</button>
        ))}
      <button type="button" className="more" onClick={() => setAll((x) => !x)}>{all ? "닫기" : "다른 이유"}</button>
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
