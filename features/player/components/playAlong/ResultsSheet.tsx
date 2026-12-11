"use client";

import { Repeat } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { midiName } from "@/features/player/data/playAlong/describe";
import type { Summary } from "@/features/player/data/playAlong/playAlongSession";

function Stat({ n, label, tone }: { n: number; label: string; tone: string }) {
  return (
    <div className="flex-1 basis-[84px]">
      <dt aria-hidden className={`h-1.5 w-8 rounded-full ${tone}`} />
      <dd className="m-0 mt-2">
        <span className="block text-[28px] font-bold leading-[34px] tracking-[-0.026em]">{n}</span>
        <span className="block text-[13px] leading-[18px] text-ink-muted">{label}</span>
      </dd>
    </div>
  );
}

/** After the song ends: how it went, and what to loop next. */
export function ResultsSheet({
  summary,
  onClose,
  onLoop,
  onAgain,
}: {
  summary: Summary | null;
  onClose: () => void;
  onLoop: (from: number, to: number) => void;
  onAgain: () => void;
}) {
  const s = summary;
  const range = s?.weakRange;
  const line = !s
    ? ""
    : range
      ? `${range.from === range.to ? `Bar ${range.from} is` : `Bars ${range.from}–${range.to} are`} the one${range.from === range.to ? "" : "s"} to loop next.${
          s.topMistake
            ? ` Your ${midiName(s.topMistake.wantedMidi)} came out as ${midiName(s.topMistake.playedMidi)} ${s.topMistake.count} time${s.topMistake.count === 1 ? "" : "s"}.`
            : ""
        }`
      : "Every bar held up. Nice run.";

  return (
    <Dialog open={s !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            <span className="text-[56px] font-bold leading-[56px] tracking-[-0.05em]">
              {s ? Math.round(s.accuracy * 100) : 0}
            </span>
            <span className="text-[28px] font-semibold text-ink-muted">%</span>
          </DialogTitle>
          <DialogDescription className="max-w-[420px] text-pretty text-[17px] leading-6 text-ink">
            {line}
          </DialogDescription>
        </DialogHeader>
        {s && (
          <dl className="m-0 flex flex-wrap gap-x-3 gap-y-4">
            <Stat n={s.perfect} label="On time" tone="bg-mark-mint" />
            <Stat n={s.good} label="Close" tone="bg-mark-mint/50" />
            <Stat n={s.early + s.late} label="Early or late" tone="bg-mark-yellow" />
            <Stat n={s.wrong} label="Wrong note" tone="bg-mark-pink" />
            <Stat n={s.miss} label="Missed" tone="bg-ink-muted/60" />
          </dl>
        )}
        {s && s.hits > 0 && (
          <p className="text-[13px] leading-[18px] text-ink-muted">
            On average {Math.abs(Math.round(s.meanOffsetMs))} ms {s.meanOffsetMs > 0 ? "behind" : "ahead of"} the beat, best streak {s.bestStreak}.
          </p>
        )}
        <div className="flex flex-wrap gap-2.5">
          {range && (
            <Button onClick={() => onLoop(range.from, range.to)}>
              <Repeat className="h-[18px] w-[18px]" strokeWidth={1.75} />
              {range.from === range.to ? `Loop bar ${range.from}` : `Loop bars ${range.from}–${range.to}`}
            </Button>
          )}
          <Button variant={range ? "secondary" : "default"} onClick={onAgain}>
            Play again
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
