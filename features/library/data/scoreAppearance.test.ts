import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCORE_APPEARANCE,
  migrateScoreAppearance,
  resolveScoreColors,
  sanitizeScoreAppearance,
} from "./songStore";

describe("resolveScoreColors", () => {
  it("follows the theme while the colours are untouched", () => {
    const dark = resolveScoreColors(DEFAULT_SCORE_APPEARANCE, true);
    expect(dark.sheetColor).toBe("#151517");
    expect(dark.inkColor).toBe("#F5F5F7");
    expect(resolveScoreColors(DEFAULT_SCORE_APPEARANCE, false).inkColor).toBe(
      DEFAULT_SCORE_APPEARANCE.inkColor,
    );
  });

  it("keeps a custom palette whole in dark mode", () => {
    const custom = { ...DEFAULT_SCORE_APPEARANCE, sheetColor: "#FDF5E6" };
    const colors = resolveScoreColors(custom, true);
    expect(colors.sheetColor).toBe("#FDF5E6");
    expect(colors.inkColor).toBe(DEFAULT_SCORE_APPEARANCE.inkColor);
  });
});

describe("migrateScoreAppearance", () => {
  it("replaces old defaults and keeps real choices", () => {
    const migrated = sanitizeScoreAppearance(
      migrateScoreAppearance({
        scale: 1.5,
        sheetColor: "#FDF5E6",
        inkColor: "#112233",
      }),
    );
    expect(migrated.scale).toBe(1.5);
    expect(migrated.sheetColor).toBe(DEFAULT_SCORE_APPEARANCE.sheetColor);
    expect(migrated.inkColor).toBe("#112233");
  });

  it("leaves settings saved since the redesign alone", () => {
    const stored = { version: 2, sheetColor: "#FDF5E6" };
    expect(migrateScoreAppearance(stored)).toBe(stored);
  });
});
