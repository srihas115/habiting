"""Generate an original 96 BPM calm plucky music bed and frame-synced UI SFX
for the 56.0-second habiting v4 product video.
"""
import json
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48_000
DURATION = 57.0
N = int(SR * DURATION)
BPM = 96.0
BEAT_S = 60.0 / BPM
FPS = 60.0

# Exact shot start times matching src/timing.ts (v4)
SHOT_STARTS = {
    "S01": 0.0,
    "S02": 4.0,
    "S03": 9.5,
    "S04": 15.5,
    "S05": 21.5,
    "S06": 28.0,
    "S07": 34.5,
    "S08": 40.5,
    "S09": 47.0,
    "S10": 52.5,
}

rng = np.random.default_rng(2026)


def add_stereo(buf: np.ndarray, start_s: float, mono: np.ndarray, pan: float = 0.0, gain: float = 1.0):
    i0 = int(start_s * SR)
    if i0 >= N or i0 < 0:
        return
    i1 = min(N, i0 + len(mono))
    seg = mono[: i1 - i0] * gain
    left = np.cos((pan + 1.0) * np.pi / 4.0)
    right = np.sin((pan + 1.0) * np.pi / 4.0)
    buf[i0:i1, 0] += seg * left
    buf[i0:i1, 1] += seg * right


def midi_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))


def pluck(freq: float, dur: float = 0.65, brightness: float = 0.35) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    env = (1.0 - np.exp(-t * 140.0)) * np.exp(-t * 5.2)
    wave = (
        np.sin(2 * np.pi * freq * t)
        + brightness * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 9.0)
        + 0.14 * np.sin(2 * np.pi * 3 * freq * t) * np.exp(-t * 16.0)
    )
    return (wave * env).astype(np.float64)


def pad_chord(freqs: list[float], dur: float) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    attack = np.minimum(1.0, t / 0.45)
    release = np.minimum(1.0, (dur - t) / 0.6)
    env = np.sin(np.clip(attack, 0, 1) * np.pi / 2) * np.sin(np.clip(release, 0, 1) * np.pi / 2)
    out = np.zeros_like(t)
    for f in freqs:
        out += np.sin(2 * np.pi * f * t)
        out += 0.25 * np.sin(2 * np.pi * (f * 1.002) * t)
    out /= max(1, len(freqs))
    sos = butter(2, 1100, btype="low", fs=SR, output="sos")
    return sosfilt(sos, out * env)


def soft_kick() -> np.ndarray:
    dur = 0.22
    t = np.arange(int(SR * dur)) / SR
    f = 105.0 * np.exp(-t * 24.0) + 46.0
    phase = 2 * np.pi * np.cumsum(f) / SR
    env = (1.0 - np.exp(-t * 400.0)) * np.exp(-t * 14.0)
    return np.sin(phase) * env


def soft_shaker(dur: float = 0.055) -> np.ndarray:
    noise = rng.standard_normal(int(SR * dur))
    sos = butter(2, [4200, 9500], btype="band", fs=SR, output="sos")
    t = np.arange(int(SR * dur)) / SR
    env = np.exp(-t * 75.0) * (1.0 - np.exp(-t * 600.0))
    return sosfilt(sos, noise) * env


def ui_click(freq: float = 1150.0) -> np.ndarray:
    dur = 0.045
    t = np.arange(int(SR * dur)) / SR
    env = np.exp(-t * 110.0) * (1.0 - np.exp(-t * 1400.0))
    return (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 1.9 * t)) * env


def error_thud() -> np.ndarray:
    dur = 0.14
    t = np.arange(int(SR * dur)) / SR
    env = (1.0 - np.exp(-t * 180.0)) * np.exp(-t * 24.0)
    return (np.sin(2 * np.pi * 165 * t) + 0.4 * np.sin(2 * np.pi * 124 * t)) * env


def chime(freqs: list[float], step: float = 0.075, dur: float = 0.9) -> np.ndarray:
    total = int(SR * (dur + step * len(freqs)))
    out = np.zeros(total)
    for idx, f in enumerate(freqs):
        i0 = int(idx * step * SR)
        tone = pluck(f, dur=dur, brightness=0.45)
        out[i0 : i0 + len(tone)] += tone * 0.7
    return out


def whoosh(dur: float = 0.42, cutoff_low: float = 350, cutoff_high: float = 1600) -> np.ndarray:
    n = int(SR * dur)
    t = np.linspace(0, 1, n)
    noise = rng.standard_normal(n)
    env = np.sin(t * np.pi) ** 1.8
    sos = butter(2, [cutoff_low, cutoff_high], btype="band", fs=SR, output="sos")
    return sosfilt(sos, noise) * env


