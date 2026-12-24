"use client";

import { useState } from "react";
import sample from "@/data/sample/journal.json";
import {
  aiInput,
  checkReply,
  confirmedRecord,
  FIELD_KO,
  FIELDS,
  pieces,
  SECTION_KO,
  SECTIONS,
  type Journal,
} from "@/lib/domain/journal";

// Everything typed here stays in this browser tab. Nothing is saved or sent.
export default function JournalDemo() {
  const [journal, setJournal] = useState<Journal>(sample.sections);
  const [locked, setLocked] = useState(false);
  const [confirmed, setConfirmed] = useState<ReadonlySet<number>>(new Set());

  const empty = SECTIONS.every((s) => !journal[s].trim());
  const { kept, dropped } = checkReply(sample.aiReply, journal);
  const record = confirmedRecord(journal, kept, confirmed);

  function toggle(i: number) {
    setConfirmed((old) => {
      const next = new Set(old);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  }
  function reset() {
    setJournal(sample.sections);
    setLocked(false);
    setConfirmed(new Set());
  }

  if (!locked) {
    return (
      <>
        {SECTIONS.map((s) => (
          <label key={s} className="field">
            <span>
              {SECTION_KO[s]}
              {s === "gratitude" && <small>AI에 보내지 않음</small>}
            </span>
            <textarea value={journal[s]} rows={s === "free" ? 4 : 2} maxLength={1000} onChange={(e) => setJournal({ ...journal, [s]: e.target.value })} />
          </label>
        ))}
        <button type="button" className="btn" disabled={empty} onClick={() => setLocked(true)}>일기 잠그기</button>
        <p className="muted">잠그면 원문은 더 고칠 수 없습니다. 글을 조금 바꾼 뒤 잠가 보세요. 원문과 달라진 인용은 버려집니다.</p>
      </>
    );
  }

  return (
    <>
      <section>
        <div className="section-title"><b>잠근 원문</b><span className="right">칠한 곳은 AI가 따온 글</span></div>
        <div className="card">
          {SECTIONS.filter((s) => journal[s].trim()).map((s) => (
            <div key={s} className="origin">
              <small>{SECTION_KO[s]}{s === "gratitude" && " · AI에 보내지 않음"}</small>
              <p className="journal-text">
                {pieces(journal[s], kept.filter((q) => q.section === s)).map((p, i) => (p.quoted ? <mark key={i}>{p.text}</mark> : p.text))}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="section-title"><b>AI가 따온 글</b><span className="right">눌러서 확인</span></div>
        <div className="card">
          {FIELDS.map((f) => (
            <div key={f} className="origin">
              <small>{FIELD_KO[f]}</small>
              {kept.every((q) => q.field !== f) && <p className="muted">기록 없음</p>}
              {kept.map((q, i) =>
                q.field === f ? (
                  <button key={i} type="button" className="quote" aria-pressed={confirmed.has(i)} onClick={() => toggle(i)}>
                    <span>{q.quote}</span>
                    <small>{confirmed.has(i) ? "확인함" : "자동 · 미검토"}</small>
                  </button>
                ) : null,
              )}
            </div>
          ))}
        </div>
        <p className="muted">프로그램은 글자가 원문과 같은지만 봅니다. 칸이 맞는지, 뜻이 바뀌지 않았는지는 사람이 보고 확인합니다.</p>
      </section>

      {dropped.length > 0 && (
        <section>
          <div className="section-title"><b>버린 글</b><span className="right">원문에 없음 {dropped.length}개</span></div>
          <div className="card">
            {dropped.map((x, i) => <p key={i} className="dropped">{x}</p>)}
            <p className="muted">그럴듯해도 쓴 적이 없는 문장입니다. 비슷하게 고치지 않고 버립니다.</p>
          </div>
        </section>
      )}

      <section>
        <div className="section-title"><b>기록이 된 것</b><span className="right">tier 2 · 사람이 확정</span></div>
        <div className="card card-human">
          <Row label="결정" items={record.decisions} />
          {FIELDS.map((f) => <Row key={f} label={FIELD_KO[f]} items={record[f]} />)}
        </div>
        <p className="muted">「결정:」으로 시작하는 줄은 AI 없이 규칙으로 뽑습니다. 나머지는 위에서 직접 확인한 글만 들어옵니다.</p>
      </section>

      <details>
        <summary className="muted">AI에게 보내는 글 그대로 보기</summary>
        <pre className="card context">{aiInput(journal) || "보낼 글이 없습니다."}</pre>
      </details>

      <button type="button" className="pick reset" onClick={reset}>처음부터 다시 보기</button>
    </>
  );
}

function Row({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="journal-row">
      <span>{label}</span>
      <span className={items.length ? "values" : "values muted"}>{items.length ? items.join(" / ") : "—"}</span>
    </div>
  );
}
