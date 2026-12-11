/**
 * "Stop early" for play along: when too many recent notes slip, the run ends
 * and suggests slowing down or resting, like failing out in a rhythm game but
 * kinder. Pure.
 *
 * Weighted over the last 16 judged notes: missed or wrong = 1, early or late
 * = 0.5, on time or close = 0. It trips once enough notes have been judged
 * (never from a handful of nervous first notes).
 */

import type { Verdict } from "./playAlongSession";

export type StopMode = "off" | "relaxed" | "normal" | "strict";

export const STOP_MODES: readonly StopMode[] = ["off", "relaxed", "normal", "strict"];
export const DEFAULT_STOP_MODE: StopMode = "relaxed";
export const STOP_LIMITS: Record<StopMode, number> = {
  off: Infinity,
  relaxed: 10,
  normal: 7,
  strict: 5,
};
export const STABILITY_WINDOW = 16;
export const STABILITY_MIN_NOTES = 8;

export function verdictWeight(v: Verdict): number {
  if (v === "miss" || v === "wrong") return 1;
  if (v === "early" || v === "late") return 0.5;
  return 0;
}

export interface RecentNote {
  verdict: Verdict;
  offsetMs: number | null;
}

export interface StabilityState {
  sum: number;
  count: number;
  /** 1 = rock steady, 0 = at the limit. */
  steady: number;
  tripped: boolean;
}

export class StabilityMonitor {
  private recent: RecentNote[] = [];

  constructor(private mode: StopMode = DEFAULT_STOP_MODE) {}

  setMode(mode: StopMode): void {
    this.mode = mode;
  }

  /** Forget everything: new run, seek, or "Keep going". */
  reset(): void {
    this.recent = [];
  }

  push(note: RecentNote): StabilityState {
    this.recent.push(note);
    if (this.recent.length > STABILITY_WINDOW) this.recent.shift();
    return this.state();
  }

  state(): StabilityState {
    const sum = this.recent.reduce((a, n) => a + verdictWeight(n.verdict), 0);
    const limit = STOP_LIMITS[this.mode];
    const steady = Number.isFinite(limit) ? Math.max(0, Math.min(1, 1 - sum / limit)) : 1;
    return {
      sum,
      count: this.recent.length,
      steady,
      tripped: this.recent.length >= STABILITY_MIN_NOTES && sum >= limit,
    };
  }

  notes(): readonly RecentNote[] {
    return this.recent;
  }
}

export type StopCause = "silence" | "lag" | "playing";

export interface Diagnosis {
  cause: StopCause;
  /** For "lag": the typical signed offset in ms (positive = late). */
  medianOffsetMs: number | null;
}

/**
 * Why did it trip? Not every stop is the player's fault:
 *  - nothing was heard at all (cable, level, wrong input)
 *  - every note lands about the same distance off: a setup delay, not sloppy
 *    playing, so offer to adjust timing instead of stopping them.
 */
export function diagnoseStop(recent: readonly RecentNote[], heardAnything: boolean): Diagnosis {
  if (!heardAnything || (recent.length > 0 && recent.every((n) => n.verdict === "miss"))) {
    return { cause: "silence", medianOffsetMs: null };
  }
  const offsets = recent
    .filter((n) => n.offsetMs !== null && n.verdict !== "wrong")
    .map((n) => n.offsetMs as number);
  if (offsets.length >= 6) {
    const med = median(offsets);
    const mad = median(offsets.map((o) => Math.abs(o - med)));
    if (Math.abs(med) >= 60 && mad <= 35) return { cause: "lag", medianOffsetMs: Math.round(med) };
  }
  return { cause: "playing", medianOffsetMs: null };
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// --- practice speed ----------------------------------------------------------

export const SPEED_MIN = 50;
export const SPEED_DOWN_STEP = 10;
export const SPEED_UP_STEP = 5;

/** "Try again slower": 10 points down, never below 50%. */
export function slowerSpeed(current: number): number {
  return Math.max(SPEED_MIN, current - SPEED_DOWN_STEP);
}

/** After a clean pass: 5 points up, until back at the speed you started from. */
export function fasterSpeed(current: number, target: number): number {
  return Math.min(target, current + SPEED_UP_STEP);
}

/** A pass is clean when it was long enough and nearly everything landed. */
export function isCleanPass(s: { judged: number; accuracy: number }): boolean {
  return s.judged >= STABILITY_MIN_NOTES && s.accuracy >= 0.9;
}
