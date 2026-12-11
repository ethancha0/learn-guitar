/**
 * Play-along preferences, kept in localStorage under one `learn-bass.*` key like
 * the practice settings. Pure `sanitize` plus thin load/save so the rules are
 * testable without a browser.
 */

import { DEFAULT_STOP_MODE, STOP_MODES, type StopMode } from "./stability";

export type InputChannel = "both" | "left" | "right";

export interface PlayAlongSettings {
  /** `MediaDeviceInfo.deviceId`, or "" for the browser default. */
  deviceId: string;
  channel: InputChannel;
  stopMode: StopMode;
  /**
   * Measured delay per device, milliseconds, from the calibration clicks. It is
   * the whole round trip (output + input), so it replaces the browser's own
   * estimate when present.
   */
  latencyMs: Record<string, number>;
}

export const DEFAULT_PLAY_ALONG_SETTINGS: PlayAlongSettings = {
  deviceId: "",
  channel: "both",
  stopMode: DEFAULT_STOP_MODE,
  latencyMs: {},
};

const KEY = "learn-bass.play-along";
const CHANNELS: readonly InputChannel[] = ["both", "left", "right"];

export function sanitizePlayAlongSettings(
  value: Partial<PlayAlongSettings> | null | undefined,
): PlayAlongSettings {
  const latencyMs: Record<string, number> = {};
  if (value?.latencyMs && typeof value.latencyMs === "object") {
    for (const [id, ms] of Object.entries(value.latencyMs)) {
      if (typeof ms === "number" && Number.isFinite(ms)) {
        latencyMs[id] = Math.min(500, Math.max(-100, Math.round(ms)));
      }
    }
  }
  return {
    deviceId: typeof value?.deviceId === "string" ? value.deviceId : "",
    channel: CHANNELS.includes(value?.channel as InputChannel)
      ? (value!.channel as InputChannel)
      : DEFAULT_PLAY_ALONG_SETTINGS.channel,
    stopMode: STOP_MODES.includes(value?.stopMode as StopMode)
      ? (value!.stopMode as StopMode)
      : DEFAULT_PLAY_ALONG_SETTINGS.stopMode,
    latencyMs,
  };
}

export function loadPlayAlongSettings(
  storage: Pick<Storage, "getItem"> | null = typeof window === "undefined"
    ? null
    : window.localStorage,
): PlayAlongSettings {
  if (!storage) return DEFAULT_PLAY_ALONG_SETTINGS;
  try {
    const raw = storage.getItem(KEY);
    return raw ? sanitizePlayAlongSettings(JSON.parse(raw)) : DEFAULT_PLAY_ALONG_SETTINGS;
  } catch {
    return DEFAULT_PLAY_ALONG_SETTINGS;
  }
}

export function savePlayAlongSettings(
  settings: PlayAlongSettings,
  storage: Pick<Storage, "setItem"> | null = typeof window === "undefined"
    ? null
    : window.localStorage,
): void {
  try {
    storage?.setItem(KEY, JSON.stringify(sanitizePlayAlongSettings(settings)));
  } catch {
    /* private mode or full: the setting just won't persist */
  }
}
