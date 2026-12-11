import { describe, expect, it } from "vitest";
import { makeClickWav } from "./clickWav";

describe("makeClickWav", () => {
  it("writes a valid mono 16-bit header and evenly spaced clicks", () => {
    const w = makeClickWav(12, 0.6, 1, 8000);
    const dv = new DataView(w.bytes.buffer);
    const ascii = (o: number) => String.fromCharCode(...w.bytes.slice(o, o + 4));
    expect([ascii(0), ascii(8), ascii(12), ascii(36)]).toEqual(["RIFF", "WAVE", "fmt ", "data"]);
    expect(dv.getUint16(22, true)).toBe(1);
    expect(dv.getUint32(24, true)).toBe(8000);
    expect(dv.getUint32(4, true)).toBe(w.bytes.length - 8);
    expect(dv.getUint32(40, true)).toBe(w.bytes.length - 44);
    expect(w.clickTimes).toHaveLength(12);
    expect(w.clickTimes[1] - w.clickTimes[0]).toBeCloseTo(0.6);
    expect(w.durationSec).toBeCloseTo(1 + 12 * 0.6 + 0.5);
  });

  it("is silent before the first click and loud at it", () => {
    const w = makeClickWav(2, 0.6, 1, 8000);
    const dv = new DataView(w.bytes.buffer);
    const at = (t: number) => Math.abs(dv.getInt16(44 + Math.round(t * 8000) * 2, true));
    expect(at(0.5)).toBe(0);
    let peak = 0;
    for (let i = 0; i < 100; i++) peak = Math.max(peak, at(1 + i / 8000));
    expect(peak).toBeGreaterThan(5000);
  });
});
