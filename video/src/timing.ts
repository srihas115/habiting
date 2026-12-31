/**
 * Single source of truth for film timing (v4: 56.0 s feature-focused cut).
 */
export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** 96 BPM matches generated public/audio/music.wav. */
export const BPM = 96;
export const BEAT = 60 / BPM;

/** Shot lengths in frames at 60 fps (total: 3420 frames = 57.0 s). */
export const FRAMES = {
  S01: 240, // 4.0 s
  S02: 330, // 5.5 s
  S03: 360, // 6.0 s
  S04: 360, // 6.0 s
  S05: 390, // 6.5 s
  S06: 390, // 6.5 s
  S07: 360, // 6.0 s
  S08: 390, // 6.5 s
  S09: 330, // 5.5 s
  S10: 270, // 4.5 s
} as const;

export type ShotId = keyof typeof FRAMES;
export const SHOT_IDS = Object.keys(FRAMES) as ShotId[];

export interface ShotTime {
  id: ShotId;
  from: number;
  durationInFrames: number;
}

export const SHOTS: Record<ShotId, ShotTime> = (() => {
  let from = 0;
  const out = {} as Record<ShotId, ShotTime>;
  for (const id of SHOT_IDS) {
    out[id] = { id, from, durationInFrames: FRAMES[id] };
    from += FRAMES[id];
  }
  return out;
})();

export const TOTAL_FRAMES = SHOT_IDS.reduce(
  (sum, id) => sum + SHOTS[id].durationInFrames,
  0,
);

export const beat = (n: number) => Math.round(n * BEAT * FPS);
export const sec = (s: number) => Math.round(s * FPS);
