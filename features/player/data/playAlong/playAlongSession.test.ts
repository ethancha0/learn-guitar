import { describe, expect, it } from "vitest";
import { PlayAlongSession, TIMING_WINDOW_CONFIG, type ScoreNote } from "./playAlongSession";

/** Notes every half second starting at t=1, bars of 4 notes. */
function song(midis: number[]): ScoreNote[] {
  return midis.map((midi, i) => ({
    id: i,
    scoreTime: 1 + i * 0.5,
    audioTime: 1 + i * 0.5,
    midi,
    bar: 1 + Math.floor(i / 4),
  }));
}

const at = (i: number) => 1 + i * 0.5;

describe("pluck judging", () => {
  it("scores right notes by timing", () => {
    const s = new PlayAlongSession(song([28, 28, 33, 33]));
    s.begin(0);
    expect(s.pluck({ mediaTime: at(0) + 0.01, midi: 28 })[0].verdict).toBe("perfect");
    expect(s.pluck({ mediaTime: at(1) + 0.09, midi: 28 })[0].verdict).toBe("good");
    const early = s.pluck({ mediaTime: at(2) - 0.15, midi: 33 })[0];
    expect(early.verdict).toBe("early");
    expect(early.offsetMs).toBe(-150);
    expect(s.pluck({ mediaTime: at(3) + 0.18, midi: 33 })[0].verdict).toBe("late");
  });

  it("calls the wrong pitch wrong, but a right pluck inside the window fixes it", () => {
    const s = new PlayAlongSession(song([28, 33]));
    s.begin(0);
    const wrong = s.pluck({ mediaTime: at(0) + 0.02, midi: 30 })[0];
    expect(wrong.verdict).toBe("wrong");
    expect(wrong.final).toBe(false);
    const fixed = s.pluck({ mediaTime: at(0) + 0.12, midi: 28 })[0];
    expect(fixed.verdict).toBe("good");
    expect(fixed.final).toBe(true);
  });

  it("settles an uncorrected wrong note as wrong and an unheard one as a miss", () => {
    const s = new PlayAlongSession(song([28, 33]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 30 });
    const settled = s.advance(at(1) + 1);
    expect(settled.map((r) => [r.id, r.verdict, r.final])).toEqual([
      [0, "wrong", true],
      [1, "miss", true],
    ]);
  });

  it("treats a wrong octave as wrong", () => {
    const s = new PlayAlongSession(song([28]));
    s.begin(0);
    expect(s.pluck({ mediaTime: at(0), midi: 40 })[0].verdict).toBe("wrong");
  });

  it("ignores plucks with no note nearby", () => {
    const s = new PlayAlongSession(song([28, 28]));
    s.begin(0);
    expect(s.pluck({ mediaTime: at(0) + 0.25, midi: 28 })).toEqual([]);
    expect(s.pluck({ mediaTime: 0.2, midi: 28 })).toEqual([]);
    expect(s.summary().judged).toBe(0);
  });

  it("gives a fast repeat to the nearer note", () => {
    const notes: ScoreNote[] = [0, 0.15].map((d, i) => ({
      id: i, scoreTime: 1 + d, audioTime: 1 + d, midi: 28,
    }));
    const s = new PlayAlongSession(notes);
    s.begin(0);
    expect(s.pluck({ mediaTime: 1.14, midi: 28 })[0].id).toBe(1);
    expect(s.pluck({ mediaTime: 1.0, midi: 28 })[0].id).toBe(0);
  });

  it("lets either note of a chord clear both", () => {
    const notes: ScoreNote[] = [
      { id: 0, scoreTime: 1, audioTime: 1, midi: 28 },
      { id: 1, scoreTime: 1, audioTime: 1, midi: 35 },
    ];
    const s = new PlayAlongSession(notes);
    s.begin(0);
    const changed = s.pluck({ mediaTime: 1.01, midi: 35 });
    expect(changed.map((r) => r.id).sort()).toEqual([0, 1]);
    expect(changed.every((r) => r.verdict === "perfect")).toBe(true);
  });

  it("does not judge a note twice", () => {
    const s = new PlayAlongSession(song([28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 28 });
    expect(s.pluck({ mediaTime: at(0) + 0.02, midi: 28 })).toEqual([]);
  });
});

describe("playback rate", () => {
  it("measures real milliseconds at half speed", () => {
    const s = new PlayAlongSession(song([28]));
    s.begin(0, 0.5);
    // 0.08 s late in the recording is 0.16 s late in real time at half speed.
    const r = s.pluck({ mediaTime: at(0) + 0.08, midi: 28 })[0];
    expect(r.offsetMs).toBe(160);
    expect(r.verdict).toBe("late");
  });

  it("measures the miss deadline in real time, not recording time", () => {
    const s = new PlayAlongSession(song([28]));
    s.begin(0, 0.5);
    // 0.35 s real = 0.175 s of recording at half speed.
    expect(s.advance(at(0) + 0.15)).toEqual([]);
    expect(s.advance(at(0) + 0.18)[0].verdict).toBe("miss");
  });
});

describe("advance", () => {
  it("only misses notes whose window and grace have passed", () => {
    const s = new PlayAlongSession(song([28, 28, 28]));
    s.begin(0);
    expect(s.advance(at(0) + 0.3)).toEqual([]);
    expect(s.advance(at(0) + 0.36).map((r) => r.id)).toEqual([0]);
    expect(s.advance(at(0) + 0.36)).toEqual([]);
  });

  it("finish settles everything still open", () => {
    const s = new PlayAlongSession(song([28, 28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 28 });
    expect(s.finish().map((r) => r.verdict)).toEqual(["miss"]);
  });
});

describe("settleBefore", () => {
  it("settles passed notes now but leaves later ones open", () => {
    const s = new PlayAlongSession(song([28, 28, 28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 30 });
    const settled = s.settleBefore(at(1) + 0.01);
    expect(settled.map((r) => [r.id, r.verdict])).toEqual([
      [0, "wrong"],
      [1, "miss"],
    ]);
    expect(s.result(2)).toBeNull();
  });

  it("uses the configured grace for plain advance", () => {
    const s = new PlayAlongSession(song([28]));
    s.begin(0);
    s.setGrace(0.5);
    expect(s.advance(at(0) + 0.4)).toEqual([]);
    expect(s.advance(at(0) + 0.71)).toHaveLength(1);
  });
});

describe("seek and begin", () => {
  it("does not count notes skipped by starting late", () => {
    const s = new PlayAlongSession(song([28, 28, 28, 28]));
    s.begin(at(2));
    s.finish();
    expect(s.summary().judged).toBe(2);
    expect(s.summary().miss).toBe(2);
  });

  it("clears marks ahead of a seek and skips what it leaves behind", () => {
    const s = new PlayAlongSession(song([28, 28, 28, 28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 28 });
    s.pluck({ mediaTime: at(1), midi: 28 });
    s.pluck({ mediaTime: at(2), midi: 28 });
    const cleared = s.seek(at(1));
    expect(cleared.sort()).toEqual([1, 2]);
    expect(s.result(0)?.verdict).toBe("perfect");
    expect(s.result(1)).toBeNull();
    s.finish();
    expect(s.summary().hits).toBe(1);
  });

  it("starts fresh on begin, as for a new loop pass", () => {
    const s = new PlayAlongSession(song([28, 28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 28 });
    s.begin(0);
    expect(s.allResults()).toEqual([]);
  });
});

describe("summary", () => {
  it("counts verdicts, accuracy, timing and streaks", () => {
    const s = new PlayAlongSession(song([28, 28, 28, 28, 28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0) + 0.02, midi: 28 });
    s.pluck({ mediaTime: at(1) - 0.02, midi: 28 });
    s.pluck({ mediaTime: at(2), midi: 30 });
    s.pluck({ mediaTime: at(3) + 0.1, midi: 28 });
    s.finish();
    const sum = s.summary();
    expect(sum.judged).toBe(5);
    expect(sum.hits).toBe(3);
    expect(sum.wrong).toBe(1);
    expect(sum.miss).toBe(1);
    expect(sum.accuracy).toBeCloseTo(0.6);
    expect(sum.bestStreak).toBe(2);
    expect(sum.currentStreak).toBe(0);
    expect(sum.meanOffsetMs).toBeCloseTo((20 - 20 + 100) / 3, 5);
  });

  it("names the most frequent mistake", () => {
    const s = new PlayAlongSession(song([31, 31, 31, 28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 30 });
    s.pluck({ mediaTime: at(1), midi: 30 });
    s.pluck({ mediaTime: at(2), midi: 29 });
    s.pluck({ mediaTime: at(3), midi: 33 });
    s.finish();
    expect(s.summary().topMistake).toEqual({ wantedMidi: 31, playedMidi: 30, count: 2 });
  });

  it("flags weak bars and offers the longest run to loop", () => {
    const midis = Array(16).fill(28);
    const s = new PlayAlongSession(song(midis));
    s.begin(0);
    // Bars 1 and 4 clean; bars 2 and 3 mostly missed.
    for (let i = 0; i < 16; i++) {
      const bar = Math.floor(i / 4) + 1;
      if (bar === 1 || bar === 4 || i % 4 === 0) s.pluck({ mediaTime: at(i), midi: 28 });
    }
    s.finish();
    const sum = s.summary();
    expect(sum.weakBars).toEqual([2, 3]);
    expect(sum.weakRange).toEqual({ from: 2, to: 3 });
    expect(sum.bars.find((b) => b.bar === 1)).toEqual({ bar: 1, hits: 4, total: 4 });
  });

  it("is empty before anything is judged", () => {
    const s = new PlayAlongSession(song([28]));
    s.begin(0);
    expect(s.summary().accuracy).toBe(0);
    expect(s.summary().weakRange).toBeNull();
  });
});

describe("timing only and unclear plucks", () => {
  it("counts a pluck with no pitch as the nearest note, on timing alone", () => {
    const s = new PlayAlongSession(song([28, 33]));
    s.begin(0);
    const r = s.pluck({ mediaTime: at(0) + 0.01, midi: null })[0];
    expect(r.verdict).toBe("perfect");
    expect(r.final).toBe(true);
    expect(s.pluck({ mediaTime: at(1) - 0.15, midi: null })[0].verdict).toBe("early");
  });

  it("lets a pitchless pluck fix a provisional wrong note", () => {
    const s = new PlayAlongSession(song([28]));
    s.begin(0);
    s.pluck({ mediaTime: at(0), midi: 30 });
    expect(s.pluck({ mediaTime: at(0) + 0.05, midi: null })[0].verdict).toBe("perfect");
  });
});

describe("timing windows", () => {
  it("is more forgiving when relaxed or loose", () => {
    const offset = 0.15;
    const verdictFor = (w: keyof typeof TIMING_WINDOW_CONFIG) => {
      const s = new PlayAlongSession(song([28]), TIMING_WINDOW_CONFIG[w]);
      s.begin(0);
      return s.pluck({ mediaTime: at(0) + offset, midi: 28 })[0]?.verdict ?? "ignored";
    };
    expect(verdictFor("tight")).toBe("late");
    expect(verdictFor("normal")).toBe("late");
    expect(verdictFor("relaxed")).toBe("good");
    expect(verdictFor("loose")).toBe("good");
  });

  it("counts a pluck further off the beat when loose", () => {
    const off = 0.3;
    const tight = new PlayAlongSession(song([28]), TIMING_WINDOW_CONFIG.normal);
    tight.begin(0);
    expect(tight.pluck({ mediaTime: at(0) + off, midi: 28 })).toEqual([]);
    const loose = new PlayAlongSession(song([28]), TIMING_WINDOW_CONFIG.loose);
    loose.begin(0);
    expect(loose.pluck({ mediaTime: at(0) + off, midi: 28 })[0].verdict).toBe("late");
  });

  it("can change windows mid-run", () => {
    const s = new PlayAlongSession(song([28, 28]));
    s.begin(0);
    expect(s.pluck({ mediaTime: at(0) + 0.1, midi: 28 })[0].verdict).toBe("good");
    s.setWindows(TIMING_WINDOW_CONFIG.loose);
    expect(s.pluck({ mediaTime: at(1) + 0.1, midi: 28 })[0].verdict).toBe("perfect");
  });
});
