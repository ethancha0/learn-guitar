/**
 * A short WAV of evenly spaced clicks for latency calibration. Played through an
 * `<audio>` element, the same path as a song, so the measured delay is the one
 * scoring has to cancel. Pure: returns the file bytes and where each click is.
 */

export interface ClickWav {
  bytes: Uint8Array;
  /** When each click starts, seconds from the start of the file. */
  clickTimes: number[];
  durationSec: number;
}

export function makeClickWav(
  count: number,
  intervalSec: number,
  leadInSec = 1,
  sampleRate = 44100,
): ClickWav {
  const durationSec = leadInSec + count * intervalSec + 0.5;
  const samples = Math.round(durationSec * sampleRate);
  const pcm = new Int16Array(samples);
  const clickTimes: number[] = [];
  const clickLen = Math.round(0.03 * sampleRate);
  for (let c = 0; c < count; c++) {
    const t = leadInSec + c * intervalSec;
    clickTimes.push(t);
    const start = Math.round(t * sampleRate);
    for (let i = 0; i < clickLen && start + i < samples; i++) {
      const env = Math.exp((-6 * i) / clickLen);
      pcm[start + i] = Math.round(0.8 * 32767 * env * Math.sin((2 * Math.PI * 1000 * i) / sampleRate));
    }
  }

  const bytes = new Uint8Array(44 + pcm.length * 2);
  const view = new DataView(bytes.buffer);
  const text = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + pcm.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, pcm.length * 2, true);
  pcm.forEach((s, i) => view.setInt16(44 + i * 2, s, true));
  return { bytes, clickTimes, durationSec };
}
