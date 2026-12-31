# habiting product video

An isolated [Remotion](https://remotion.dev) product-video workspace inside the `habiting` repository, modeled on the workflow in [Callout Studio's video repo](https://github.com/Callout-Studio/meet-callout-studio-video).

It lives under `video/` with its own `package.json` so it does not change `habiting`'s locked root dependencies, typecheck, lint, or CI checks.

## Workflow (step by step)

1. **Direction & style** — [`docs/DIRECTION.md`](docs/DIRECTION.md) locks the visual rules (sourced from [`../DESIGN.md`](../DESIGN.md) and [`../src/app/globals.css`](../src/app/globals.css)), honesty rules, and the 10-shot transition plan.
2. **Pick music & map beats** — Save your licensed music track to `public/audio/music.wav` (gitignored), then run `python3 scripts/beats.py public/audio/music.wav` to inspect BPM and beat offsets. Update `BPM` and `FRAMES` in `src/timing.ts`.
3. **Finalize voiceover / captions** — Edit [`docs/voiceover/script.txt`](docs/voiceover/script.txt) to match your beat windows. Generate VO (e.g. ElevenLabs) or record your own, or keep the video music + kinetic captions only.
4. **Capture real `habiting` screens** — Start `habiting` locally with a **synthetic demo account** (never personal data) and run `node scripts/capture-habiting.mjs` to save crisp HTML/CSS snapshots and reference PNGs into `captures/` (gitignored).
5. **Install Remotion (when ready)** — From this folder (`video/`):

   ```bash
   cd video
   npm install
   npm run studio
   ```

   Note: Remotion downloads a ~140 MB headless Chromium shell on the first render.

6. **Inspect stills before full renders** — Single frames take seconds; full renders take minutes:

   ```bash
   node scripts/still.mjs out/stills 1 S01 S02 S03
   node scripts/render.mjs out/films S01 S02
   SCALE=2 CRF=16 TABS=3 node scripts/render.mjs out/4k
   ```

   `S02@90` renders frame 90 of shot 2; `S02@b2.5` renders beat 2.5.

7. **Audio & SFX mix** — Start sparse with subtle UI clicks/pops/whooshes. Keep background music/SFX at least **20 dB quieter than voice** (baseline: voice `-2 dB`, music `-24 dB`, SFX `-33 dB`), then test on both headphones and phone speakers.

## Folder layout

| Path | Purpose |
| --- | --- |
| `docs/DIRECTION.md` | Art direction, exact tokens, honesty rules, and all 10 shots |
| `docs/voiceover/script.txt` | Draft 68s script timed per shot |
| `src/timing.ts` | Single source of truth for FPS, resolution, BPM, and shot lengths |
| `src/theme.ts` | Light, dark, and all 10 palettes copied from `src/app/globals.css` |
| `src/lib/motion.ts` | Frame-pure easing helpers (`ramp`, `pop`, `press`, `lerp`, `seeded`) |
| `src/lib/ui-animations.tsx` | Verbatim frame-pure ports of `habiting`'s real CSS animations (`pop`, `fadeIn`, `confettiFly`, `summaryComplete` wash, `dialogIn`, `pinShake`) |
| `src/film/` | Shared `Stage`, `Camera`, `At`, `Cursor`, `Logo`, `Frames`, and `ProgressRing` |
| `src/shots/S01.tsx`–`S10.tsx` | One isolated composition per shot |
| `scripts/` | Still/video renderers, icon/screen sync, audio/voiceover generators (`generate-audio.py`, `generate-voiceover.py`), beat detector, and capture helper |
