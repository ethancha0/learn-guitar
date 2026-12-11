import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALIGNER_VERSION } from "./alignerVersion";

describe("ALIGNER_VERSION", () => {
  // Out of step, the app either never re-aligns old songs or re-aligns every
  // song on every open.
  it("matches align.py", () => {
    const source = readFileSync("align/align.py", "utf8");
    expect(source).toMatch(new RegExp(`^ALIGNER_VERSION = ${ALIGNER_VERSION}$`, "m"));
  });
});
