import Link from "next/link";
import { AuthButton } from "@/components/auth/AuthButton";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

export function TopBar() {
  return (
    <header className="flex h-[60px] shrink-0 items-center justify-between gap-4 border-b border-rule px-4 md:px-12">
      <Link
        href="/library"
        aria-label="Fretly library"
        className="flex h-11 items-center rounded-md focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Wordmark />
      </Link>
      <div className="flex min-w-0 items-center gap-1">
        <ThemeToggle />
        <AuthButton />
      </div>
    </header>
  );
}
