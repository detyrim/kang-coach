import type { CoachReply } from "./domain/coach";
import type { Lang } from "./lang";

/** Asks the coach. The web demo has no server, so the fixed rules answer in the browser and nothing is sent. */
export async function askCoach(message: string, lang: Lang): Promise<CoachReply> {
  if (process.env.NEXT_PUBLIC_DEMO) {
    const [{ demoReply }, { sampleSnapshot }] = await Promise.all([import("./domain/coach"), import("./snapshot")]);
    return { ...demoReply(message.slice(0, 500), sampleSnapshot(lang), lang), source: "demo" };
  }
  const res = await fetch("/api/coach", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, lang }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as CoachReply;
}
