"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Repeat } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  isCoachable,
  quickTipFromAttempt,
  type Attempt,
  type CoachAction,
  type QuickTip,
} from "@/features/player/data/playAlong/coach";
import { midiName } from "@/features/player/data/playAlong/describe";
import { findPatterns } from "@/features/player/data/playAlong/patterns";
import type { Summary, TimingWindow } from "@/features/player/data/playAlong/playAlongSession";
import type { PlayerProfile } from "@/features/player/data/playAlong/playAlongSettings";
import {
  buildAttemptReport,
  type RecentAttempt,
  type ReportContext,
} from "@/features/player/data/playAlong/report";
import type { ScoredNote, StopInfo, TrackInfo } from "@/features/player/data/playAlong/usePlayAlong";
import { useQuickTip, type TipSource } from "@/features/player/data/playAlong/useQuickTip";

/** What the coach tells Claude about the song and setup, beyond the attempt. */
export interface CoachContext {
  songId: string;
  song: { title: string; artist: string };
  track: TrackInfo | null;
  sync: ReportContext["sync"];
  timingWindow: TimingWindow;
  latencyCalibrated: boolean;
  profile: PlayerProfile;
}

interface StopActions {
  retrySlower: (i: StopInfo) => void;
  loopWeakest: (i: StopInfo) => void;
  keepGoing: () => void;
  takeBreak: () => void;
  adjustTiming: (i: StopInfo) => void;
}

/**
 * Results, stop messages and quick tips in one card that floats over the score
 * without blocking it: playback and keyboard shortcuts keep working, and it
 * never takes focus. Replaces the old results and stop dialogs.
 */
export function CoachCard({
  attempt,
  stop,
  stopActions,
  notes,
  tuning,
  checkNotes,
  quickTips,
  countInEnabled,
  diagOpen,
  coach,
  onOpenSetup,
  onAction,
}: {
  attempt: Attempt | null;
  stop: StopInfo | null;
  stopActions: StopActions;
  notes: readonly ScoredNote[];
  tuning?: readonly number[];
  checkNotes: boolean;
  quickTips: boolean;
  countInEnabled: boolean;
  /** The sync diagnostics panel is open on the right: keep clear of it. */
  diagOpen: boolean;
  coach: CoachContext;
  onOpenSetup: () => void;
  onAction: (a: CoachAction) => void;
}) {
  const patterns = useMemo(
    () =>
      attempt && quickTips && isCoachable(attempt)
        ? findPatterns(notes, attempt.results, {
            rate: attempt.playbackSpeedPercent / 100,
            tuning,
          })
        : null,
    [attempt, quickTips, notes, tuning],
  );
  const localTip = useMemo<QuickTip | null>(
    () =>
      attempt && patterns
        ? quickTipFromAttempt({ attempt, patterns, checkNotes, countInEnabled })
        : null,
    [attempt, patterns, checkNotes, countInEnabled],
  );
  const buildReport = useCallback(
    (a: Attempt, recent: readonly RecentAttempt[]) =>
      coach.track && patterns
        ? buildAttemptReport(a, {
            song: coach.song,
            track: { ...coach.track, tuning: tuning ?? [] },
            notes,
            patterns,
            profile: coach.profile,
            sync: coach.sync,
            checkNotes,
            timingWindow: coach.timingWindow,
            latencyCalibrated: coach.latencyCalibrated,
            countInEnabled,
            recent,
          })
        : null,
    [coach, patterns, tuning, notes, checkNotes, countInEnabled],
  );
  const { tip, source, pending } = useQuickTip({
    songId: coach.songId,
    attempt,
    local: localTip,
    enabled: quickTips,
    buildReport,
  });

  // Open on desktop; on a phone it starts as a pill so the score stays visible.
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches,
  );
  const [unseen, setUnseen] = useState(false);

  // Song ends and stops open the card; loop passes update it quietly.
  const lastAttemptId = useRef<number | null>(null);
  useEffect(() => {
    if (!attempt || attempt.id === lastAttemptId.current) return;
    lastAttemptId.current = attempt.id;
    if (attempt.context === "loop_pass") {
      if (collapsed) setUnseen(true);
    } else {
      setCollapsed(false);
      setUnseen(false);
    }
  }, [attempt, collapsed]);
  useEffect(() => {
    if (stop) {
      setCollapsed(false);
      setUnseen(false);
    }
  }, [stop]);

  const view: "stop" | "song_end" | "loop_pass" | null = stop
    ? "stop"
    : attempt?.context === "song_end"
      ? "song_end"
      : attempt?.context === "loop_pass" && tip
        ? "loop_pass"
        : null;
  if (!view) return null;

  const title =
    view === "stop" ? "Stopped" : view === "song_end" ? "Results" : "Last loop";
  const expand = () => {
    setCollapsed(false);
    setUnseen(false);
  };

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-2 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+124px)] z-30 flex justify-end",
        "md:inset-x-auto md:bottom-[104px] md:right-5 md:w-[380px]",
        diagOpen && "md:right-[340px]",
      )}
    >
      {collapsed ? (
        <button
          type="button"
          onClick={expand}
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          className="glass press pointer-events-auto flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink"
          aria-label={`Show ${title.toLowerCase()}`}
        >
          {unseen && <span aria-hidden className="h-2 w-2 rounded-full bg-accent" />}
          {title}
          <ChevronUp className="h-4 w-4" strokeWidth={2} />
        </button>
      ) : (
        <section
          aria-label={title}
          onKeyDown={(e) => e.key === "Escape" && setCollapsed(true)}
          // Clicking the card must not move focus off the player.
          onMouseDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) e.preventDefault();
          }}
          className="glass pointer-events-auto flex max-h-[55vh] w-full flex-col overflow-hidden rounded-2xl"
        >
          <header className="flex items-center justify-between gap-2 px-4 pt-3">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
              {title}
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setCollapsed(true)}
              className="press -mr-1 flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-ink/[0.06]"
              aria-label="Collapse"
            >
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            </button>
          </header>
          <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-4 pt-2" aria-live="polite">
            {view === "stop" && stop && (
              <StopView info={stop} actions={stopActions} onOpenSetup={onOpenSetup} />
            )}
            {view === "song_end" && attempt && (
              <ResultsView
                summary={attempt.summary}
                showLegacyAdvice={!tip}
                onAction={onAction}
              />
            )}
            {tip && (
              <TipView
                tip={tip}
                source={source}
                pending={pending}
                onAction={onAction}
                compact={view === "loop_pass"}
              />
            )}
          </div>
        </section>
      )}
    </div>
  );
}

