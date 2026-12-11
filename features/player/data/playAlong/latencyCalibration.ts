/**
 * Latency calibration: the app plays evenly spaced clicks through the same
 * `<audio>` path as songs while the player plucks along. The median gap between
 * each click and the nearest pluck is the whole round-trip delay of the setup,
 * which scoring then subtracts. Pure.
 */

export const CALIBRATION_CLICKS = 12;
export const CALIBRATION_INTERVAL_SEC = 0.6;

export interface CalibrationResult {
  ok: boolean;
  /** Median delay, ms; positive = plucks arrive after the click. */
  offsetMs: number;
  /** Median absolute deviation, ms. Big = the player was not locked on. */
  scatterMs: number;
  matched: number;
  reason?: "too-few" | "scattered";
}

const MATCH_WINDOW_SEC = 0.3;
const MIN_MATCHED = 8;
const MAX_SCATTER_MS = 25;

/**
 * @param clickTimes when each click sounded, seconds on the pluck clock
 * @param pluckTimes when each pluck's onset was heard, seconds, same clock
 */
export function computeCalibration(
  clickTimes: readonly number[],
  pluckTimes: readonly number[],
): CalibrationResult {
  const used = new Set<number>();
  const offsets: number[] = [];
  for (const click of clickTimes) {
    let best = -1;
    let bestAbs = MATCH_WINDOW_SEC;
    pluckTimes.forEach((p, i) => {
      if (used.has(i)) return;
      const abs = Math.abs(p - click);
      if (abs < bestAbs) {
        bestAbs = abs;
        best = i;
      }
    });
    if (best >= 0) {
      used.add(best);
      offsets.push((pluckTimes[best] - click) * 1000);
    }
  }
  if (offsets.length < MIN_MATCHED) {
    return { ok: false, offsetMs: 0, scatterMs: 0, matched: offsets.length, reason: "too-few" };
  }
  const med = median(offsets);
  const scatter = median(offsets.map((o) => Math.abs(o - med)));
  if (scatter > MAX_SCATTER_MS) {
    return {
      ok: false,
      offsetMs: Math.round(med),
      scatterMs: Math.round(scatter),
      matched: offsets.length,
      reason: "scattered",
    };
  }
  return { ok: true, offsetMs: Math.round(med), scatterMs: Math.round(scatter), matched: offsets.length };
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
