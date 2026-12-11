/** A titled group in a panel: the name outside, its controls on an inset card. */
export function PanelSection({
  title,
  action,
  footer,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  /** A line of explanation under the card. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="pb-5">
      <div className="flex min-h-8 items-center justify-between px-4">
        <h3 className="text-[13px] font-semibold leading-[18px] text-ink-muted">
          {title}
        </h3>
        {action}
      </div>
      <div className="flex flex-col gap-3 rounded-lg bg-ink/[0.045] px-4 py-3.5 dark:bg-ink/[0.07]">
        {children}
      </div>
      {footer && (
        <p className="px-4 pt-2 text-[13px] leading-[18px] text-ink-muted">
          {footer}
        </p>
      )}
    </section>
  );
}
