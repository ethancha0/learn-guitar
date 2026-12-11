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
 * The row's link is stretched over the whole row rather than wrapped around its
 * content, because Practice and Delete are their own controls and can't nest
 * inside another anchor. Those two sit above it.
 */
export function SongRow({ song }: { song: Song }) {
  const missing = missingFile(song);

  return (
    <li
      className={cn(
        SONG_COLUMNS,
        "group relative min-h-[68px] border-b border-rule last:border-b-0",
      )}
    >
      <div className="flex min-w-0 items-center gap-4">
        <span
          aria-hidden
          className="hidden h-11 w-11 shrink-0 place-items-center rounded-full bg-fill transition-colors group-hover:bg-ink group-hover:text-paper md:grid"
        >
          <Play className="ml-0.5 h-4 w-4 fill-current" strokeWidth={1.5} />
        </span>
        <div className="min-w-0">
          <Link
            href={`/player/${song.id}`}
            className="block truncate text-[17px] font-semibold leading-[22px] tracking-[-0.015em] after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-accent"
          >
            {song.title}
          </Link>
          <p className="mt-0.5 truncate text-sm leading-[18px] text-ink-muted">
            {song.artist}
            <span className="md:hidden"> · {formatDuration(song.durationSec)}</span>
            {missing && <span className="text-ink"> · {missing}</span>}
          </p>
        </div>
      </div>
      <span className="hidden text-sm text-ink-muted md:block">
        <Level difficulty={song.difficulty} />
      </span>
      <span className="hidden text-right text-sm text-ink-muted md:block">
        {song.bpm} bpm
      </span>
      <span className="hidden text-right text-sm text-ink-muted md:block">
        {formatDuration(song.durationSec)}
      </span>
      <div className="relative z-[1] flex items-center justify-end gap-1">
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
