"use client";

import { useState } from "react";
import sampleKo from "@/data/sample/journal.json";
import sampleEn from "@/data/sample/journal.en.json";
import {
  aiInput,
  checkReply,
  confirmedRecord,
  FIELD_NAME,
  FIELDS,
  pieces,
  SECTION_NAME,
  SECTIONS,
  type Journal,
} from "@/lib/domain/journal";
import { say, type Lang } from "@/lib/lang";

// Everything typed here stays in this browser tab. Nothing is saved or sent.
export default function JournalDemo({ lang }: { lang: Lang }) {
  const t = say(lang);
  const sample = lang === "ko" ? sampleKo : sampleEn;
  const sectionName = SECTION_NAME[lang];
  const fieldName = FIELD_NAME[lang];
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
              {sectionName[s]}
              {s === "gratitude" && <small>{t("not sent to the AI", "AI에 보내지 않음")}</small>}
            </span>
            <textarea value={journal[s]} rows={s === "free" ? 4 : 2} maxLength={1000} onChange={(e) => setJournal({ ...journal, [s]: e.target.value })} />
          </label>
        ))}
        <button type="button" className="btn" disabled={empty} onClick={() => setLocked(true)}>{t("Lock the journal", "일기 잠그기")}</button>
        <p className="muted">
          {t(
            "Once locked, the text can't be changed. Try changing a word before you lock it: quotes that no longer match are dropped.",
            "잠그면 원문은 더 고칠 수 없습니다. 글을 조금 바꾼 뒤 잠가 보세요. 원문과 달라진 인용은 버려집니다.",
          )}
        </p>
      </>
    );
  }

  return (
    <>
      <section>
        <div className="section-title"><b>{t("Locked text", "잠근 원문")}</b><span className="right">{t("Highlighted: quoted by the AI", "칠한 곳은 AI가 따온 글")}</span></div>
        <div className="card">
          {SECTIONS.filter((s) => journal[s].trim()).map((s) => (
            <div key={s} className="origin">
              <small>{sectionName[s]}{s === "gratitude" && t(" · not sent to the AI", " · AI에 보내지 않음")}</small>
              <p className="journal-text">
                {pieces(journal[s], kept.filter((q) => q.section === s)).map((p, i) => (p.quoted ? <mark key={i}>{p.text}</mark> : p.text))}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="section-title"><b>{t("What the AI quoted", "AI가 따온 글")}</b><span className="right">{t("Tap to confirm", "눌러서 확인")}</span></div>
        <div className="card">
          {FIELDS.map((f) => (
            <div key={f} className="origin">
              <small>{fieldName[f]}</small>
              {kept.every((q) => q.field !== f) && <p className="muted">{t("Not recorded", "기록 없음")}</p>}
              {kept.map((q, i) =>
                q.field === f ? (
                  <button key={i} type="button" className="quote" aria-pressed={confirmed.has(i)} onClick={() => toggle(i)}>
                    <span>{q.quote}</span>
                    <small>{confirmed.has(i) ? t("Confirmed", "확인함") : t("Auto · not reviewed", "자동 · 미검토")}</small>
                  </button>
                ) : null,
              )}
            </div>
          ))}
        </div>
        <p className="muted">
          {t(
            "The program only checks that the letters match. Whether a quote is in the right field and still means the same is for a person to check.",
            "프로그램은 글자가 원문과 같은지만 봅니다. 칸이 맞는지, 뜻이 바뀌지 않았는지는 사람이 보고 확인합니다.",
          )}
        </p>
      </section>

      {dropped.length > 0 && (
        <section>
          <div className="section-title"><b>{t("Dropped", "버린 글")}</b><span className="right">{t(`${dropped.length} not in the text`, `원문에 없음 ${dropped.length}개`)}</span></div>
          <div className="card">
            {dropped.map((x, i) => <p key={i} className="dropped">{x}</p>)}
            <p className="muted">
              {t(
                "These aren't in the text the AI was given, however plausible they sound. They are dropped, not corrected.",
                "그럴듯해도 AI가 받은 원문에는 없는 글입니다. 비슷하게 고치지 않고 버립니다.",
              )}
            </p>
          </div>
        </section>
      )}

      <section>
        <div className="section-title"><b>{t("What became a record", "기록이 된 것")}</b><span className="right">{t("tier 2 · confirmed by a person", "tier 2 · 사람이 확정")}</span></div>
        <div className="card card-human">
          <Row label={t("Decisions", "결정")} items={record.decisions} />
          {FIELDS.map((f) => <Row key={f} label={fieldName[f]} items={record[f]} />)}
        </div>
        <p className="muted">
          {t(
            "Lines that start with \"Decision:\" (or 결정:) are read by a plain rule, without the AI. Everything else is here only because you confirmed it above.",
            "「결정:」이나 「Decision:」으로 시작하는 줄은 AI 없이 규칙으로 뽑습니다. 나머지는 위에서 직접 확인한 글만 들어옵니다.",
          )}
        </p>
      </section>

      <details>
        <summary className="muted">{t("See exactly what the AI is sent", "AI에게 보내는 글 그대로 보기")}</summary>
        <pre className="card context">{aiInput(journal, lang) || t("Nothing to send.", "보낼 글이 없습니다.")}</pre>
      </details>

      <button type="button" className="pick reset" onClick={reset}>{t("Start again", "처음부터 다시 보기")}</button>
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
