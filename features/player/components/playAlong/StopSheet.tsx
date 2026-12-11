"use client";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import type { StopInfo } from "@/features/player/data/playAlong/usePlayAlong";
import { Repeat } from "lucide-react";

interface Actions {
  retrySlower: (i: StopInfo) => void;
  loopWeakest: (i: StopInfo) => void;
  keepGoing: () => void;
  takeBreak: () => void;
  adjustTiming: (i: StopInfo) => void;
  dismiss: () => void;
}

/**
 * Shown when too many recent notes slipped. Says why, in the player's favour
 * where it can: silence is the setup, a steady delay is the timing, only
 * scattered misses are the playing.
 */
export function StopSheet({
  info,
  actions,
  onOpenSetup,
}: {
  info: StopInfo | null;
  actions: Actions;
  onOpenSetup: () => void;
}) {
  const loopLabel = info?.weakRange
    ? info.weakRange.from === info.weakRange.to
      ? `Loop bar ${info.weakRange.from}`
      : `Loop bars ${info.weakRange.from}–${info.weakRange.to}`
    : null;

  return (
    <Dialog open={info !== null} onOpenChange={(o) => !o && actions.dismiss()}>
      <DialogContent showClose={false} className="max-w-[420px]">
        {info?.cause === "silence" && (
          <>
            <DialogHeader>
              <DialogTitle>We can’t hear your bass</DialogTitle>
              <DialogDescription>
                Nothing came through on this input. Check the cable, the level and the channel.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2.5">
              <Button onClick={onOpenSetup}>Open setup</Button>
              <Button variant="secondary" onClick={actions.keepGoing}>
                Keep going
              </Button>
            </div>
          </>
        )}
        {info?.cause === "lag" && (
          <>
            <DialogHeader>
              <DialogTitle>Your notes land about {Math.abs(info.medianOffsetMs ?? 0)} ms {(info.medianOffsetMs ?? 0) > 0 ? "late" : "early"}</DialogTitle>
              <DialogDescription>
                That is the same every time, which points to the delay in your setup, not your playing. Adjust the timing and carry on.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2.5">
              <Button onClick={() => actions.adjustTiming(info)}>Adjust timing</Button>
              <Button variant="secondary" onClick={actions.keepGoing}>
                Keep going
              </Button>
            </div>
          </>
        )}
        {info?.cause === "playing" && !info.rest && (
          <>
            <DialogHeader>
              <DialogTitle>Let’s slow this down</DialogTitle>
              <DialogDescription>
                {info.offCount} of your last {info.ofCount} notes were missed, wrong or off the beat.
                {info.fromBar ? ` It started at bar ${info.fromBar}.` : ""}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2.5">
              <Button onClick={() => actions.retrySlower(info)}>Try again at {info.slowerPercent}%</Button>
              {loopLabel && (
                <Button variant="secondary" onClick={() => actions.loopWeakest(info)}>
                  <Repeat className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  {loopLabel}
                </Button>
              )}
              <Button variant="secondary" onClick={actions.keepGoing}>
                Keep going
              </Button>
            </div>
          </>
        )}
        {info?.cause === "playing" && info.rest && (
          <>
            <DialogHeader>
              <DialogTitle>Good time for a break</DialogTitle>
              <DialogDescription>
                That is {info.stops} stops in a row{info.fromBar ? ` around bar ${info.fromBar}` : ""}. Rest your hands for a few minutes. Your place is saved.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2.5">
              <Button onClick={actions.takeBreak}>Take a break</Button>
              <Button variant="secondary" onClick={() => actions.retrySlower(info)}>
                Try again at {info.slowerPercent}%
              </Button>
              <Button variant="secondary" onClick={actions.keepGoing}>
                Keep going
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
