import { forwardRef, type CSSProperties, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface SliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  min: number;
  max: number;
  value: number;
  /** `accent` is reserved for the playback position. */
  tone?: "ink" | "accent";
}

/** A native range input with its filled portion painted; see `.slider`. */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  ({ className, min, max, value, tone = "ink", style, ...props }, ref) => {
    const fraction =
      max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
    return (
      <input
        ref={ref}
        type="range"
        min={min}
        max={max}
        value={value}
        className={cn("slider w-full min-w-0", className)}
        style={
          {
            "--fill-pct": `${fraction * 100}%`,
            "--slider-color": `var(--${tone})`,
            ...style,
          } as CSSProperties
        }
        {...props}
      />
    );
  },
);
Slider.displayName = "Slider";
