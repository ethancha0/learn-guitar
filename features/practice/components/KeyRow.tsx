import { cn } from "@/lib/cn";
import { LANE_COLORS, oklchColor } from "../data/laneColors";
import { keyLabel, type LaneKeys } from "../data/practiceSettings";

/**
 * The four keycaps under the highway. The lanes span 120–1120 of the highway's
 * 1240 units at the hit line, so insetting the row by 120/1240 and splitting it
 * in four puts each cap under its own lane at any width.
 */
export function KeyRow({
  keys,
  altKeys,
  pressed,
}: {
  keys: LaneKeys;
  altKeys: LaneKeys;
  pressed: readonly [boolean, boolean, boolean, boolean];
}) {
  return (
    <div className="mx-[9.68%] grid grid-cols-4">
      {LANE_COLORS.map(({ lane, name, cssVar }) => {
        const main = keyLabel(keys[lane]);
        const alt = keyLabel(altKeys[lane]);
        const isPressed = pressed[lane];
        return (
          <div
            key={lane}
            className="flex flex-col items-center justify-center gap-x-3 gap-y-1 md:flex-row"
          >
            <span
              className={cn(
                "flex h-11 min-w-12 items-center justify-center gap-1.5 rounded-md px-2.5 font-semibold transition-[scale] motion-reduce:transition-none",
                main.length > 1 || alt.length > 1 ? "text-[13px]" : "text-lg",
                // Down fast, back on a spring.
                isPressed
                  ? "text-ground duration-75 [scale:1.12] motion-reduce:[scale:1]"
                  : "bg-fill duration-500 [transition-timing-function:var(--spring-bouncy)]",
              )}
              style={
                isPressed ? { backgroundColor: oklchColor(cssVar) } : undefined
              }
            >
              {main}
              {alt && <span className="opacity-60">/ {alt}</span>}
            </span>
            <span className="whitespace-nowrap text-[13px] text-ink-muted">
              {name} string
            </span>
          </div>
        );
      })}
    </div>
  );
}
