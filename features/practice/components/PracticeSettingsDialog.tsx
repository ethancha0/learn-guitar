"use client";

import { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { SwitchRow } from "@/components/ui/Switch";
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
import { LANE_COLORS, oklchColor } from "../data/laneColors";
import { cn } from "@/lib/cn";
import {
  keyLabel,
  normalizeBindingKey,
  sanitizePracticeSettings,
  type LaneKeys,
  type PracticeSettings,
} from "../data/practiceSettings";

const NOTE_SPEED_OPTIONS: { value: number; label: string }[] = [
  { value: 2.2, label: "Slower" },
  { value: 1.6, label: "Normal" },
  { value: 1.1, label: "Fast" },
  { value: 0.8, label: "Fastest" },
];

const HIT_WINDOW_OPTIONS: { value: number; label: string }[] = [
  { value: 0.15, label: "Tight" },
  { value: 0.2, label: "Normal" },
  { value: 0.26, label: "Loose" },
];

/** Key map, note speed, timing window and fret numbers. */
export function PracticeSettingsDialog({
  settings,
  onChange,
}: {
  settings: PracticeSettings;
  onChange: (next: PracticeSettings) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(settings);
  /** Which binding slot is waiting for a keypress, if any. */
  const [listening, setListening] = useState<{ lane: number; alt: boolean } | null>(null);

  useEffect(() => {
    if (!open) setListening(null);
  }, [open]);

  function bindKey(lane: number, alt: boolean, key: string | null) {
    const keys = [...draft.keys] as LaneKeys;
    const altKeys = [...draft.altKeys] as LaneKeys;
    if (key) {
      // A key can only drive one lane — unbind it wherever else it was set.
      for (let i = 0; i < 4; i++) {
        if (altKeys[i] === key) altKeys[i] = "";
        if (keys[i] === key && i !== lane) {
          keys[i] = altKeys[i] || keys[i];
          altKeys[i] = "";
        }
      }
    }
    if (alt) {
      altKeys[lane] = key ?? "";
    } else if (key) {
      keys[lane] = key;
    }
    setDraft({ ...draft, keys, altKeys });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(settings);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Practice settings"
          title="Practice settings"
        >
          <Settings className="h-5 w-5" strokeWidth={1.75} />
        </Button>
      </DialogTrigger>
      {/* Portalled out of the practice surface, so it has to ask for dark. */}
      <DialogContent className="dark max-w-md text-ink">
        <DialogHeader>
          <DialogTitle>Practice settings</DialogTitle>
          <DialogDescription>
            Click a key, then press the one you want. The second row is optional;
            Backspace clears it.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div>
            <div className="grid grid-cols-4 gap-2">
              {LANE_COLORS.map((lane) => (
                <div key={lane.lane} className="flex flex-col items-center gap-2">
                  <span className="flex items-center gap-1.5 text-[13px] text-ink-muted">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: oklchColor(lane.cssVar) }}
                    />
                    {lane.name}
                  </span>
                  <KeyBinder
                    value={draft.keys[lane.lane]}
                    listening={listening?.lane === lane.lane && !listening.alt}
                    onListen={() => setListening({ lane: lane.lane, alt: false })}
                    onBind={(key) => {
                      bindKey(lane.lane, false, key);
                      setListening(null);
                    }}
                    onCancel={() => setListening(null)}
                  />
                  <KeyBinder
                    value={draft.altKeys[lane.lane]}
                    clearable
                    listening={listening?.lane === lane.lane && listening.alt}
                    onListen={() => setListening({ lane: lane.lane, alt: true })}
                    onBind={(key) => {
                      bindKey(lane.lane, true, key);
                      setListening(null);
                    }}
                    onCancel={() => setListening(null)}
                  />
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 text-sm">
            Note speed
            <Select
              value={draft.noteSpeedSec}
              onChange={(e) => setDraft({ ...draft, noteSpeedSec: Number(e.target.value) })}
            >
              {NOTE_SPEED_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </label>

          <label className="flex items-center justify-between gap-3 text-sm">
            Timing window
            <Select
              value={draft.hitWindowSec}
              onChange={(e) => setDraft({ ...draft, hitWindowSec: Number(e.target.value) })}
            >
              {HIT_WINDOW_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </label>

          <SwitchRow
            label="Fret numbers"
            checked={draft.showFretNumbers}
            onChange={() =>
              setDraft({ ...draft, showFretNumbers: !draft.showFretNumbers })
            }
          />
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button
              onClick={() => onChange(sanitizePracticeSettings(draft))}
            >
              Save
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * One binding slot. Click to arm it, then the next keypress is captured
 * (`KeyboardEvent.key`, so ; Space and arrows all work). Escape cancels;
 * Backspace clears when `clearable`.
 */
function KeyBinder({
  value,
  clearable = false,
  listening,
  onListen,
  onBind,
  onCancel,
}: {
  value: string;
  clearable?: boolean;
  listening: boolean;
  onListen: () => void;
  onBind: (key: string | null) => void;
  onCancel: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onListen}
      onBlur={() => listening && onCancel()}
      onKeyDown={(e) => {
        if (!listening) return;
        // Keep the keypress from reaching the dialog (Escape closes it) and
        // from activating the button (Space/Enter).
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") return onCancel();
        if (clearable && (e.key === "Backspace" || e.key === "Delete")) return onBind(null);
        const key = normalizeBindingKey(e.key);
        if (key) onBind(key);
      }}
      className={cn(
        "h-11 w-full rounded-md bg-fill text-center text-[15px] font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent",
        listening && "animate-pulse bg-accent-wash text-accent motion-reduce:animate-none",
        !value && !listening && "font-normal text-ink-muted",
      )}
    >
      {listening ? "…" : keyLabel(value) || "—"}
    </button>
  );
}

export { type PracticeSettings };
