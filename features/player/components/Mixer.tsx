"use client";

import { Check, ChevronRight, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PanelSection } from "@/components/ui/PanelSection";
import { Select } from "@/components/ui/Select";
import { Slider } from "@/components/ui/Slider";
import { SwitchRow } from "@/components/ui/Switch";
import { cn } from "@/lib/cn";
import type { ScoreAppearance } from "@/features/library/data/songStore";
import {
  SPEED_PERCENT_MIN,
  SPEED_PERCENT_STEP,
  SPEED_SLIDER_MAX,
} from "@/features/player/data/playbackSpeed";
import { AudioOffsetControl } from "./AudioOffsetControl";
import { LevelControl } from "./LevelControl";
import {
  mediaVolumeIsSettable,
  useAudioContextState,
} from "@/features/player/data/audioEngine";

export interface MixerTrack {
  index: number;
  name: string;
  /** 0–1.5 volume multiplier. */
  volume: number;
  muted: boolean;
  soloed: boolean;
}

interface MixerProps {
  /** Speed label (can exceed 100%) and slider position (capped at 100%). */
  speedPercent: number;
  speedSliderPercent: number;
  onSpeedPercent: (percent: number) => void;
  speedDisabled?: boolean;
  tabOnly: boolean;
  onTabOnlyToggle: () => void;
  tabOnlyDisabled?: boolean;
  scoreAppearance: ScoreAppearance;
  /** Colours as drawn now, which follow the theme until one is picked. */
  scoreColors: Pick<
    ScoreAppearance,
    "sheetColor" | "inkColor" | "staffLineColor" | "barNumberColor"
  >;
  onScoreAppearance: (appearance: ScoreAppearance) => void;
  onScoreAppearanceReset: () => void;
  /** A bar of metronome clicks before playback starts. */
  countIn: boolean;
  onCountInToggle: () => void;
  countInDisabled?: boolean;
  offsetMs: number;
  onOffsetChange: (nextMs: number) => void;
  onOffsetReset: () => void;
  onAutoAlign: () => void;
  autoAligning?: boolean;
  hasBacking: boolean;
  backing: number;
  backingMuted: boolean;
  onBacking: (v: number) => void;
  onBackingMute: (muted: boolean) => void;
  /** Synthesized reference tone for the track currently shown in the tab. */
  hasSynth: boolean;
  synth: number;
  synthMuted: boolean;
  onSynth: (v: number) => void;
  onSynthMute: (muted: boolean) => void;
  synthTrackName?: string;
  tracks: MixerTrack[];
  shownTrackIndex: number;
  onShowTrack: (index: number) => void;
  onClose: () => void;
}

function SettingSlider({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-sm leading-5">
        <span>{label}</span>
        <span className="text-ink-muted">{format(value)}</span>
      </span>
      <Slider
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        aria-valuetext={format(value)}
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex h-11 cursor-pointer items-center justify-between gap-3 text-sm">
      {label}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-12 cursor-pointer rounded-full border border-rule bg-transparent p-0 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0"
      />
    </label>
  );
}

const times = (v: number) => `${v.toFixed(2).replace(/0$/, "")}×`;
const pixels = (v: number) => `${v} px`;

/**
 * Why the levels might not be doing anything.
 *
 * The synth and (on iOS) the recording both play through one `AudioContext`,
 * which browsers keep asleep until a user gesture wakes it — and which iOS
 * additionally parks in `interrupted` after a call or a screen lock. When that
 * happens the sliders move and nothing changes, which is impossible to guess
 * at; saying so beats leaving it silent.
 */
function AudioEngineNote() {
  const state = useAudioContextState();
  if (state === "running") return null;
  return (
    <p
      className="text-[13px] leading-[18px] text-accent"
      role="status"
    >
      {state === "interrupted"
        ? "Audio was interrupted by the system. Press play to start it again."
        : "Audio hasn't started yet. Press play to wake it up."}
      {!mediaVolumeIsSettable() &&
        " On iOS the recording level runs through it too."}
    </p>
  );
}

