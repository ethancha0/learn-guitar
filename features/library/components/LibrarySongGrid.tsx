"use client";

import { useAccount } from "@/lib/supabase/useAccount";
import { useAllSongs } from "../data/songStore";
import { SongGrid } from "./SongGrid";

/** Client wrapper: merges seed songs with anything imported this session. */
export function LibrarySongGrid() {
  const songs = useAllSongs();
  const account = useAccount();
  return <SongGrid songs={songs} account={account.status} />;
}
