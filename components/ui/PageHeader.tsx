interface PageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="flex items-end justify-between gap-5">
      <div className="min-w-0">
        <h1 className="text-4xl font-bold tracking-[-0.032em] md:text-5xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-[15px] text-ink-muted md:mt-2 md:text-[17px]">
            {subtitle}
          </p>
        )}
      </div>
      {actions}
    </header>
  );
}
