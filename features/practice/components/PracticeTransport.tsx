import { Pause, Play, SkipBack } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { formatDuration } from "@/features/library/components/formatDuration";

const SPEEDS = [0.5, 0.75, 1, 1.25];

/**
 * The player's transport trimmed to what matters mid-run. Position is a readout
 * rather than a slider: seeking would break the run being scored.
 */
export function PracticeTransport({
  playing,
  positionSec,
  durationSec,
  speed,
  onTogglePlay,
  onRestart,
  onSpeedChange,
}: {
  playing: boolean;
  positionSec: number;
  durationSec: number;
  speed: number;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSpeedChange: (speed: number) => void;
}) {
  const progress =
    durationSec > 0 ? Math.min(1, Math.max(0, positionSec / durationSec)) : 0;

  return (
    <div
      role="group"
      aria-label="Playback"
      className="mx-auto flex w-full max-w-[1040px] shrink-0 items-center gap-2 rounded-[28px] bg-paper-raised px-4 py-3 shadow-float"
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label="Restart"
        title="Restart"
        onClick={onRestart}
      >
        <SkipBack className="h-5 w-5 fill-current" strokeWidth={1.75} />
      </Button>
      <Button
        size="icon"
        aria-label={playing ? "Pause" : "Play"}
        onClick={onTogglePlay}
        className="h-[52px] w-[52px] active:scale-[0.97]"
      >
        {playing ? (
          <Pause className="h-6 w-6 fill-current" strokeWidth={0} />
        ) : (
          <Play className="ml-0.5 h-6 w-6 fill-current" strokeWidth={1} />
        )}
      </Button>

      <div className="flex min-w-0 flex-1 items-center gap-3 px-3 text-[13px]">
        <span className="w-9 font-semibold">
          {formatDuration(Math.max(0, positionSec))}
        </span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-track">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <span className="w-9 text-right text-ink-muted">
          {formatDuration(durationSec)}
        </span>
      </div>

      <Select
        aria-label="Speed"
        value={speed}
        onChange={(e) => onSpeedChange(Number(e.target.value))}
      >
        {SPEEDS.map((v) => (
          <option key={v} value={v}>
            {v * 100}%
          </option>
        ))}
      </Select>
    </div>
  );
}
