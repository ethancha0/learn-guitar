"use client";

import { useAllSongs } from "../data/songStore";

/** Client-side because the count comes from the same store the list does. */
export function SongCount() {
  const count = useAllSongs().length;
  return <>{`${count} ${count === 1 ? "song" : "songs"}`}</>;
}