def key_tick(pitch: float = 1.0) -> np.ndarray:
    dur = 0.032
    t = np.arange(int(SR * dur)) / SR
    noise = rng.standard_normal(len(t))
    sos = butter(2, [1800 * pitch, 4800 * pitch], btype="band", fs=SR, output="sos")
    env = np.exp(-t * 150.0) * (1.0 - np.exp(-t * 1800.0))
    return sosfilt(sos, noise) * env * 1.8 + np.sin(2 * np.pi * 620 * pitch * t) * env * 0.35


def build_music() -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)
    chords = [
        [53, 57, 60, 64],
        [50, 53, 57, 60],
        [46, 50, 53, 57],
        [48, 52, 55, 57],
    ]
    arps = [
        [65, 69, 72, 76, 72, 69, 76, 72],
        [62, 65, 69, 72, 69, 65, 72, 69],
        [62, 65, 69, 70, 69, 65, 74, 70],
        [64, 67, 69, 72, 69, 67, 76, 72],
    ]
    bar_s = BEAT_S * 4.0
    num_bars = int(np.ceil(DURATION / bar_s))
    kick_wave = soft_kick()
    shaker_wave = soft_shaker()

    for b in range(num_bars):
        t0 = b * bar_s
        ci = b % len(chords)
        chord = chords[ci]
        arp = arps[ci]

        in_intro = t0 < 4.0
        in_outro = t0 >= 51.5
        energy = 0.58 if in_intro else (0.5 if in_outro else 1.0)

        add_stereo(buf, t0, pad_chord([midi_hz(n) for n in chord], bar_s + 0.5), pan=0.0, gain=0.14 * energy)

        if not in_outro:
            for s in range(8):
                step_t = t0 + s * (BEAT_S / 2.0)
                if step_t >= 52.0:
                    continue
                note = arp[s]
                vel = 0.22 if s % 2 == 0 else 0.14
                pan = -0.25 if s % 2 == 0 else 0.25
                add_stereo(buf, step_t, pluck(midi_hz(note), dur=0.52, brightness=0.3), pan=pan, gain=vel * energy)

        bass_hz = midi_hz(chord[0] - 12)
        add_stereo(buf, t0, pluck(bass_hz, dur=0.95, brightness=0.12), pan=0.0, gain=0.22 * energy)
        if not in_outro:
            add_stereo(buf, t0 + 2 * BEAT_S, pluck(bass_hz, dur=0.75, brightness=0.1), pan=0.0, gain=0.15 * energy)

        if 4.0 <= t0 < 50.5:
            add_stereo(buf, t0, kick_wave, pan=0.0, gain=0.20)
            add_stereo(buf, t0 + 2 * BEAT_S, kick_wave, pan=0.0, gain=0.16)
            for beat_i in range(4):
                add_stereo(buf, t0 + beat_i * BEAT_S + BEAT_S / 2.0, shaker_wave, pan=0.18 if beat_i % 2 else -0.18, gain=0.055)

    add_stereo(buf, 51.5, pad_chord([midi_hz(n) for n in [53, 60, 64, 69]], 4.2), pan=0.0, gain=0.22)

    fade_in = np.minimum(1.0, np.arange(N) / (0.45 * SR))
    fade_out = np.minimum(1.0, np.arange(N)[::-1] / (1.8 * SR))
    buf *= (fade_in * fade_out)[:, None]

    peak = np.max(np.abs(buf))
    if peak > 0:
        buf = buf / peak * 0.65
    return buf


