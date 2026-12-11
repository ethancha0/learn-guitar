"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RollingNumber } from "@/components/ui/RollingNumber";

interface AudioOffsetControlProps {
  /** Current alignment offset in ms (positive = delay the recording). */
  offsetMs: number;
  /** Fires on every nudge; the parent debounces persistence. */
  onChange: (nextMs: number) => void;
  onReset: () => void;
  onAutoAlign: () => void;
  autoAligning?: boolean;
  disabled?: boolean;
}

const NUDGES_MS = [-100, -10, 10, 100];

function fmt(ms: number): string {
  const rounded = Math.round(ms);
  return `${rounded > 0 ? "+" : ""}${rounded} ms`;
}

export function AudioOffsetControl({
  offsetMs,
  onChange,
  onReset,
  onAutoAlign,
  autoAligning,
  disabled,
}: AudioOffsetControlProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between text-sm leading-5">
        <span>Recording offset</span>
        <span className="font-semibold">
          <RollingNumber value={offsetMs} format={fmt} />
        </span>
      </div>
      <div className="grid grid-cols-4 rounded-full bg-ink/[0.07] dark:bg-ink/[0.11]">
        {NUDGES_MS.map((ms) => (
          <Button
            key={ms}
            variant="ghost"
            aria-label={`${Math.abs(ms)} milliseconds ${ms < 0 ? "earlier" : "later"}`}
            disabled={disabled}
            onClick={() => onChange(offsetMs + ms)}
            className="px-0 text-sm"
          >
            {ms < 0 ? `−${-ms}` : `+${ms}`}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          disabled={disabled || autoAligning}
          onClick={onAutoAlign}
        >
          {autoAligning && <Loader2 className="h-4 w-4 animate-spin" />}
          {autoAligning ? "Aligning" : "Auto-align"}
        </Button>
        <Button
          variant="secondary"
          disabled={disabled || offsetMs === 0}
          onClick={onReset}
        >
          Reset
        </Button>
      </div>
      <p className="text-[13px] leading-[18px] text-ink-muted">
        Adjust while playing until the notes line up with the cursor.
      </p>
    </div>
  );
}
