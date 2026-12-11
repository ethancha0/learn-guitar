import { forwardRef, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** `plain` drops the fill, for a select that reads as a heading. */
  variant?: "filled" | "plain";
}

/**
 * Native select (the lists are short and the platform picker is better on a
 * phone) with its own chevron.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, variant = "filled", ...props }, ref) => (
    <span className={cn("relative inline-flex min-w-0 items-center", className)}>
      <select
        ref={ref}
        className={cn(
          "h-11 w-full min-w-0 cursor-pointer appearance-none truncate rounded-md pr-9 text-[15px] text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40",
          variant === "filled"
            ? "bg-fill pl-3.5"
            : "bg-transparent pl-0 pr-6 font-semibold",
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden
        className={cn(
          "pointer-events-none absolute h-4 w-4 text-ink-muted",
          variant === "filled" ? "right-3" : "right-0",
        )}
      />
    </span>
  ),
);
Select.displayName = "Select";
