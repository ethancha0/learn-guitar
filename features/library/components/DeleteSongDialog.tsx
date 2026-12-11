"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";
import { deleteSong } from "../data/deleteSong";
import type { Song } from "../types/song";

/**
 * The delete button on a song row, plus the confirmation it opens. Removing a
 * song throws away the imported files, so it is never a single click — and the
 * button itself stays out of the way until the row is hovered or focused (on touch
 * there is no hover, so it is always drawn there).
 */
export function DeleteSongDialog({ song }: { song: Song }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setBusy(true);
    setError(null);
    try {
      await deleteSong(song.id);
      setOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not delete this song: ${err.message}`
          : "Could not delete this song. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Delete ${song.title}`}
          title="Delete"
          className={cn(
            "press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/[0.07] hover:text-ink",
            "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-accent",
            // Revealed on hover with a pointer, always drawn on touch.
            "md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 md:data-[state=open]:opacity-100",
          )}
        >
          <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-[340px]" showClose={false}>
        <DialogHeader>
          <DialogTitle>Delete this song?</DialogTitle>
          <DialogDescription>
            {song.title}, {song.artist}
          </DialogDescription>
        </DialogHeader>

        <p className="text-[15px] leading-[22px]">
          The tab, the recording and this song&rsquo;s sync settings are removed
          from your account and this device. This cannot be undone.
        </p>

        {error && (
          <p className="text-sm text-accent" role="alert">
            {error}
          </p>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={busy}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            onClick={handleDelete}
            disabled={busy}
            className="bg-accent text-white dark:text-paper"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
