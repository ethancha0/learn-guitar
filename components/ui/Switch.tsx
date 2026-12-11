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
      className="flex min-h-12 w-full items-center justify-between gap-4 rounded-md text-left [-webkit-tap-highlight-color:transparent] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
    >
      <span className="min-w-0">
        <span className="block text-sm">{label}</span>
        {detail && (
          <span className="block text-[13px] leading-[18px] text-ink-muted">
            {detail}
          </span>
        )}
      </span>
      <span aria-hidden className="switch">
        <span className="switch-thumb" />
      </span>
    </button>
  );
}
