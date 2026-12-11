/** The mark is a music final barline: one thick rule, one thin. */
export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="flex h-5 gap-[3px]">
        <span className="w-[5px] rounded-[1.5px] bg-ink" />
        <span className="w-0.5 rounded-[1px] bg-ink" />
      </span>
      <span className="text-[19px] font-bold tracking-[-0.025em] text-ink">
        Fretly
      </span>
    </span>
  );
}
