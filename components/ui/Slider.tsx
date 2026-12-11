import {
  forwardRef,
  type CSSProperties,
  type InputHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

interface SliderProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  min: number;
  max: number;
  value: number;
  /** The playback position: accent coloured, and the bar itself is the handle. */
  scrub?: boolean;
}

/** A native range input with its filled portion painted; see `.slider`. */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  ({ className, min, max, value, scrub, style, ...props }, ref) => {
    const fraction =
      max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
    return (
      <input
        ref={ref}
        type="range"
        min={min}
        max={max}
        value={value}
        className={cn(
          "slider w-full min-w-0",
          scrub && "slider-scrub",
          className,
        )}
        style={
          {
            "--fraction": fraction,
            "--slider-color": `var(--${scrub ? "accent" : "ink"})`,
            ...style,
          } as CSSProperties
        }
        {...props}
      />
    );
  },
);
Slider.displayName = "Slider";
