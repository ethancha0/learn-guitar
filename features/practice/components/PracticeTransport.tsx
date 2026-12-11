import { SkipBack } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PlayPauseSymbol } from "@/components/ui/PlayPauseSymbol";
import { Select } from "@/components/ui/Select";
import { formatDuration } from "@/features/library/components/formatDuration";

const SPEEDS = [0.5, 0.75, 1, 1.25].map((value) => ({
  value,
  label: `${value * 100}%`,
}));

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
      className="mx-auto flex w-full max-w-[1040px] shrink-0 items-center gap-2 glass rounded-full px-3 py-2.5"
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
        className="h-14 w-14"
      >
        <PlayPauseSymbol playing={playing} />
      </Button>

      <div className="flex min-w-0 flex-1 items-center gap-3 px-3 text-[13px]">
        <span className="w-9 font-semibold">
          {formatDuration(Math.max(0, positionSec))}
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-track">
          <div
            className="h-full bg-accent"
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
        onChange={onSpeedChange}
        options={SPEEDS}
      />
    </div>
  );
}
