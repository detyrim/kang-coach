import { sampleSnapshot } from "@/lib/snapshot";
import { coachAnswer, grokOptionsFromEnv } from "@/lib/server/grok";

// Coach endpoint. Sample data only.
// With an xAI key in the server env → Grok answers. No key or a failed call → rule-based demoReply.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { message?: unknown; lang?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.slice(0, 500) : "";
  if (!message.trim()) {
    return Response.json({ error: "message is required" }, { status: 400 });
  }
  const lang = body?.lang === "en" ? "en" : "ko"; // the page always sends it
  return Response.json(await coachAnswer(message, sampleSnapshot(lang), { ...grokOptionsFromEnv(), lang }));
}
