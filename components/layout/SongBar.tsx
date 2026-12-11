import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/cn";

const VIEWS = [
  { id: "score", label: "Score", path: "player" },
  { id: "practice", label: "Practice", path: "practice" },
] as const;

/**
 * Top bar for a single song: back to the library, the title, and a switch
 * between reading the score and playing the note highway. The switch is hidden
 * on phones because practice is played on a keyboard.
 */
export function SongBar({
  songId,
  title,
  subtitle,
  mobileSubtitle,
  view,
  actions,
}: {
  songId: string;
  title: string;
  subtitle: string;
  mobileSubtitle?: string;
  view: (typeof VIEWS)[number]["id"];
  actions?: React.ReactNode;
}) {
  return (
    <header className="grid min-h-[60px] shrink-0 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 border-b border-rule px-2 pt-[env(safe-area-inset-top)] md:min-h-[68px] md:grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] md:px-7">
      <div>
        <Link
          href="/library"
          aria-label="Back to library"
          className="inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-md text-[15px] hover:opacity-70 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent md:-ml-1"
        >
          <ChevronLeft className="h-6 w-6 md:h-5 md:w-5" strokeWidth={1.75} />
          <span className="hidden md:inline">Library</span>
        </Link>
      </div>

      <div className="min-w-0 text-center">
        <h1 className="truncate text-[17px] font-semibold leading-[22px] tracking-[-0.015em]">
          {title}
        </h1>
        <p className="truncate text-[13px] leading-[18px] text-ink-muted">
          <span className={cn(mobileSubtitle && "hidden md:inline")}>
            {subtitle}
          </span>
          {mobileSubtitle && <span className="md:hidden">{mobileSubtitle}</span>}
        </p>
      </div>

      <div className="flex min-w-11 items-center justify-end gap-2">
        <nav
          aria-label="Song view"
          className="hidden rounded-full bg-fill p-[3px] md:inline-flex"
        >
          {VIEWS.map(({ id, label, path }) => (
            <Link
              key={id}
              href={`/${path}/${songId}`}
              aria-current={id === view ? "page" : undefined}
              className={cn(
                "flex h-[38px] items-center rounded-full px-[18px] text-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-accent",
                id === view
                  ? "bg-segment font-semibold text-ink shadow-[0_1px_4px_rgb(0_0_0/0.14)]"
                  : "font-medium text-ink-muted hover:text-ink",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        {actions}
      </div>
    </header>
  );
}
