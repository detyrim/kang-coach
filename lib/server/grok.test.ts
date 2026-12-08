import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildCoachContext, COACH_RULES, demoReply, replyBadge } from "@/lib/domain/coach";
import { sampleSnapshot } from "@/lib/snapshot";
import { POST } from "@/app/api/coach/route";
import { coachAnswer, DEFAULT_XAI_MODEL, grokOptionsFromEnv, XAI_KEY_ENV, XAI_URL } from "./grok";

// All tests use a fake fetch. No real key, no network.
const snap = sampleSnapshot();
const Q = "어제 인터벌 했더니 오늘 다리가 좀 무거워. 계획대로 템포런 해도 될까?";
const FAKE_KEY = "test-not-a-real-key";

function okFetch(text: string) {
  return vi.fn(async () =>
    Response.json({
      id: "resp_1",
      status: "completed",
      output: [
        { type: "reasoning", summary: [] },
        { type: "message", role: "assistant", content: [{ type: "output_text", text }] },
      ],
    }),
  );
}

function post(message: string) {
  return POST(new Request("http://localhost/api/coach", { method: "POST", body: JSON.stringify({ message }) }));
}

describe("/api/coach without a key (SPEC 2)", () => {
  let saved: string | undefined;
  beforeEach(() => {
    saved = process.env[XAI_KEY_ENV];
    delete process.env[XAI_KEY_ENV];
  });
  afterEach(() => {
    if (saved !== undefined) process.env[XAI_KEY_ENV] = saved;
  });

  afterEach(() => vi.restoreAllMocks());

  it("answers with the same demoReply as before, marked as demo", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      throw new Error("network must not be used");
    });
    const res = await post(Q);
    const body = await res.json();
    expect(body).toEqual({ ...demoReply(Q, snap), source: "demo" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("still rejects an empty message", async () => {
    expect((await post("  ")).status).toBe(400);
  });
});

describe("/api/coach with a key in the env (SPEC 3, 4)", () => {
  let saved: string | undefined;
  beforeEach(() => {
    saved = process.env[XAI_KEY_ENV];
    process.env[XAI_KEY_ENV] = FAKE_KEY;
  });
  afterEach(() => {
    if (saved === undefined) delete process.env[XAI_KEY_ENV];
    else process.env[XAI_KEY_ENV] = saved;
    vi.restoreAllMocks();
  });

  it("the route reads the key and returns Grok's answer with evidence", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockImplementation(okFetch("가볍게 가세요."));
    const body = await (await post(Q)).json();
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(XAI_URL);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string).instructions).toBe(COACH_RULES);
    expect(body.source).toBe("grok");
    expect(body.text).toBe("가볍게 가세요.");
    expect(body.evidence.length).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain(FAKE_KEY);
  });
});

describe("coachAnswer with a key (SPEC 3, 4)", () => {
  it("calls xAI with the context block and COACH_RULES", async () => {
    const f = okFetch("오늘은 가볍게 가세요.\n근거: HRV 58ms");
    await coachAnswer(Q, snap, { apiKey: FAKE_KEY, fetchImpl: f as unknown as typeof fetch });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(XAI_URL);
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${FAKE_KEY}`);
    const sent = JSON.parse(init.body as string);
    expect(sent.model).toBe(DEFAULT_XAI_MODEL);
    expect(sent.instructions).toBe(COACH_RULES);
    expect(sent.input[0].content).toContain(buildCoachContext(snap));
    expect(sent.input[0].content).toContain(Q);
    expect(sent.store).toBe(false);
  });

  it("returns Grok's text with evidence lines from both tiers", async () => {
    const r = await coachAnswer(Q, snap, { apiKey: FAKE_KEY, fetchImpl: okFetch("가볍게 Z2로 가세요.") as unknown as typeof fetch });
    expect(r.source).toBe("grok");
    expect(r.text).toBe("가볍게 Z2로 가세요.");
    expect(r.evidence.some((e) => e.tier === 3 && e.label.includes("HRV 58ms"))).toBe(true);
    expect(r.evidence.some((e) => e.tier === 2)).toBe(true);
    expect(replyBadge(r)).toBe(`Grok 답변 · ${DEFAULT_XAI_MODEL}`);
  });

  it("uses the model from the env when set", () => {
    expect(grokOptionsFromEnv({ [XAI_KEY_ENV]: " k ", XAI_MODEL: "grok-4.7" })).toEqual({ apiKey: "k", model: "grok-4.7" });
    expect(grokOptionsFromEnv({ [XAI_KEY_ENV]: "" }).apiKey).toBeUndefined();
  });
});

describe("coachAnswer falls back to demoReply (SPEC 5)", () => {
  const demo = { ...demoReply(Q, snap), source: "demo" };
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("on an HTTP error", async () => {
    const f = vi.fn(async () => new Response("rate limited", { status: 429 }));
    const r = await coachAnswer(Q, snap, { apiKey: FAKE_KEY, fetchImpl: f as unknown as typeof fetch });
    expect(r).toEqual(demo);
    expect(replyBadge(r)).toBe("데모 답변");
  });

  it("on a timeout", async () => {
    const hang = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason))),
    );
    const r = await coachAnswer(Q, snap, { apiKey: FAKE_KEY, timeoutMs: 20, fetchImpl: hang as unknown as typeof fetch });
    expect(r).toEqual(demo);
    expect(replyBadge(r)).toBe("데모 답변");
  });

  it("on an empty answer", async () => {
    const r = await coachAnswer(Q, snap, { apiKey: FAKE_KEY, fetchImpl: okFetch("  ") as unknown as typeof fetch });
    expect(r).toEqual(demo);
  });

  it("never logs the key", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const f = vi.fn(async () => new Response("", { status: 500 }));
    await coachAnswer(Q, snap, { apiKey: FAKE_KEY, fetchImpl: f as unknown as typeof fetch });
    expect(warn).toHaveBeenCalled();
    expect(JSON.stringify(warn.mock.calls)).not.toContain(FAKE_KEY);
  });
});
