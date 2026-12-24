"use client";

import { useState } from "react";
import { replyBadge, type CoachReply } from "@/lib/domain/coach";
import { say, type Lang } from "@/lib/lang";

type Msg = { role: "user"; text: string } | ({ role: "ai" } & CoachReply);

export default function CoachChat({ lang }: { lang: Lang }) {
  const t = say(lang);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState(
    t("I did intervals yesterday and my legs feel heavy. Should I still do my tempo run?", "어제 인터벌 했더니 오늘 다리가 좀 무거워. 계획대로 템포런 해도 될까?"),
  );
  const [busy, setBusy] = useState(false);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setBusy(true);
    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, lang }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const reply = (await res.json()) as CoachReply;
      setMsgs((m) => [...m, { role: "ai", ...reply }]);
    } catch {
      setMsgs((m) => [...m, { role: "ai", text: t("No answer came back.", "응답을 받지 못했어요."), evidence: [] }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="chat">
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="bubble user">{m.text}</div>
          ) : (
            <div key={i} className="bubble ai">
              {m.source && (
                <div className={`badge ${m.source === "grok" ? "badge-llm" : "badge-demo"}`}>{replyBadge(m, lang)}</div>
              )}
              {m.text}
              {m.evidence.length > 0 && (
                <ul className="evidence">
                  {t("Evidence:", "근거:")}
                  {m.evidence.map((e, k) => (
                    <li key={k}>{e.tier === 3 ? t("⌚ Measured (tier 3)", "⌚ 측정(tier 3)") : t("✍️ Journal (tier 2)", "✍️ 일기(tier 2)")} · {e.label}</li>
                  ))}
                </ul>
              )}
            </div>
          ),
        )}
      </div>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("Type a message", "메시지를 입력하세요")} />
        <button type="submit" disabled={busy || !input.trim()}>{t("Send", "전송")}</button>
      </form>
    </>
  );
}
