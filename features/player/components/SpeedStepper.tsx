import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function SpeedStepper({
  percent,
  onSlower,
  onFaster,
  disabled,
}: {
  percent: number;
  onSlower: () => void;
  onFaster: () => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Playback speed"
      className="flex shrink-0 items-center rounded-full bg-fill"
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label="Slower"
        title="Slower"
        disabled={disabled}
        onClick={onSlower}
        className="hover:bg-track"
      >
        <Minus className="h-4 w-4" />
      </Button>
      <span className="min-w-11 text-center text-sm font-semibold" aria-live="polite">
        {percent}%
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Faster"
        title="Faster"
        disabled={disabled}
        onClick={onFaster}
        className="hover:bg-track"
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
