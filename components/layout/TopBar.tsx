import Link from "next/link";
import { AuthButton } from "@/components/auth/AuthButton";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

export function TopBar() {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20">
      <div
        aria-hidden
        className="scroll-edge absolute inset-x-0 top-0 h-[calc(env(safe-area-inset-top)+84px)] [--scroll-edge:var(--ground)]"
      />
      <div className="relative flex items-center justify-between gap-4 px-4 pt-[calc(env(safe-area-inset-top)+12px)] md:px-12 [&>*]:pointer-events-auto">
        <Link
          href="/library"
          aria-label="Fretly library"
          className="press glass flex h-12 items-center rounded-full px-5 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Wordmark />
        </Link>
        <div className="glass flex h-12 min-w-0 items-center rounded-full px-0.5">
          <ThemeToggle />
          <AuthButton />
        </div>
      </div>
    </header>
  );
}
