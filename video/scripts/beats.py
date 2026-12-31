"""Measure BPM and beat timestamps from a music file.

Usage:
    python3 scripts/beats.py public/audio/music.wav

Requires librosa (`pip install librosa`). Writes docs/voiceover/music-beats.json.
"""
import json
import sys
from pathlib import Path

try:
    import librosa
except ImportError:
    print("Install librosa first: pip install librosa", file=sys.stderr)
    sys.exit(1)

audio_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("public/audio/music.wav")
y, sr = librosa.load(audio_path, sr=None)
tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
beat_times = librosa.frames_to_time(beat_frames, sr=sr)

out = {
    "source": audio_path.name,
    "durationSeconds": round(float(librosa.get_duration(y=y, sr=sr)), 3),
    "bpm": round(float(tempo[0] if hasattr(tempo, "__len__") else tempo), 3),
    "beats": [round(float(t), 3) for t in beat_times],
}

dest = Path("docs/voiceover/music-beats.json")
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_text(json.dumps(out, indent=2) + "\n")
print(f"wrote {dest} ({out['bpm']} BPM, {len(out['beats'])} beats)")
