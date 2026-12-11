import { describe, expect, it } from "vitest";
import {
  StabilityMonitor,
  diagnoseStop,
  fasterSpeed,
  isCleanPass,
  slowerSpeed,
  verdictWeight,
  type RecentNote,
} from "./stability";
import type { Verdict } from "./playAlongSession";

const n = (verdict: Verdict, offsetMs: number | null = 0): RecentNote => ({ verdict, offsetMs });

describe("StabilityMonitor", () => {
  it("weighs verdicts", () => {
    expect(verdictWeight("perfect")).toBe(0);
    expect(verdictWeight("good")).toBe(0);
    expect(verdictWeight("early")).toBe(0.5);
    expect(verdictWeight("late")).toBe(0.5);
    expect(verdictWeight("wrong")).toBe(1);
    expect(verdictWeight("miss")).toBe(1);
  });

  it("never trips before the minimum number of notes", () => {
    const m = new StabilityMonitor("strict");
    for (let i = 0; i < 7; i++) expect(m.push(n("miss", null)).tripped).toBe(false);
    expect(m.push(n("miss", null)).tripped).toBe(true);
  });

  it.each([
    ["relaxed", 10],
    ["normal", 7],
    ["strict", 5],
  ] as const)("%s trips at a weighted sum of %i", (mode, limit) => {
    const m = new StabilityMonitor(mode);
    for (let i = 0; i < 8; i++) m.push(n("perfect"));
    let last = m.state();
    for (let i = 0; i < limit - 1; i++) last = m.push(n("miss", null));
    expect(last.tripped).toBe(false);
    expect(m.push(n("miss", null)).tripped).toBe(true);
  });

  it("counts slow-ish notes as half", () => {
    const m = new StabilityMonitor("normal");
    for (let i = 0; i < 13; i++) m.push(n("late", 150));
    expect(m.state().tripped).toBe(false);
    expect(m.push(n("late", 150)).tripped).toBe(true);
  });

  it("only remembers the last 16 notes", () => {
    const m = new StabilityMonitor("normal");
    for (let i = 0; i < 6; i++) m.push(n("miss", null));
    for (let i = 0; i < 16; i++) m.push(n("perfect"));
    expect(m.state().sum).toBe(0);
    expect(m.state().count).toBe(16);
  });

  it("never trips when off and keeps steady at 1", () => {
    const m = new StabilityMonitor("off");
    for (let i = 0; i < 30; i++) m.push(n("miss", null));
    expect(m.state().tripped).toBe(false);
    expect(m.state().steady).toBe(1);
  });

  it("drains the steady bar toward the limit", () => {
    const m = new StabilityMonitor("normal");
    expect(m.state().steady).toBe(1);
    for (let i = 0; i < 3; i++) m.push(n("miss", null));
    expect(m.state().steady).toBeCloseTo(1 - 3 / 7);
  });

  it("resets, and switches mode live", () => {
    const m = new StabilityMonitor("relaxed");
    for (let i = 0; i < 9; i++) m.push(n("miss", null));
    expect(m.state().tripped).toBe(false);
    m.setMode("normal");
    expect(m.state().tripped).toBe(true);
    m.reset();
    expect(m.state()).toMatchObject({ sum: 0, count: 0, tripped: false });
  });
});

describe("diagnoseStop", () => {
  it("blames the setup when nothing was heard", () => {
    expect(diagnoseStop([n("miss", null), n("miss", null)], false).cause).toBe("silence");
    expect(diagnoseStop(Array(10).fill(n("miss", null)), true).cause).toBe("silence");
  });

  it("blames the delay when every note lands about the same distance off", () => {
    const recent = [140, 150, 145, 155, 148, 142, 150, 146].map((o) => n("late", o));
    const d = diagnoseStop(recent, true);
    expect(d.cause).toBe("lag");
    expect(d.medianOffsetMs).toBeGreaterThan(140);
  });

  it("calls scattered timing playing, not lag", () => {
    const recent = [-150, 140, -120, 160, 20, -90, 130, -140].map((o) =>
      n(o < -100 ? "early" : o > 100 ? "late" : "good", o),
    );
    expect(diagnoseStop(recent, true).cause).toBe("playing");
  });

  it("does not call a small consistent offset lag", () => {
    const recent = Array.from({ length: 8 }, () => n("good", 40));
    expect(diagnoseStop(recent, true).cause).toBe("playing");
  });
});

describe("practice speed", () => {
  it("goes 10 points down, never below 50", () => {
    expect(slowerSpeed(85)).toBe(75);
    expect(slowerSpeed(55)).toBe(50);
    expect(slowerSpeed(50)).toBe(50);
  });

  it("climbs back 5 at a time, up to where you started", () => {
    expect(fasterSpeed(75, 85)).toBe(80);
    expect(fasterSpeed(80, 85)).toBe(85);
    expect(fasterSpeed(85, 85)).toBe(85);
  });

  it("calls a pass clean at 90% over at least 8 notes", () => {
    expect(isCleanPass({ judged: 8, accuracy: 0.9 })).toBe(true);
    expect(isCleanPass({ judged: 8, accuracy: 0.89 })).toBe(false);
    expect(isCleanPass({ judged: 5, accuracy: 1 })).toBe(false);
  });
});