// --- views ---------------------------------------------------------------------

function Stat({ n, label, tone }: { n: number; label: string; tone: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span aria-hidden className={cn("h-2 w-2 rounded-full", tone)} />
      <span className="font-semibold text-ink">{n}</span>
      <span>{label}</span>
    </div>
  );
}

function ResultsView({
  summary: s,
  showLegacyAdvice,
  onAction,
}: {
  summary: Summary;
  /** With quick tips off, keep the old results advice and buttons. */
  showLegacyAdvice: boolean;
  onAction: (a: CoachAction) => void;
}) {
  const range = s.weakRange;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline gap-1">
        <span className="text-[44px] font-bold leading-[44px] tracking-[-0.05em]">
          {Math.round(s.accuracy * 100)}
        </span>
        <span className="text-[22px] font-semibold text-ink-muted">%</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-ink-muted">
        <Stat n={s.perfect} label="on time" tone="bg-mark-mint" />
        <Stat n={s.good} label="close" tone="bg-mark-mint/50" />
        <Stat n={s.early + s.late} label="early/late" tone="bg-mark-yellow" />
        <Stat n={s.wrong} label="wrong" tone="bg-mark-pink" />
        <Stat n={s.miss} label="missed" tone="bg-ink-muted/60" />
      </div>
      {s.hits > 0 && (
        <p className="text-[13px] leading-[18px] text-ink-muted">
          On average {Math.abs(Math.round(s.meanOffsetMs))} ms{" "}
          {s.meanOffsetMs > 0 ? "behind" : "ahead of"} the beat, best streak {s.bestStreak}.
        </p>
      )}
      {showLegacyAdvice && (
        <>
          <p className="text-[15px] leading-[21px] text-ink">
            {range
              ? `${range.from === range.to ? `Bar ${range.from} is` : `Bars ${range.from}–${range.to} are`} the one${range.from === range.to ? "" : "s"} to loop next.${
                  s.topMistake
                    ? ` Your ${midiName(s.topMistake.wantedMidi)} came out as ${midiName(s.topMistake.playedMidi)} ${s.topMistake.count} time${s.topMistake.count === 1 ? "" : "s"}.`
                    : ""
                }`
              : "Every bar held up. Nice run."}
          </p>
          <div className="flex flex-wrap gap-2">
            {range && (
              <Button
                size="sm"
                tabIndex={-1}
                onClick={() =>
                  onAction({
                    type: "loop_bars",
                    fromBar: range.from,
                    toBar: range.to,
                    label: "",
                  })
                }
              >
                <Repeat className="h-4 w-4" strokeWidth={1.75} />
                {range.from === range.to ? `Loop bar ${range.from}` : `Loop bars ${range.from}–${range.to}`}
              </Button>
            )}
            <Button
              size="sm"
              variant={range ? "secondary" : "default"}
              tabIndex={-1}
              onClick={() => onAction({ type: "retry", label: "" })}
            >
              Play again
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function TipView({
  tip,
  source,
  pending,
  onAction,
  compact = false,
}: {
  tip: QuickTip;
  source: TipSource;
  /** Claude is still reviewing the run; the local tip shows meanwhile. */
  pending: boolean;
  onAction: (a: CoachAction) => void;
  compact?: boolean;
}) {
  const [openDrill, setOpenDrill] = useState<number | null>(compact ? null : 0);
  return (
    <div className="flex flex-col gap-3">
      <div>
        {/* One line whatever its state, so the tip below never jumps. */}
        <span className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-accent">
          Quick tip
          <span className="font-medium normal-case tracking-normal text-ink-muted">
            {pending ? " · Reviewing your run…" : source === "local" ? " · offline" : ""}
          </span>
        </span>
        <h3 className="mt-0.5 text-[17px] font-semibold leading-[22px]">{tip.headline}</h3>
        <p className="mt-1 text-[14px] leading-[20px] text-ink-muted">{tip.summary}</p>
      </div>
      {tip.actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tip.actions.map((a, i) => (
            <Button
              key={`${a.type}-${i}`}
              size="sm"
              variant={i === 0 ? "default" : "secondary"}
              tabIndex={-1}
              onClick={() => onAction(a)}
            >
              {a.type === "loop_bars" && <Repeat className="h-4 w-4" strokeWidth={1.75} />}
              {a.label}
            </Button>
          ))}
        </div>
      )}
      {tip.drills.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
            Try this
          </span>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {tip.drills.map((d, i) => (
              <li key={i} className="rounded-xl bg-ink/[0.04]">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setOpenDrill(openDrill === i ? null : i)}
                  aria-expanded={openDrill === i}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[14px] font-semibold"
                >
                  {d.title}
                  <ChevronDown
                    className={cn("h-4 w-4 shrink-0 transition-transform", openDrill === i && "rotate-180")}
                    strokeWidth={2}
                  />
                </button>
                {openDrill === i && (
                  <p className="m-0 px-3 pb-3 text-[14px] leading-[20px] text-ink-muted">{d.steps}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!compact && <p className="text-[13px] leading-[18px] text-ink-muted">{tip.encouragement}</p>}
    </div>
  );
}

function StopView({
  info,
  actions,
  onOpenSetup,
}: {
  info: StopInfo;
  actions: StopActions;
  onOpenSetup: () => void;
}) {
  const loopLabel = info.weakRange
    ? info.weakRange.from === info.weakRange.to
      ? `Loop bar ${info.weakRange.from}`
      : `Loop bars ${info.weakRange.from}–${info.weakRange.to}`
    : null;
  const btn = (label: string, onClick: () => void, primary = false, icon = false) => (
    <Button size="sm" variant={primary ? "default" : "secondary"} tabIndex={-1} onClick={onClick}>
      {icon && <Repeat className="h-4 w-4" strokeWidth={1.75} />}
      {label}
    </Button>
  );

  let heading: string;
  let body: string;
  let buttons: ReactNode;
  if (info.cause === "silence") {
    heading = "We can’t hear your bass";
    body = "Nothing came through on this input. Check the cable, the level and the channel.";
    buttons = (
      <>
        {btn("Open setup", onOpenSetup, true)}
        {btn("Keep going", actions.keepGoing)}
      </>
    );
  } else if (info.cause === "lag") {
    const ms = info.medianOffsetMs ?? 0;
    heading = `Your notes land about ${Math.abs(ms)} ms ${ms > 0 ? "late" : "early"}`;
    body =
      "That is the same every time, which points to the delay in your setup, not your playing. Adjust the timing and carry on.";
    buttons = (
      <>
        {btn("Adjust timing", () => actions.adjustTiming(info), true)}
        {btn("Keep going", actions.keepGoing)}
      </>
    );
  } else if (info.rest) {
    heading = "Good time for a break";
    body = `That is ${info.stops} stops in a row${info.fromBar ? ` around bar ${info.fromBar}` : ""}. Rest your hands for a few minutes. Your place is saved.`;
    buttons = (
      <>
        {btn("Take a break", actions.takeBreak, true)}
        {btn(`Try again at ${info.slowerPercent}%`, () => actions.retrySlower(info))}
        {btn("Keep going", actions.keepGoing)}
      </>
    );
  } else {
    heading = "Let’s slow this down";
    body = `${info.offCount} of your last ${info.ofCount} notes were missed, wrong or off the beat.${
      info.fromBar ? ` It started at bar ${info.fromBar}.` : ""
    }`;
    buttons = (
      <>
        {btn(`Try again at ${info.slowerPercent}%`, () => actions.retrySlower(info), true)}
        {loopLabel && btn(loopLabel, () => actions.loopWeakest(info), false, true)}
        {btn("Keep going", actions.keepGoing)}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-[17px] font-semibold leading-[22px]">{heading}</h3>
        <p className="mt-1 text-[14px] leading-[20px] text-ink-muted">{body}</p>
      </div>
      <div className="flex flex-wrap gap-2">{buttons}</div>
      <p className="text-[12px] leading-[16px] text-ink-muted">Press play to keep going.</p>
    </div>
  );
}
