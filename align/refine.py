"""Beat-level refinement of a DTW alignment.

MrMsDTW finds the right neighbourhood but not always the right beat: its finest
pass works on blurred chroma and onset features inside a narrow band around a
coarse path, so on fast or repetitive music it can sit tens of milliseconds off,
or settle on the wrong repetition of a groove. This pass re-decides every beat
against the audio itself:

1. **Features** at 10 ms: per-band onset flux (40 mel bands, so a hi-hat, a kick
   and a bass note are separate evidence) plus chroma (which chord is playing,
   the evidence that tells one repetition of a groove from the next).
2. **Reference line**: a robust straight line through the DTW path. Each beat's
   candidate offsets are measured relative to it, so the search space stays as
   narrow as the path's own wander plus a margin.
3. **Evidence surface**: for every beat, the normalised correlation between an
   8-beat window of the rendered score and the recording, at every candidate
   offset.
4. **Path**: Viterbi through the surface. Moving the offset costs a little per
   10 ms, so the path follows real tempo changes but not noise; a jump of any
   size costs a flat amount, so an extra intro bar or a cut section in the
   recording can still be followed.

It returns one point per beat plus how much the audio supports each one, which
is what the alignment's confidence is judged on (`report`).

Measured on nine fixtures (see bench.py): median error 2-8 ms per song, and no
beat more than half a sixteenth out, against 3-16 ms and up to 30% for DTW
alone.
"""

from __future__ import annotations

import numpy as np

SR = 22050
HOP = 220
DT = HOP / SR  # ~10 ms

#: Correlation window, in beats, centred on each beat.
WINDOW_BEATS = 8
#: Search margin beyond the DTW path's own spread, seconds.
MARGIN_SEC = 0.4
#: Cost of moving the offset by one 10 ms frame between consecutive beats.
STEP_COST = 0.02
#: Flat cost of a jump of any size (an inserted or missing section).
JUMP_COST = 2.5
#: How close a manual anchor holds the path, seconds.
ANCHOR_TOLERANCE_SEC = 0.03
#: Never search more than this far from the reference line, seconds.
MAX_RANGE_SEC = 60.0


