import { Repeat } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { JudgeCounts } from "../types/practice";

export interface RunSummaryData {
  songTitle: string;
  artist: string;
  bars: number;
  bpm: number;
  speed: number;
  runNumber: number;
  accuracy: number;
  isNewBest: boolean;
  notesHit: number;
  notesTotal: number;
  bestCombo: number;
  score: number;
  meanTimingMs: number;
  barsFailed: number;
  judgeCounts: JudgeCounts;
  weakestString: { name: string; accuracy: number } | null;
  /** Percent (0–100) per bar; empty bars (no notes) read 0. */
  /** Null for a bar with nothing judged: no notes, or the run ended first. */
  perBarAccuracy: readonly (number | null)[];
  weakBarRange: { start: number; end: number } | null;
}

/** Bars under this count as weak, matching the run's own pass threshold. */
const WEAK_BAR_PERCENT = 70;

function headline({ isNewBest, accuracy, weakBarRange }: RunSummaryData): string {
  const loop = weakBarRange
    ? `Bars ${weakBarRange.start}–${weakBarRange.end} are the ones to loop next.`
    : "";
  if (isNewBest && accuracy > 0) return `Your best run yet. ${loop}`.trim();
  return loop || "No weak spots this time.";
}

function timing(ms: number): string {
  const rounded = Math.round(ms);
  if (rounded === 0) return "On time";
  return `${Math.abs(rounded)} ms ${rounded > 0 ? "late" : "early"}`;
}

export function RunSummary({
  data,
  onLoopBars,
  onRunAgain,
}: {
  data: RunSummaryData;
  onLoopBars: (() => void) | null;
  onRunAgain: () => void;
}) {
  const { judgeCounts, weakBarRange, weakestString, perBarAccuracy } = data;
  const canLoop = onLoopBars && weakBarRange;

  return (
    <div className="mx-auto w-full max-w-[1072px] px-6 py-10 md:py-12">
      <div className="flex flex-wrap items-start justify-between gap-x-20 gap-y-12">
        <div className="min-w-0 flex-[1_1_400px]">
          <p className="-ml-1.5 text-[112px] font-bold leading-[0.9] tracking-[-0.055em] md:text-[152px]">
            {Math.round(data.accuracy)}
            <span className="text-[0.47em] font-semibold tracking-normal text-ink-muted">
              %
            </span>
          </p>
          <p className="mt-6 max-w-[440px] text-2xl font-semibold leading-[31px] tracking-[-0.02em] [text-wrap:pretty]">
            {headline(data)}
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            {canLoop && (
              <Button onClick={onLoopBars}>
                <Repeat className="h-[18px] w-[18px]" />
                Loop bars {weakBarRange.start}–{weakBarRange.end}
              </Button>
            )}
            <Button
              variant={canLoop ? "secondary" : "default"}
              onClick={onRunAgain}
            >
              Run again
            </Button>
          </div>
        </div>

        <div className="flex flex-[1_1_440px] flex-wrap gap-x-12 gap-y-8">
          <Facts
            title={`Run ${data.runNumber}`}
            rows={[
              ["Notes hit", `${data.notesHit} / ${data.notesTotal}`],
              ["Best streak", data.bestCombo],
              ["Score", Math.round(data.score).toLocaleString()],
              ["Timing", data.notesHit > 0 ? timing(data.meanTimingMs) : "–"],
              ["Bars failed", data.barsFailed],
              ["Speed", `${data.speed * 100}% of ${data.bpm} bpm`],
            ]}
          />
          <Facts
            title="Notes"
            rows={[
              ["Perfect", judgeCounts.perfect],
              ["Good", judgeCounts.good],
              ["Late or early", judgeCounts.late + judgeCounts.early],
              ["Missed", judgeCounts.miss],
              ...(weakestString
                ? [
                    [
                      "Weakest string",
                      `${weakestString.name}, ${Math.round(weakestString.accuracy)}%`,
                    ] as const,
                  ]
                : []),
            ]}
          />
        </div>
      </div>

      <section className="mt-14">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em]">
            Accuracy by bar
          </h2>
          <span className="flex items-center gap-2 text-[13px] text-ink-muted">
            <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-accent" />
            Below {WEAK_BAR_PERCENT}%
          </span>
        </div>
        <div
          role="img"
          aria-label={`Accuracy for each of ${data.bars} bars.${
            weakBarRange
              ? ` Weakest from bar ${weakBarRange.start} to ${weakBarRange.end}.`
              : ""
          }`}
          className={cn(
            "flex h-[200px] items-end border-b border-rule",
            perBarAccuracy.length > 60 ? "gap-px md:gap-0.5" : "gap-1",
          )}
        >
          {perBarAccuracy.map((percent, i) => (
            <span
              key={i}
              title={
                percent === null
                  ? `Bar ${i + 1}: not played`
                  : `Bar ${i + 1}: ${Math.round(percent)}%`
              }
              className={cn(
                "min-w-0 flex-1 rounded-t-[2px]",
                percent !== null && percent < WEAK_BAR_PERCENT
                  ? "bg-accent"
                  : "bg-track",
              )}
              style={{ height: `${Math.min(100, Math.max(1, percent ?? 0))}%` }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[13px] text-ink-muted">
          <span>Bar 1</span>
          <span>{data.bars}</span>
        </div>
      </section>
    </div>
  );
}

function Facts({
  title,
  rows,
}: {
  title: string;
  rows: (readonly [string, string | number])[];
}) {
  return (
    <div className="min-w-0 flex-[1_1_200px]">
      <h2 className="mb-2 text-[17px] font-semibold tracking-[-0.015em]">
        {title}
      </h2>
      <dl>
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex min-h-11 items-center justify-between gap-3 border-t border-rule text-[15px]"
          >
            <dt className="text-ink-muted">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
