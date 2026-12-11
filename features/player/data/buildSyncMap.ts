"use client";

import type {
  StoredSyncMap,
  SyncAnchor,
} from "@/features/library/data/songStore";
import { SyncMap, type SyncMapDiagnostics } from "./syncMap";

export type SyncSource = "dtw" | "offset" | "none";

export interface BuildSyncMapOptions {
  stored: StoredSyncMap | null;
  offsetMs: number;
  scoreEndSec: number;
  audioDurationSec: number;
}

export interface BuildSyncMapResult {
  syncMap: SyncMap | null;
  syncSource: SyncSource;
  syncWarning?: string;
  repairs: string[];
  anchors: SyncAnchor[];
}

/**
 * Single entry point for turning persisted sync settings into the playback map.
 * Applies anchors, sanitizes DTW tails, and extends to the score end — the same
 * pipeline in the player and on the sync-debug page.
 */
export function buildPlaybackSyncMap(
  opts: BuildSyncMapOptions,
): BuildSyncMapResult {
  const { stored, offsetMs, scoreEndSec, audioDurationSec } = opts;
  const anchors = stored?.anchors ?? [];
  let warning: string | undefined;
  const repairs: string[] = [];

  if (stored && stored.points.length >= 2) {
    try {
      const diagnostics: SyncMapDiagnostics = {
        method: stored.method,
        ...(stored.diagnostics ?? {}),
      };
      let map = SyncMap.fromPoints(stored.points, diagnostics);
      if (anchors.length) {
        map = map.withAnchors(anchors);
      }
      const sanitized = map.sanitize({
        scoreEndSec: scoreEndSec || undefined,
        audioDurationSec: audioDurationSec || undefined,
      });
      repairs.push(...sanitized.repairs);
      const syncWarning = repairs.length
        ? `Sync map repaired: ${repairs.join("; ")}.`
        : undefined;
      return {
        syncMap: sanitized.map,
        syncSource: "dtw",
        syncWarning,
        repairs,
        anchors,
      };
    } catch (err) {
      warning = `Stored sync map was rejected (${(err as Error).message}); using the linear offset fallback.`;
    }
  }

  if (scoreEndSec > 0 || audioDurationSec > 0) {
    let map = fallbackMap(offsetMs / 1000, scoreEndSec, audioDurationSec);
    if (anchors.length) {
      map = map.withAnchors(anchors);
    }
    return {
      syncMap: map,
      syncSource: "offset",
      syncWarning: warning,
      repairs,
      anchors,
    };
  }

  return { syncMap: null, syncSource: "none", syncWarning: warning, repairs, anchors };
}

/**
 * The map to play on when there is no alignment: the score at its written
 * tempo, starting `offsetSec` into the recording.
 *
 * It used to stretch the score over the whole recording, so that the last note
 * landed on the recording's last sample. But recordings run on past the last
 * note (an outro, a fade, silence), and stretching spreads that tail across the
 * song: 4.5 s of extra recording put the cursor 4.4 s behind by the end. The
 * written tempo is right far more often than the recording's length is.
 *
 * Stretching remains for a score that would otherwise run past the end of the
 * recording, which a map must not do.
 */
function fallbackMap(
  offsetSec: number,
  scoreEndSec: number,
  audioDurationSec: number,
): SyncMap {
  const scoreSpan = scoreEndSec || Math.max(audioDurationSec - offsetSec, 1);
  const fits =
    !(audioDurationSec > 0) ||
    offsetSec + scoreSpan < audioDurationSec - FALLBACK_TAIL_MARGIN_SEC;
  return fits
    ? SyncMap.fromConstantOffset(offsetSec, scoreSpan)
    : SyncMap.fromOffset(offsetSec, scoreSpan, audioDurationSec);
}

/** Keeps the fallback's last point clear of the recording's final sample. */
const FALLBACK_TAIL_MARGIN_SEC = 0.05;
