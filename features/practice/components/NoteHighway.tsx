"use client";

import { Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LANE_COLORS, oklchColor } from "../data/laneColors";
import { keyLabel } from "../data/practiceSettings";
import {
  CULL_Z_MAX,
  CULL_Z_MIN,
  FAR,
  HIT_Y,
  HIT_ZONE_HEIGHT_AT_HIT,
  HIT_ZONE_WIDTH_AT_HIT,
  HORIZON_Y,
  LANE_BOUNDARIES_AT_HIT,
  depthForOffset,
  perspective,
  projectNote,
  screenX,
} from "../data/projection";
import type { JudgementPop, PracticeNote, RunPhase } from "../types/practice";

const MISS_BORDER = "rgb(var(--ink) / 0.22)";
const MISS_FILL = "rgb(var(--ink) / 0.05)";
const MISS_TEXT = "rgb(var(--ink) / 0.4)";
const INK = "rgb(var(--ink))";
/** Text on a string colour. */
const ON_STRING = "rgb(var(--ground))";

interface OverlayCopy {
  title: string;
  action: string;
}

const OVERLAY_COPY: Record<Exclude<RunPhase, "running">, OverlayCopy> = {
  idle: { title: "Ready", action: "Start" },
  paused: { title: "Paused", action: "Resume" },
  completed: { title: "Chart complete", action: "Run again" },
  failed: { title: "Run ended", action: "Run again" },
};