def build_sfx() -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)

    # S02 tap at frame 68 (+2.50 pts)
    add_stereo(buf, SHOT_STARTS["S02"] + 68 / FPS, ui_click(1200), pan=0.18, gain=0.58)
    add_stereo(buf, SHOT_STARTS["S02"] + 70 / FPS, chime([midi_hz(77), midi_hz(81)], step=0.06, dur=0.75), pan=0.1, gain=0.38)
    add_stereo(buf, SHOT_STARTS["S02"] + 125 / FPS, whoosh(0.40, 320, 1100), pan=0.0, gain=0.15)

    # S03 confetti/pop at hit100 = f=30; logo reveal at f=128
    add_stereo(buf, SHOT_STARTS["S03"] + 30 / FPS, chime([midi_hz(69), midi_hz(76), midi_hz(81)], step=0.055, dur=0.75), pan=0.0, gain=0.34)
    add_stereo(buf, SHOT_STARTS["S03"] + 128 / FPS, whoosh(0.32, 420, 1500), pan=0.0, gain=0.16)

    # S04 settings group reveals (subtle soft pops)
    add_stereo(buf, SHOT_STARTS["S04"] + 0.05, whoosh(0.35, 360, 1300), pan=0.0, gain=0.14)
    for k in range(5):
        add_stereo(buf, SHOT_STARTS["S04"] + (24 + k * 24) / FPS, ui_click(920 + k * 75), pan=(-0.25 + k * 0.12), gain=0.16)

    # S05 security stack reveals
    add_stereo(buf, SHOT_STARTS["S05"] + 0.05, whoosh(0.36, 320, 1250), pan=0.0, gain=0.14)
    for k in range(3):
        add_stereo(buf, SHOT_STARTS["S05"] + (28 + k * 52) / FPS, ui_click(960 + k * 90), pan=0.0, gain=0.22)

    # S06 cross-device sync pulses + JSON backup pop
    add_stereo(buf, SHOT_STARTS["S06"] + 0.05, whoosh(0.34, 340, 1300), pan=0.0, gain=0.15)
    add_stereo(buf, SHOT_STARTS["S06"] + 90 / FPS, ui_click(1120), pan=-0.12, gain=0.24)
    add_stereo(buf, SHOT_STARTS["S06"] + 155 / FPS, ui_click(1260), pan=0.12, gain=0.24)
    add_stereo(buf, SHOT_STARTS["S06"] + 215 / FPS, chime([midi_hz(72), midi_hz(76)], step=0.06, dur=0.55), pan=0.0, gain=0.24)

    # S07 quit -> progress rings -> 52-week squares sweep
    add_stereo(buf, SHOT_STARTS["S07"] + 0.05, whoosh(0.32, 340, 1250), pan=0.0, gain=0.14)
    add_stereo(buf, SHOT_STARTS["S07"] + 165 / FPS, whoosh(0.42, 380, 1650), pan=0.08, gain=0.19)

    # S08 Cmd+K typing ("Read": 24, 32, 39, 47), PIN attempt 1 (132,144,156,168), shake (180,188), valid (214,226,238,250), unlock (262), palette (305)
    add_stereo(buf, SHOT_STARTS["S08"] + 0.04, ui_click(1100), pan=0.0, gain=0.22)
    for k, kf in enumerate([24, 32, 39, 47]):
        add_stereo(buf, SHOT_STARTS["S08"] + kf / FPS, key_tick(0.95 + k * 0.05), pan=-0.05 + k * 0.03, gain=0.38)
    add_stereo(buf, SHOT_STARTS["S08"] + 102 / FPS, whoosh(0.28, 350, 1200), pan=0.0, gain=0.14)
    for kf in [132, 144, 156, 168]:
        add_stereo(buf, SHOT_STARTS["S08"] + kf / FPS, ui_click(860), pan=0.0, gain=0.24)
    add_stereo(buf, SHOT_STARTS["S08"] + 180 / FPS, error_thud(), pan=0.0, gain=0.46)
    add_stereo(buf, SHOT_STARTS["S08"] + 188 / FPS, error_thud(), pan=0.0, gain=0.36)
    for kf, note in zip([214, 226, 238, 250], [65, 69, 72, 77]):
        add_stereo(buf, SHOT_STARTS["S08"] + kf / FPS, pluck(midi_hz(note), dur=0.28, brightness=0.22), pan=0.0, gain=0.26)
    add_stereo(buf, SHOT_STARTS["S08"] + 262 / FPS, chime([midi_hz(72), midi_hz(77), midi_hz(81)], step=0.055, dur=0.65), pan=0.0, gain=0.32)
    add_stereo(buf, SHOT_STARTS["S08"] + 305 / FPS, whoosh(0.32, 400, 1450), pan=0.0, gain=0.14)

    # S09 lineup
    add_stereo(buf, SHOT_STARTS["S09"], whoosh(0.32, 340, 1200), pan=0.0, gain=0.14)

    # S10 outro resolving chord
    add_stereo(buf, SHOT_STARTS["S10"] + 12 / FPS, chime([midi_hz(65), midi_hz(72), midi_hz(77)], step=0.09, dur=1.4), pan=0.0, gain=0.32)

    peak = np.max(np.abs(buf))
    if peak > 0:
        buf = buf / peak * 0.65
    return buf


def main():
    out_dir = Path("public/audio")
    out_dir.mkdir(parents=True, exist_ok=True)
    docs_dir = Path("docs/voiceover")
    docs_dir.mkdir(parents=True, exist_ok=True)

    wavfile.write(out_dir / "music.wav", SR, np.int16(np.clip(build_music(), -1, 1) * 32767))
    wavfile.write(out_dir / "sfx.wav", SR, np.int16(np.clip(build_sfx(), -1, 1) * 32767))
    beats = [round(i * BEAT_S, 3) for i in range(int(DURATION / BEAT_S) + 1)]
    (docs_dir / "music-beats.json").write_text(
        json.dumps({"source": "music.wav (synthesized locally, v4)", "durationSeconds": DURATION, "bpm": BPM, "beats": beats}, indent=2) + "\n"
    )
    print(f"generated v4 music.wav + sfx.wav ({DURATION}s @ {BPM} BPM)")


if __name__ == "__main__":
    main()
