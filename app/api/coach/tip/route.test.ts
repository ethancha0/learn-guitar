import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CoachClient } from "@/lib/coach/claude";
import type { AttemptReport, TipDraft } from "@/features/player/data/playAlong/report";

const fake = vi.hoisted(() => ({
  client: null as CoachClient | null,
  user: null as { id: string } | null,
}));

vi.mock("@/lib/coach/claude", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/coach/claude")>()),
  coachClient: () => fake.client,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: fake.user } }) } }),
}));

const { POST } = await import("./route");

const report: AttemptReport = {
  schemaVersion: 1,
  context: "song_end",
  song: {
    title: "Song",
    artist: "Band",
    track: { name: "Bass", stringCount: 4, tuning: ["E", "A", "D", "G"] },
    timeSignatures: [{ fromBar: 1, sig: "4/4" }],
    barCount: 16,
  },
  player: null,
  coveredBars: { from: 1, to: 16 },
  speed: { playbackPercent: 80, targetPercent: 100 },
  tempo: { writtenBpm: 120, recordingBpm: 122, effectiveBpm: 98, beatMs: 612 },
  sync: { method: "dtw", lowConfidenceBars: [] },
  detection: {
    checkNotes: false,
    latencySource: "calibrated",
    window: { perfectMs: 90, goodMs: 170, hitMs: 260 },
  },
  countInEnabled: false,
  judged: 40,
  accuracyPct: 60,
  verdicts: { perfect: 20, good: 4, early: 0, late: 0, wrong: 0, miss: 16 },
  timing: { meanOffsetMs: 10, spreadMs: 30 },
  bestStreak: 9,
  weakRange: { from: 5, to: 6 },
  topMistake: null,
  stop: null,
  patterns: [
    {
      id: "p1", kind: "position_shift", label: "Notes after a shift of 4+ frets", n: 8,
      accuracyPct: 40, restAccuracyPct: 70, meanOffsetMs: null, restMeanOffsetMs: 5,
      bars: [5, 6], example: "fret 3 → 8 on A in bar 5",
    },
  ],
  troubleNotes: {
    columns: ["bar", "occurrence", "beat", "string", "fret", "pitch", "durationBeats", "timingOnly", "verdict", "offsetMs", "played"],
    rows: [[5, 1, 3, null, 8, "F2", 0.5, false, "miss", null, null]],
  },
  recentAttempts: {
    columns: ["context", "coveredFrom", "coveredTo", "speedPercent", "accuracyPct", "meanOffsetMs", "judged"],
    rows: [],
  },
};

const draft: TipDraft = {
  primaryFocus: "tempo",
  headline: "Slow it down to lock it in",
  summary: "60% of 40 notes landed.",
  drills: [{ patternId: "p1", title: "Practise the shift", steps: "Play the shift alone." }],
  encouragement: "Good start.",
};

const claudeText = {
  headline: "Nail the bar 5 shift",
  summary: "Most misses come right after the jump from fret 3 to 8 on A in bar 5.",
  drills: [{ patternId: "p1", title: "Shift pairs", steps: "Play fret 3 then 8 on A, 10 times at 60%." }],
  encouragement: "Your groove outside the shift is steady.",
};

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/coach/tip", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

function replying(text: string, stop_reason = "end_turn"): CoachClient {
  return {
    messages: {
      create: async () =>
        ({ content: [{ type: "text", text }], stop_reason }) as never,
    },
  };
}

beforeEach(() => {
  fake.client = null;
  fake.user = null;
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/coach/tip", () => {
  it("needs a signed-in user when accounts are on", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test");
    const res = await post({ report, draft });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Sign in to use the coach." });

    fake.user = { id: "u1" };
    expect((await post({ report, draft })).status).toBe(200);
  });

  it("rejects bad bodies", async () => {
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ report: { ...report, accuracyPct: 900 }, draft })).status).toBe(400);
    expect((await post({ report, draft: { ...draft, primaryFocus: "vibes" } })).status).toBe(400);
    expect(
      (await post({ report, draft: { ...draft, drills: [{ patternId: "p7", title: "x", steps: "y" }] } })).status,
    ).toBe(400);
    expect((await post({ report: { ...report, padding: "x".repeat(70_000) }, draft })).status).toBe(413);
  });

  it("stays local without a key", async () => {
    const res = await post({ report, draft });
    expect(await res.json()).toEqual({ text: null, source: "local" });
  });

  it.each([
    ["an API error", { messages: { create: async () => { throw new Error("boom"); } } }],
    ["a refusal", replying(JSON.stringify(claudeText), "refusal")],
    ["an invented pattern id", replying(JSON.stringify({ ...claudeText, drills: [{ patternId: "p9", title: "x", steps: "y" }] }))],
    ["text that is not JSON", replying("Sure! Here's a tip")],
  ])("stays local on %s", async (_name, client) => {
    fake.client = client as CoachClient;
    expect(await (await post({ report, draft })).json()).toEqual({ text: null, source: "local" });
  });

  it("returns only Claude's text, never focus or buttons", async () => {
    fake.client = replying(JSON.stringify(claudeText));
    const data = await (await post({ report, draft })).json();
    expect(data).toEqual({ text: claudeText, source: "claude" });
    expect(data.text).not.toHaveProperty("actions");
    expect(data.text).not.toHaveProperty("primaryFocus");
  });
});
