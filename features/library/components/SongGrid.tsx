import { cn } from "@/lib/cn";
import type { Account } from "@/lib/supabase/useAccount";
import type { Song } from "../types/song";
import { SONG_COLUMNS, SongRow } from "./SongRow";

export function SongGrid({
  songs,
  account,
}: {
  songs: Song[];
  account: Account["status"];
}) {
  if (songs.length === 0) {
    return (
      <div className="rounded-xl bg-paper px-6 py-16 text-center">
        <p className="text-xl font-bold tracking-[-0.02em]">No songs yet</p>
        <p className="mx-auto mt-2 max-w-xs text-[15px] leading-[22px] text-ink-muted">
          Import a tab and its recording to start playing.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        aria-hidden
        className={cn(
          SONG_COLUMNS,
          "hidden px-5 pb-2.5 text-[13px] text-ink-muted md:grid",
        )}
      >
        <span className="pl-[60px]">Title</span>
        <span>Level</span>
        <span className="text-right">Tempo</span>
        <span className="text-right">Length</span>
        <span />
      </div>
      <ul className="overflow-hidden rounded-[28px] bg-paper">
        {songs.map((song) => (
          <SongRow key={song.id} song={song} account={account} />
        ))}
      </ul>
    </div>
  );
}
