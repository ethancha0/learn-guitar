import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";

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
      className="flex shrink-0 items-center rounded-full bg-ink/[0.07] dark:bg-ink/[0.11]"
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label="Slower"
        title="Slower"
        disabled={disabled}
        onClick={onSlower}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <span
        className="min-w-11 text-center text-sm font-semibold"
        aria-live="polite"
      >
        <RollingNumber value={percent} format={(v) => `${v}%`} />
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Faster"
        title="Faster"
        disabled={disabled}
        onClick={onFaster}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
