import { cn } from "@/lib/cn";

/** A labelled on/off row. The whole row is the target. */
export function SwitchRow({
  label,
  detail,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className="flex min-h-12 w-full items-center justify-between gap-4 rounded-md text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
    >
      <span className="min-w-0">
        <span className="block text-sm">{label}</span>
        {detail && (
          <span className="block text-[13px] leading-[18px] text-ink-muted">
            {detail}
          </span>
        )}
      </span>
      <span
        aria-hidden
        className={cn(
          "flex h-8 w-[52px] shrink-0 rounded-full p-0.5 transition-colors",
          checked ? "bg-ink" : "bg-track",
        )}
      >
        <span
          className={cn(
            "h-7 w-7 rounded-full shadow-sm transition-transform motion-reduce:transition-none",
            checked ? "translate-x-5 bg-paper" : "bg-white",
          )}
        />
      </span>
    </button>
  );
}