/**
 * Levels, timing and score settings. A panel beside the score on desktop; on
 * phones a bottom sheet that also holds the transport controls that don't fit
 * in the bar.
 */
export function Mixer({
  speedPercent,
  speedSliderPercent,
  onSpeedPercent,
  speedDisabled,
  tabOnly,
  onTabOnlyToggle,
  tabOnlyDisabled,
  scoreAppearance,
  scoreColors,
  onScoreAppearance,
  onScoreAppearanceReset,
  countIn,
  onCountInToggle,
  countInDisabled,
  offsetMs,
  onOffsetChange,
  onOffsetReset,
  onAutoAlign,
  autoAligning,
  hasBacking,
  backing,
  backingMuted,
  onBacking,
  onBackingMute,
  hasSynth,
  synth,
  synthMuted,
  onSynth,
  onSynthMute,
  synthTrackName,
  tracks,
  shownTrackIndex,
  onShowTrack,
  onClose,
}: MixerProps) {
  // A picked colour is saved together with the ones on screen, so the palette
  // someone adjusted in dark mode stays the palette they were looking at.
  const setColor = (change: Partial<typeof scoreColors>) =>
    onScoreAppearance({ ...scoreAppearance, ...scoreColors, ...change });

  return (
    <>
      {/* Tap outside to close, phone only; on desktop the panel sits beside
          the score rather than over it. */}
      <div
        className="fixed inset-0 z-30 bg-black/35 md:hidden"
        onClick={onClose}
        aria-hidden
      />
      <aside
        aria-label="Mixer"
        className="fixed inset-x-0 bottom-0 z-40 flex max-h-[80dvh] flex-col overflow-y-auto overscroll-contain rounded-t-xl bg-paper-raised px-5 pb-[max(1rem,env(safe-area-inset-bottom))] md:static md:z-auto md:max-h-none md:w-[336px] md:shrink-0 md:rounded-none md:border-l md:border-rule md:bg-paper md:px-6"
      >
        <div className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between bg-inherit">
          <h2 className="text-xl font-bold tracking-[-0.02em]">Mixer</h2>
          <Button
            variant="secondary"
            size="iconSm"
            aria-label="Close mixer"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {(hasBacking || hasSynth) && (
          <PanelSection title="Levels">
            {hasBacking && (
              <LevelControl
                label="Recording"
                volume={backing}
                muted={backingMuted}
                onVolume={onBacking}
                onMuteToggle={() => onBackingMute(!backingMuted)}
              />
            )}
            {hasSynth && (
              <LevelControl
                label={synthTrackName ? `Synth: ${synthTrackName}` : "Synth"}
                volume={synth}
                muted={synthMuted}
                onVolume={onSynth}
                onMuteToggle={() => onSynthMute(!synthMuted)}
              />
            )}
            <AudioEngineNote />
          </PanelSection>
        )}

        <PanelSection title="Playback">
          <SettingSlider
            label="Speed"
            min={SPEED_PERCENT_MIN}
            max={SPEED_SLIDER_MAX}
            step={SPEED_PERCENT_STEP}
            value={speedSliderPercent}
            format={() => `${speedPercent}%`}
            onChange={onSpeedPercent}
            disabled={speedDisabled}
          />
          <div>
            <SwitchRow
              label="Count-in"
              detail="One bar of clicks first"
              checked={countIn}
              onChange={onCountInToggle}
              disabled={countInDisabled}
            />
            <SwitchRow
              label="Tab only"
              checked={tabOnly}
              onChange={onTabOnlyToggle}
              disabled={tabOnlyDisabled}
            />
          </div>
        </PanelSection>

        {hasBacking && (
          <PanelSection title="Timing">
            <AudioOffsetControl
              offsetMs={offsetMs}
              onChange={onOffsetChange}
              onReset={onOffsetReset}
              onAutoAlign={onAutoAlign}
              autoAligning={autoAligning}
            />
          </PanelSection>
        )}

        {tracks.length > 0 && (
          <PanelSection title="Part shown">
            <div>
              {tracks.map((track) => {
                const shown = track.index === shownTrackIndex;
                return (
                  <button
                    key={track.index}
                    type="button"
                    aria-pressed={shown}
                    onClick={() => onShowTrack(track.index)}
                    className={cn(
                      "flex min-h-11 w-full items-center justify-between gap-3 rounded-md text-left text-[15px] hover:opacity-70 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-accent",
                      shown && "font-semibold",
                    )}
                  >
                    <span className="min-w-0 truncate">{track.name}</span>
                    {shown && (
                      <Check className="h-[18px] w-[18px] shrink-0 text-accent" />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-[13px] leading-[18px] text-ink-muted">
              The synth plays the part shown.
            </p>
          </PanelSection>
        )}

        <PanelSection
          title="Score"
          action={
            <Button
              variant="ghost"
              size="iconSm"
              aria-label="Reset score appearance"
              title="Reset score appearance"
              onClick={onScoreAppearanceReset}
              className="-my-2 -mr-2 text-ink-muted"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          }
        >
          <SettingSlider
            label="Zoom"
            min={0.75}
            max={2}
            step={0.05}
            value={scoreAppearance.scale}
            format={times}
            onChange={(scale) => onScoreAppearance({ ...scoreAppearance, scale })}
          />
          <SettingSlider
            label="Spacing"
            min={0.35}
            max={2}
            step={0.05}
            value={scoreAppearance.stretch}
            format={times}
            onChange={(stretch) =>
              onScoreAppearance({ ...scoreAppearance, stretch })
            }
          />
          <details className="group">
            <summary className="flex h-11 cursor-pointer list-none items-center justify-between rounded-md text-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
              Numbers and colors
              <ChevronRight className="h-[18px] w-[18px] text-ink-muted transition-transform group-open:rotate-90" />
            </summary>
            <div className="flex flex-col gap-2.5 pt-2">
              <SettingSlider
                label="Tab numbers"
                min={10}
                max={22}
                step={1}
                value={scoreAppearance.tabNumberSize}
                format={pixels}
                onChange={(tabNumberSize) =>
                  onScoreAppearance({ ...scoreAppearance, tabNumberSize })
                }
              />
              <SettingSlider
                label="Bar numbers"
                min={9}
                max={18}
                step={1}
                value={scoreAppearance.barNumberSize}
                format={pixels}
                onChange={(barNumberSize) =>
                  onScoreAppearance({ ...scoreAppearance, barNumberSize })
                }
              />
              <label className="flex items-center justify-between gap-3 text-sm">
                Number font
                <Select
                  value={scoreAppearance.numberFontFamily}
                  onChange={(e) =>
                    onScoreAppearance({
                      ...scoreAppearance,
                      numberFontFamily: e.target.value,
                    })
                  }
                >
                  <option value="Arial">Arial</option>
                  <option value="Serif">Serif</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Verdana">Verdana</option>
                </Select>
              </label>
              <div>
                <ColorField
                  label="Sheet"
                  value={scoreColors.sheetColor}
                  onChange={(sheetColor) => setColor({ sheetColor })}
                />
                <ColorField
                  label="Notes"
                  value={scoreColors.inkColor}
                  onChange={(inkColor) => setColor({ inkColor })}
                />
                <ColorField
                  label="Staff lines"
                  value={scoreColors.staffLineColor}
                  onChange={(staffLineColor) => setColor({ staffLineColor })}
                />
                <ColorField
                  label="Bar numbers"
                  value={scoreColors.barNumberColor}
                  onChange={(barNumberColor) => setColor({ barNumberColor })}
                />
              </div>
            </div>
          </details>
        </PanelSection>
      </aside>
    </>
  );
}
