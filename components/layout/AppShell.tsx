"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "./TopBar";

/** Routes that take the whole window and draw their own `SongBar`. */
const IMMERSIVE = ["/player/", "/practice/"];

/**
 * The chrome around every route. The content column is a flex column so
 * full-height routes can size their own scroll areas instead of scrolling the
 * whole page.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (IMMERSIVE.some((prefix) => pathname.startsWith(prefix))) {
    return (
      <main className="flex h-dvh w-full flex-col overflow-hidden">
        {children}
      </main>
    );
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden">
      <TopBar />
      <main className="min-h-0 flex-1 overflow-y-auto px-5 pb-16 pt-8 md:px-12 md:pb-[72px] md:pt-16">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
