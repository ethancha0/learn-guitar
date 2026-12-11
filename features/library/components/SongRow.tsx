import Link from "next/link";
import { Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { Song } from "../types/song";
import { formatDuration } from "./formatDuration";
import { DeleteSongDialog } from "./DeleteSongDialog";

/** Shared by the header row and every song so the columns stay aligned. */
export const SONG_COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 md:grid-cols-[minmax(0,1fr)_140px_80px_64px_152px] md:gap-x-6";

const LEVELS: Song["difficulty"][] = ["beginner", "intermediate", "advanced"];

function Level({ difficulty }: { difficulty: Song["difficulty"] }) {
  const level = LEVELS.indexOf(difficulty);
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="flex items-end gap-0.5">
        {LEVELS.map((name, i) => (
          <span
            key={name}
            className={cn(
              "w-1 rounded-[1px]",
              i <= level ? "bg-ink" : "bg-track",
            )}
            style={{ height: 6 + 4 * i }}
          />
        ))}
      </span>
      <span className="capitalize">{difficulty}</span>
    </span>
  );
}

/** File status is only worth a word when something is missing. */
function missingFile(song: Song): string | null {
  if (!song.hasTab) return "No tab";
  if (!song.hasAudio) return "No recording";
  return null;
}

/**
 * The row's link is a layer over the whole row rather than wrapped around its
 * content, because Practice and Delete are their own controls and can't nest
 * inside another anchor. Those two sit above it.
 */
export function SongRow({ song }: { song: Song }) {
  const missing = missingFile(song);

  return (
    <li
      className={cn(
        SONG_COLUMNS,
        // The hairline starts at the text, not the edge, as in an inset list.
        "group relative min-h-[72px] pl-5 pr-2.5 before:absolute before:bottom-0 before:left-5 before:right-5 before:h-px before:bg-rule last:before:hidden md:px-5 md:before:left-[80px]",
      )}
    >
      <Link
        href={`/player/${song.id}`}
        aria-label={`${song.title}, ${song.artist}`}
        className="press press-row !absolute inset-0 hover:bg-ink/[0.025] focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-accent"
      />
      <div className="pointer-events-none flex min-w-0 items-center gap-4">
        <span
          aria-hidden
          className="hidden h-11 w-11 shrink-0 place-items-center rounded-full bg-ink/[0.07] transition-colors duration-200 group-hover:bg-ink group-hover:text-paper dark:bg-ink/[0.11] md:grid"
        >
          <Play className="ml-0.5 h-4 w-4 fill-current" strokeWidth={1.5} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold leading-[22px] tracking-[-0.015em]">
            {song.title}
          </p>
          <p className="mt-0.5 truncate text-sm leading-[18px] text-ink-muted">
            {song.artist}
            <span className="md:hidden"> · {formatDuration(song.durationSec)}</span>
            {missing && <span className="text-ink"> · {missing}</span>}
          </p>
        </div>
      </div>
      <span className="pointer-events-none hidden text-sm text-ink-muted md:block">
        <Level difficulty={song.difficulty} />
      </span>
      <span className="pointer-events-none hidden text-right text-sm text-ink-muted md:block">
        {song.bpm} bpm
      </span>
      <span className="pointer-events-none hidden text-right text-sm text-ink-muted md:block">
        {formatDuration(song.durationSec)}
      </span>
      <div className="pointer-events-none relative z-[1] flex items-center justify-end gap-1 [&>*]:pointer-events-auto">
        <Link
          href={`/practice/${song.id}`}
          className={buttonVariants({
            variant: "plain",
            className: "hidden md:inline-flex",
          })}
        >
          Practice
        </Link>
        <DeleteSongDialog song={song} />
      </div>
    </li>
  );
}