def features(audio: np.ndarray) -> np.ndarray:
    """Onset flux per mel band, stacked on chroma, at `HOP` samples per frame."""
    import librosa

    mel = librosa.feature.melspectrogram(
        y=audio, sr=SR, n_fft=1024, hop_length=HOP, n_mels=40, fmin=40, fmax=10000
    )
    log = np.log1p(100 * mel / (np.percentile(mel, 99) + 1e-9))
    flux = np.pad(np.maximum(0, np.diff(log, axis=1)), ((0, 0), (1, 0)))
    # Remove each band's local mean (0.5 s), so a loud sustained section does
    # not outweigh the attacks that actually locate a beat.
    k = int(0.5 / DT)
    c = np.cumsum(np.pad(flux, ((0, 0), (k // 2 + 1, k // 2))), axis=1)
    flux = flux - (c[:, k:] - c[:, :-k])[:, : flux.shape[1]] / k
    flux /= flux.std(axis=1, keepdims=True) + 1e-9

    chroma = librosa.feature.chroma_stft(y=audio, sr=SR, n_fft=4096, hop_length=HOP)
    chroma = chroma - chroma.mean(axis=0, keepdims=True)
    chroma /= np.linalg.norm(chroma, axis=0, keepdims=True) + 1e-6
    n = min(flux.shape[1], chroma.shape[1])
    # Equal total weight: 40 flux bands scaled down to match 12 chroma bins.
    return np.vstack([flux[:, :n] / np.sqrt(40), chroma[:, :n]]).astype(np.float32)


def robust_line(score: np.ndarray, audio: np.ndarray) -> tuple[float, float]:
    """`audio ≈ ratio * score + offset`, fitted so a wrong section of the path
    cannot tilt it: the median slope between points far apart, then the median
    intercept."""
    if score.size < 2:
        return 1.0, float(audio[0] - score[0]) if score.size else 0.0
    span = score[-1] - score[0]
    gap = max(span / 4, 1e-6)
    j = np.searchsorted(score, score + gap)
    ok = j < score.size
    if ok.sum() >= 3:
        slopes = (audio[j[ok]] - audio[ok]) / (score[j[ok]] - score[ok])
        ratio = float(np.median(slopes))
    else:
        ratio = float((audio[-1] - audio[0]) / max(span, 1e-6))
    ratio = float(np.clip(ratio, 0.5, 2.0))
    return ratio, float(np.median(audio - ratio * score))


def _xcorr(y: np.ndarray, x: np.ndarray) -> np.ndarray:
    nfft = 1 << int(np.ceil(np.log2(x.shape[1] + y.shape[1])))
    spec = np.fft.rfft(y, nfft) * np.conj(np.fft.rfft(x, nfft))
    return np.fft.irfft(spec.sum(axis=0), nfft)


def surface(ref: np.ndarray, rec: np.ndarray, centers: np.ndarray, win: float,
            lags: np.ndarray) -> np.ndarray:
    """Normalised correlation of a `win`-second window of `ref` around each of
    `centers` with `rec`, at every lag (frames) in `lags`."""
    w = max(int(win / DT), 1)
    out = np.zeros((len(centers), len(lags)), np.float32)
    for k, c in enumerate(centers):
        a0 = int(round(c / DT)) - w // 2
        x = np.zeros((ref.shape[0], w), np.float32)
        i0, i1 = max(0, a0), min(ref.shape[1], a0 + w)
        if i1 > i0:
            x[:, i0 - a0:i1 - a0] = ref[:, i0:i1]
        y = np.zeros((ref.shape[0], len(lags) + w), np.float32)
        g0 = a0 + lags[0]
        s0, s1 = max(0, g0), min(rec.shape[1], g0 + y.shape[1])
        if s1 > s0:
            y[:, s0 - g0:s1 - g0] = rec[:, s0:s1]
        corr = _xcorr(y, x)[: len(lags)]
        energy = np.r_[0, np.cumsum((y ** 2).sum(axis=0))]
        ey = np.sqrt(np.maximum(energy[w:w + len(lags)] - energy[: len(lags)], 0))
        out[k] = corr / (np.sqrt((x ** 2).sum()) * ey + 1e-3 * w)
    return out


def viterbi(evidence: np.ndarray, step_cost: float, jump_cost: float) -> np.ndarray:
    """Highest-scoring path through `evidence` (beats x lags), paying
    `step_cost` per lag moved between consecutive beats, capped at `jump_cost`.

    The per-step penalty is a distance transform, done as two running maxima
    so it is linear in the lag count without needing numba.
    """
    n, m = evidence.shape
    idx = np.arange(m)
    score = evidence[0].astype(np.float64)
    back = np.empty((n, m), np.int32)
    for t in range(1, n):
        # Best predecessor at or below each lag: max_j<=i D[j] - c*(i-j).
        v = score + step_cost * idx
        run = np.maximum.accumulate(v)
        fwd_arg = np.maximum.accumulate(np.where(v >= run, idx, 0))
        fwd = run - step_cost * idx
        # ...and at or above it.
        u = (score - step_cost * idx)[::-1]
        run_u = np.maximum.accumulate(u)
        bwd_arg = (m - 1 - np.maximum.accumulate(np.where(u >= run_u, idx, 0)))[::-1]
        bwd = run_u[::-1] + step_cost * idx
        best = np.where(fwd >= bwd, fwd, bwd)
        arg = np.where(fwd >= bwd, fwd_arg, bwd_arg)
        j = int(score.argmax())
        jump = score[j] - jump_cost
        use = jump > best
        best[use] = jump
        arg[use] = j
        back[t] = arg
        score = best + evidence[t]
    path = np.empty(n, np.int64)
    path[-1] = int(score.argmax())
    for t in range(n - 1, 0, -1):
        path[t - 1] = back[t, path[t]]
    return path


def refine(ref_audio: np.ndarray, rec_audio: np.ndarray, beats: np.ndarray,
           tempo_bpm: float, guide_points: list[dict], anchors=(),
           ref_feats: np.ndarray | None = None, rec_feats: np.ndarray | None = None):
    """Re-align every beat. Returns ``(beats, audio_times, evidence, report)``
    for the beats that land inside the recording, or ``None`` when there is
    nothing to refine (too few beats, or a path outside the recording).

    `guide_points` is the DTW path as ``{scoreTime, audioTime}``; `anchors` are
    manual ``{scoreTime, audioTime}`` corrections, which the result honours.
    """
    beats = np.asarray(beats, dtype=np.float64)
    if beats.size < 4 or len(guide_points) < 2:
        return None
    gs = np.array([p["scoreTime"] for p in guide_points])
    ga = np.array([p["audioTime"] for p in guide_points])
    guide = np.interp(beats, gs, ga)

    A = features(ref_audio) if ref_feats is None else ref_feats
    B = features(rec_audio) if rec_feats is None else rec_feats

    ratio, offset = robust_line(gs, ga)
    # Stretch the reference to the recording's tempo, so a window of score
    # covers the same music as the window of recording it is compared with.
    stretch = np.clip(
        np.round(np.arange(int(A.shape[1] * ratio)) / ratio).astype(int), 0, A.shape[1] - 1
    )
    A = A[:, stretch]
    centers = beats * ratio
    line = centers + offset

    spread = guide - line
    lo = max(np.percentile(spread, 1) - MARGIN_SEC, -MAX_RANGE_SEC)
    hi = min(np.percentile(spread, 99) + MARGIN_SEC, MAX_RANGE_SEC)
    lags = np.arange(int(np.floor((lo + offset) / DT)), int(np.ceil((hi + offset) / DT)) + 1)
    win = WINDOW_BEATS * 60.0 / max(tempo_bpm or 120.0, 1.0)
    E = surface(A, B, centers, win, lags).astype(np.float64)

    # Manual anchors: near each one, only offsets that agree with it.
    anchor_list = sorted(anchors, key=lambda a: a["scoreTime"])
    if anchor_list:
        beat_sec = 60.0 / max(tempo_bpm or 120.0, 1.0)
        a_s = np.array([a["scoreTime"] for a in anchor_list])
        a_a = np.array([a["audioTime"] for a in anchor_list])
        lag_sec = lags * DT
        for k, b in enumerate(beats):
            j = int(np.argmin(np.abs(a_s - b)))
            if abs(a_s[j] - b) > beat_sec:
                continue
            # Where this beat sounds if the anchor is right and the tempo
            # holds for the fraction of a beat between them.
            want = a_a[j] + (b - a_s[j]) * ratio - centers[k]
            E[k, np.abs(lag_sec - want) > ANCHOR_TOLERANCE_SEC] = -1e3

    path = viterbi(E, STEP_COST, JUMP_COST)
    rows = np.arange(len(path))
    evidence = E[rows, path]

    # Sub-frame: the peak of a parabola through the chosen lag and its two
    # neighbours.
    q = np.clip(path, 1, E.shape[1] - 2)
    y0, y1, y2 = E[rows, q - 1], E[rows, q], E[rows, q + 1]
    curv = y0 - 2 * y1 + y2
    frac = np.where(np.abs(curv) > 1e-9, 0.5 * (y0 - y2) / np.where(curv == 0, 1, curv), 0)
    audio = centers + (lags[path] + np.clip(frac, -0.5, 0.5)) * DT

    # Ambiguity: does a clearly different offset (a beat or more away) score
    # about as well? That is a repetitive passage the audio cannot settle.
    beat_frames = max(int(60.0 / max(tempo_bpm or 120.0, 1.0) * ratio / DT), 1)
    far = np.abs(np.arange(E.shape[1])[None, :] - path[:, None]) >= beat_frames
    alt = np.where(far, E, -np.inf).max(axis=1)
    ambiguous = alt >= evidence * 0.97

    # Keep beats inside the recording, in order. A backward jump means the
    # recording leaves out part of the score; those beats have no audio.
    rec_len = rec_audio.size / SR
    keep = (audio >= 0) & (audio <= rec_len - 0.005)
    last = -np.inf
    for k in range(len(audio)):
        if not keep[k]:
            continue
        if audio[k] <= last + 1e-3:
            keep[k] = False
        else:
            last = audio[k]
    if keep.sum() < 4:
        return None

    disagree = np.abs(audio - guide) > 0.25 * 60.0 / max(tempo_bpm or 120.0, 1.0)
    report = {
        "refineAmbiguousRegions": ambiguous_regions(beats[keep], ambiguous[keep]),
        "refineEvidenceMedian": round(float(np.median(evidence[keep])), 3),
        "refineEvidenceP10": round(float(np.percentile(evidence[keep], 10)), 3),
        "refineAmbiguousShare": round(float(ambiguous[keep].mean()), 3),
        "refineDtwDisagreeShare": round(float(disagree[keep].mean()), 3),
        "refineTempoRatio": round(ratio, 5),
        "refineSearchSec": [round(lo, 2), round(hi, 2)],
        "refineBeats": int(keep.sum()),
    }
    return beats[keep], audio[keep], evidence[keep], report


def ambiguous_regions(beats: np.ndarray, ambiguous: np.ndarray, min_beats: int = 4,
                      bridge: int = 2) -> list[dict]:
    """Score-time spans where the audio fits an offset a beat or more away about
    as well as the chosen one: at least `min_beats` such beats, with gaps of up
    to `bridge` beats closed."""
    out: list[dict] = []
    k, n = 0, len(beats)
    while k < n:
        if not ambiguous[k]:
            k += 1
            continue
        start = end = k
        gap = 0
        j = k + 1
        while j < n and gap <= bridge:
            if ambiguous[j]:
                end, gap = j, 0
            else:
                gap += 1
            j += 1
        if ambiguous[start:end + 1].sum() >= min_beats:
            stop = beats[end + 1] if end + 1 < n else beats[end]
            out.append({"scoreStart": round(float(beats[start]), 2),
                        "scoreEnd": round(float(stop), 2)})
        k = end + 1
    return out
