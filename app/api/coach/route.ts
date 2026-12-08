import { demoReply } from "@/lib/domain/coach";
import { sampleSnapshot } from "@/lib/snapshot";

// Demo coach endpoint. Rule-based on sample data; no external API call.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { message?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.slice(0, 500) : "";
  if (!message.trim()) {
    return Response.json({ error: "message is required" }, { status: 400 });
  }
  return Response.json(demoReply(message, sampleSnapshot()));
}
