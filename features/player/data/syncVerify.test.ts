import { describe, expect, it } from "vitest";
import { SyncMap, type GeneratedSyncPoint } from "./syncMap";
import { verifySyncTransfer } from "./syncVerify";

/**
 * One bar per second of score, audio running 1 % slow. alphaTab's own clock
 * for each point loses a little against ours, as it does at a fast tempo, and
 * the offsets it holds were computed at its clock, as the player computes them.
 */
function setup() {
  const map = SyncMap.fromPoints([
    { scoreTime: 0, audioTime: 0 },
    { scoreTime: 100, audioTime: 101 },
  ]);
  const bars = Array.from({ length: 100 }, (_, i) => ({
    barIndex: i,
    startSec: i,
    occurence: 0,
  }));
  const generated: GeneratedSyncPoint[] = bars.map((b, i) => ({
    masterBarIndex: i,
    masterBarOccurence: 0,
    synthTick: i * 960,
    synthTime: b.startSec * 1000 - i * 2.7,
  }));
  const api = {
    score: {
      masterBars: generated.map((g) => ({
        syncPoints: [
          {
            ratioPosition: 0,
            syncPointValue: {
              barOccurence: 0,
              millisecondOffset: Math.round(
                map.scoreTimeToAudioTime(g.synthTime / 1000) * 1000,
              ),
            },
          },
        ],
      })),
    },
  };
  return { api, map, timeline: { bars, endSec: 100 }, generated };
}

describe("verifySyncTransfer", () => {
  // It reported Monster as 560 ms "lossy" while playback was right.
  it("calls a compensated transfer faithful", () => {
    const { api, map, timeline, generated } = setup();
    const report = verifySyncTransfer(api, map, timeline, generated);
    expect(report).toMatchObject({ transferFaithful: true, pointCount: 100 });
  });

  it("still catches a point that is really wrong", () => {
    const { api, map, timeline, generated } = setup();
    api.score.masterBars[40].syncPoints[0].syncPointValue.millisecondOffset += 80;
    const report = verifySyncTransfer(api, map, timeline, generated);
    expect(report).toMatchObject({ transferFaithful: false });
    if ("worst" in report) expect(report.worst[0].barIndex).toBe(40);
  });
});
