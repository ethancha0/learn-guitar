import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

/** Filled capsule with no border; the focus ring is the accent. */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-11 w-full rounded-full bg-ink/[0.06] px-4 dark:bg-ink/10 text-base text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 md:text-[15px]",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
