"""Generate a natural neural voiceover for habiting's 56.0s v4 cut
using Kokoro-82M (kokoro-onnx) running 100% locally.
"""
import json
import os
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro
from scipy.io import wavfile
from scipy.signal import resample_poly

TARGET_SR = 48_000
DURATION = 57.0
N = int(TARGET_SR * DURATION)

VOICE = os.environ.get("VOICE", "af_heart")
SPEED = float(os.environ.get("SPEED", "0.99"))

LINES = [
    ("S01", 0.0, 4.0, "Most habit apps only count all or nothing."),
    ("S02", 4.0, 9.5, "In Habiting, every small step counts. One more page moves your day forward."),
    ("S03", 9.5, 15.5, "Checkboxes, counters, checklists, focus timers, and folders, in one calm space."),
    ("S04", 15.5, 21.5, "Thirteen settings sections keep everything clear, from reminders to thirty-day recovery."),
    ("S05", 21.5, 28.0, "Your data stays yours. Encrypted cookies, salted PIN locks, and row-level security."),
    ("S06", 28.0, 34.5, "Built for cross-device sync, with atomic retry receipts and validated JSON backups."),
    ("S07", 34.5, 40.5, "Reset quits without losing your bests, with monthly rings and yearly squares."),
    ("S08", 40.5, 47.0, "Jump anywhere with Command K, lock private items, and pick from ten palettes."),
    ("S09", 47.0, 52.5, "Available on the web today, with native apps and integrations on the way."),
    ("S10", 52.5, 57.0, "Habiting. Small steps. Lasting habits."),
]


def trim_silence(x: np.ndarray, threshold: float = 0.008) -> np.ndarray:
    idx = np.where(np.abs(x) > threshold)[0]
    if len(idx) == 0:
        return x
    pad = int(0.04 * 24_000)
    i0 = max(0, idx[0] - pad)
    i1 = min(len(x), idx[-1] + pad)
    return x[i0:i1]


def main():
    kokoro = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin")
    buf = np.zeros((N, 2), dtype=np.float64)
    report = []

    for shot_id, start_s, end_s, text in LINES:
        window = end_s - start_s
        samples, sr = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
        mono = trim_silence(np.asarray(samples, dtype=np.float64))
        if sr != TARGET_SR:
            mono = resample_poly(mono, TARGET_SR // np.gcd(TARGET_SR, sr), sr // np.gcd(TARGET_SR, sr))

        fade = int(0.018 * TARGET_SR)
        if len(mono) > fade * 2:
            mono[:fade] *= np.linspace(0, 1, fade)
            mono[-fade:] *= np.linspace(1, 0, fade)

        dur = len(mono) / TARGET_SR
        offset = 0.28 if shot_id != "S01" else 0.32
        if offset + dur > window - 0.20:
            offset = max(0.06, window - dur - 0.14)
        place_s = start_s + offset

        i0 = int(place_s * TARGET_SR)
        i1 = min(N, i0 + len(mono))
        seg = mono[: i1 - i0]
        buf[i0:i1, 0] += seg
        buf[i0:i1, 1] += seg

        overflow = (place_s + dur) - end_s
        flag = " [OVERFLOW]" if overflow > 0.05 else ""
        print(f"{shot_id}: {dur:.2f}s in {window:.1f}s window (starts {place_s:.2f}s){flag}")
        report.append({
            "shot": shot_id,
            "start": round(place_s, 3),
            "duration": round(dur, 3),
            "windowEnd": end_s,
            "text": text,
        })

    peak = np.max(np.abs(buf))
    if peak > 0:
        buf = buf / peak * (10 ** (-2.0 / 20.0))

    out_wav = Path("public/audio/voice.wav")
    wavfile.write(out_wav, TARGET_SR, np.int16(np.clip(buf, -1, 1) * 32767))
    Path("docs/voiceover/voice-times.json").write_text(
        json.dumps({"voice": VOICE, "speed": SPEED, "lines": report}, indent=2) + "\n"
    )
    print(f"wrote {out_wav} ({VOICE}, speed={SPEED})")


if __name__ == "__main__":
    main()