export function NoteHighway({
  notes,
  t,
  lookaheadSec,
  beatSec,
  barStartSec,
  pops,
  phase,
  score,
  accuracy,
  bestCombo,
  keys,
  showFretNumbers,
  onPrimaryAction,
  containerRef,
  onFocusSurface,
  onFocusChange,
}: {
  notes: readonly PracticeNote[];
  t: number;
  lookaheadSec: number;
  beatSec: readonly number[];
  barStartSec: readonly number[];
  pops: readonly JudgementPop[];
  phase: RunPhase;
  score: number;
  accuracy: number;
  bestCombo: number;
  keys: readonly [string, string, string, string];
  showFretNumbers: boolean;
  onPrimaryAction: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onFocusSurface: () => void;
  onFocusChange: (focused: boolean) => void;
}) {
  const [bL, bLM, bC, bRM, bR] = LANE_BOUNDARIES_AT_HIT;
  const boundaries = [bL, bLM, bC, bRM, bR];

  const horizonPoint = (x: number) => ({ x: screenX(x, FAR), y: HORIZON_Y });

  // Beat/bar lines within the lookahead window, nearest first so overdraw
  // favours whatever is closest to the hit line.
  const barTimeSet = new Set(barStartSec.map((s) => Math.round(s * 1000)));
  const visibleBeats = beatSec
    .map((time) => ({ time, z: depthForOffset(time - t, lookaheadSec) }))
    .filter((b) => b.z >= 0 && b.z <= 1)
    .sort((a, b) => b.z - a.z);

  const visibleNotes = notes.filter((n) => {
    if (n.state !== null && n.state !== "miss") return false;
    const z = depthForOffset(n.t - t, lookaheadSec);
    return z >= CULL_Z_MIN && z <= CULL_Z_MAX;
  });

  const overlay = phase === "running" ? null : OVERLAY_COPY[phase];
  const hint = `Hit ${keys.map(keyLabel).join(" ")} as each note crosses the line`;

  return (
    <div
      ref={containerRef}
      role="application"
      tabIndex={0}
      onClick={onFocusSurface}
      onFocus={() => onFocusChange(true)}
      onBlur={() => onFocusChange(false)}
      className="relative aspect-[1240/520] w-full overflow-hidden rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink/40"
    >
      <svg
        viewBox="0 0 1240 520"
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 h-full w-full"
      >
        {/* Alternating lane fills, lanes 1 and 3. */}
        {[1, 3].map((lane) => {
          const left = boundaries[lane];
          const right = boundaries[lane + 1];
          const farLeft = horizonPoint(left);
          const farRight = horizonPoint(right);
          return (
            <polygon
              key={lane}
              points={`${left},${HIT_Y} ${right},${HIT_Y} ${farRight.x},${farRight.y} ${farLeft.x},${farLeft.y}`}
              fill="rgb(var(--ink) / 0.028)"
            />
          );
        })}

        {/* Lane boundary lines. */}
        {boundaries.map((x, i) => {
          const far = horizonPoint(x);
          const outer = i === 0 || i === boundaries.length - 1;
          return (
            <line
              key={x}
              x1={x}
              y1={HIT_Y}
              x2={far.x}
              y2={far.y}
              stroke={`rgb(var(--ink) / ${outer ? 0.16 : 0.1})`}
              strokeWidth={1}
            />
          );
        })}

        {/* Lane center rails, one per string. */}
        {LANE_COLORS.map((lane) => {
          const cx = [245, 495, 745, 995][lane.lane];
          const far = horizonPoint(cx);
          return (
            <line
              key={lane.lane}
              x1={cx}
              y1={HIT_Y}
              x2={far.x}
              y2={far.y}
              stroke={oklchColor(lane.cssVar, 0.32)}
              strokeWidth={1}
            />
          );
        })}

        {/* Horizon rule. */}
        <line x1={529.09} y1={30} x2={710.91} y2={30} stroke="rgb(var(--ink) / 0.2)" />

        {/* Hit-zone targets — sized bigger than the note itself so the
            landing target reads as generous, matching the wider hit window. */}
        {LANE_COLORS.map((lane) => {
          const cx = [245, 495, 745, 995][lane.lane];
          return (
            <rect
              key={lane.lane}
              x={cx - HIT_ZONE_WIDTH_AT_HIT / 2}
              y={HIT_Y - HIT_ZONE_HEIGHT_AT_HIT / 2}
              width={HIT_ZONE_WIDTH_AT_HIT}
              height={HIT_ZONE_HEIGHT_AT_HIT}
              rx={HIT_ZONE_HEIGHT_AT_HIT / 2}
              fill={oklchColor(lane.cssVar, 0.08)}
              stroke={oklchColor(lane.cssVar, 0.7)}
              strokeWidth={2}
            />
          );
        })}

        {/* Beat / bar lines (moving). */}
        {visibleBeats.map((b, i) => {
          const isBar = barTimeSet.has(Math.round(b.time * 1000));
          const f = perspective(b.z);
          const left = { x: screenX(120, f), y: HIT_Y - (HIT_Y - HORIZON_Y) * (1 - f) / (1 - FAR) };
          const right = { x: screenX(1120, f), y: left.y };
          const opacity = (isBar ? 0.1 : 0.04) + 0.16 * (1 - b.z);
          return (
            <line
              key={i}
              x1={left.x}
              y1={left.y}
              x2={right.x}
              y2={right.y}
              stroke={INK}
              strokeOpacity={opacity}
              strokeWidth={isBar ? 1.5 : 1}
            />
          );
        })}

        {/* Bar numbers. */}
        {barStartSec.map((start, i) => {
          const z = depthForOffset(start - t, lookaheadSec);
          if (z < 0 || z > 1) return null;
          const f = perspective(z);
          const left = { x: screenX(120, f), y: HIT_Y - (HIT_Y - HORIZON_Y) * (1 - f) / (1 - FAR) };
          return (
            <text
              key={i}
              x={left.x - 26}
              y={left.y}
              fontSize={8 + 7 * f}
              fill={`rgb(var(--ink) / ${0.2 + 0.4 * f})`}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {i + 1}
            </text>
          );
        })}

        {/* Notes. */}
        {visibleNotes.map((n) => {
          const z = depthForOffset(n.t - t, lookaheadSec);
          const p = projectNote(n.lane, z);
          const missed = n.state === "miss";
          const laneColor = LANE_COLORS[n.lane];
          return (
            <g key={n.id} opacity={missed ? 0.5 : 1}>
              <rect
                x={p.x - p.width / 2}
                y={p.y - p.height / 2}
                width={p.width}
                height={p.height}
                rx={p.height / 2}
                fill={missed ? MISS_FILL : oklchColor(laneColor.cssVar, 0.9)}
                stroke={missed ? MISS_BORDER : oklchColor(laneColor.cssVar)}
                strokeWidth={1}
              />
              {showFretNumbers && (
                <text
                  x={p.x}
                  y={p.y}
                  fontSize={Math.max(6, 18 * p.f)}
                      fontWeight={600}
                  fill={missed ? MISS_TEXT : ON_STRING}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {n.fret}
                </text>
              )}
            </g>
          );
        })}

        {/* Judgement pops. */}
        {pops.map((pop) => {
          const cx = [245, 495, 745, 995][pop.lane];
          const elapsed = Math.max(0, t - pop.at);
          const progress = Math.min(1, elapsed / 0.5);
          const dy = -26 * progress;
          const opacity = 1 - progress;
          const laneColor = LANE_COLORS[pop.lane];
          return (
            <text
              key={pop.id}
              x={cx}
              y={HIT_Y + dy}
              fontSize={17}
              fontWeight={600}
              textAnchor="middle"
              fill={pop.judgement === "perfect" ? INK : oklchColor(laneColor.cssVar)}
              opacity={opacity}
              style={{ textTransform: "" }}
            >
              {pop.text}
            </text>
          );
        })}

        {/* Hit line, drawn last so it stays on top. */}
        <line x1={120} y1={HIT_Y} x2={1120} y2={HIT_Y} stroke={INK} strokeOpacity={0.3} strokeWidth={1.5} />
      </svg>

      {overlay && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-ground/80 px-6 text-center">
          <h2 className="text-5xl font-bold tracking-[-0.032em]">
            {overlay.title}
          </h2>
          <p className="mt-3 text-[17px] text-ink-muted">
            {phase === "completed" || phase === "failed"
              ? `${Math.round(score).toLocaleString()} points, ${Math.round(accuracy)}% accuracy, best streak ${bestCombo}`
              : hint}
          </p>
          <Button onClick={onPrimaryAction} className="mt-7">
            <Play className="h-4 w-4 fill-current" />
            {overlay.action}
          </Button>
        </div>
      )}
    </div>
  );
}
