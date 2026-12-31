import { Easing, interpolate, spring } from "remotion";
import { FPS } from "../timing";

/** Shared easings. `out` matches habiting's CSS --ease-out curve. */
export const ease = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  soft: Easing.bezier(0.33, 1, 0.68, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.5, 0, 0.75, 0),
  camera: Easing.bezier(0.45, 0, 0.15, 1),
  linear: Easing.linear,
};

/** 0 to 1 over `length` frames starting at `from`, clamped at both ends. */
export const ramp = (
  frame: number,
  from: number,
  length: number,
  easing = ease.out,
) =>
  interpolate(frame, [from, from + length], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp = (x: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, x));

/** Gentle spring from 0 to 1 for elements that land. */
export const pop = (
  frame: number,
  from: number,
  config: { damping?: number; stiffness?: number; mass?: number } = {},
) =>
  frame < from
    ? 0
    : spring({
        frame: frame - from,
        fps: FPS,
        config: { damping: 16, stiffness: 190, mass: 0.75, ...config },
      });

/** Scale multiplier for a button tap: dips briefly, then springs back. */
export const press = (frame: number, at: number, depth = 0.06) => {
  const down = ramp(frame, at - 4, 4, ease.soft);
  const up = pop(frame, at + 3, { damping: 12, stiffness: 260 });
  return 1 - depth * down * (1 - up);
};

/** Deterministic pseudo-random generator (never use Math.random in Remotion). */
export const seeded = (seed: number) => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
