/** A titled group inside the mixer or levels panel, closed above by a hairline. */
export function PanelSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5 border-t border-rule py-[18px]">
      <div className="flex min-h-[18px] items-center justify-between">
        <h3 className="text-[13px] font-semibold leading-[18px] text-ink-muted">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}
