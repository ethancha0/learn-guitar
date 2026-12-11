import { cn } from "@/lib/cn";

/** The readouts above the highway. Combo is the one to glance at mid-run. */
export function PracticeHud({
  score,
  combo,
  accuracy,
  condition,
  bar,
  totalBars,
}: {
  score: number;
  combo: number;
  accuracy: number;
  condition: number;
  bar: number;
  totalBars: number;
}) {
  return (
    <div className="mx-auto grid w-full max-w-[1040px] grid-cols-3 items-center gap-4 sm:grid-cols-5 sm:gap-8">
      <Readout label="Accuracy">{Math.round(accuracy)}%</Readout>
      <Readout label="Score" className="hidden sm:block">
        {Math.round(score).toLocaleString()}
      </Readout>
      <div className="text-center">
        <p className="text-[60px] font-bold leading-[60px] tracking-[-0.04em] text-accent">
          {combo}
        </p>
        <p className="text-[13px] leading-[18px] text-ink-muted">Combo</p>
      </div>
      <Readout label="Bar" className="text-right">
        {bar}
        <span className="font-normal text-ink-muted"> / {totalBars}</span>
      </Readout>
      <div className="hidden text-right sm:block">
        <div className="flex h-[34px] items-center">
          <div
            role="meter"
            aria-label="Condition"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(condition)}
            title="A miss costs 7, a hit earns 2"
            className="h-1.5 w-full overflow-hidden rounded-full bg-track"
          >
            <div
              className={cn(
                "h-full rounded-full",
                condition <= 40 ? "bg-accent" : "bg-ink",
              )}
              style={{ width: `${condition}%`, transition: "width 120ms linear" }}
            />
          </div>
        </div>
        <p className="mt-0.5 text-[13px] leading-[18px] text-ink-muted">
          Condition
        </p>
      </div>
    </div>
  );
}

function Readout({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <p className="text-[28px] font-semibold leading-[34px] tracking-[-0.025em]">
        {children}
      </p>
      <p className="mt-0.5 text-[13px] leading-[18px] text-ink-muted">{label}</p>
    </div>
  );
}
