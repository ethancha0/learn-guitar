import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

/**
 * Capsule controls on a shared 44px height. One `default` (primary) per screen;
 * `secondary` for everything beside it; `plain` inside rows and headers; `ghost`
 * for icons on a glass bar; `glass` for a control floating on its own.
 */
export const buttonVariants = cva(
  "press inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full text-[15px] font-semibold tracking-[-0.01em] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-35",
  {
    variants: {
      variant: {
        default: "glass-rim bg-ink text-paper [--press-glow:var(--paper)]",
        secondary:
          "bg-ink/[0.07] text-ink hover:bg-ink/10 dark:bg-ink/[0.11] dark:hover:bg-ink/[0.16]",
        ghost: "text-ink hover:bg-ink/[0.06]",
        plain: "text-accent hover:bg-accent/[0.07]",
        glass: "glass text-ink",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-4 text-sm",
        icon: "h-11 w-11",
        iconSm: "h-9 w-9",
      },
    },
    compoundVariants: [{ variant: "plain", size: "default", class: "px-3.5" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";

/** An active toggle (loop on, count-in on, mixer open). */
export const engagedKey = "bg-accent-wash text-accent hover:bg-accent-wash";
