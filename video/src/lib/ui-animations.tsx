import React, { type CSSProperties } from "react";
import { interpolate } from "remotion";
import { ease } from "./motion";
import { THEME, type ThemeMode } from "../theme";
import { FPS } from "../timing";

const ms = (value: number) => (value / 1000) * FPS;

/**
 * Verbatim frame-pure ports of habiting's real CSS animations from:
 * - src/app/globals.css (@keyframes fadeIn, @keyframes pop)
 * - src/features/local-tracker/tracker.module.css (@keyframes confettiFly, @keyframes pinShake, summaryComplete wash)
 * - src/features/local-tracker/confirm-dialog.module.css (@keyframes dialogIn)
 * - src/features/local-tracker/tracker.tsx (CONFETTI_PIECES)
 */

/** @keyframes fadeIn (250ms ease) */
export const uiFadeIn = (frame: number, startFrame = 0): number =>
  interpolate(frame, [startFrame, startFrame + ms(250)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease.soft,
  });

/** @keyframes pop (300ms ease: 0% 1 -> 40% scale 1.15, y -6, opacity 0.6 -> 100% 1) */
export const uiPop = (frame: number, startFrame: number): CSSProperties => {
  const local = frame - startFrame;
  const dur = ms(300);
  if (local < 0 || local > dur) {
    return { transform: "scale(1) translateY(0)", opacity: 1 };
  }
  const mid = dur * 0.4;
  const scale = interpolate(local, [0, mid, dur], [1, 1.15, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const y = interpolate(local, [0, mid, dur], [0, -6, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = interpolate(local, [0, mid, dur], [1, 0.6, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return {
    transform: `scale(${scale}) translateY(${y}px)`,
    opacity,
  };
};

/** @keyframes dialogIn (160ms var(--ease-out): opacity 0, translateY(8px) scale(0.98) -> resting) */
export const uiDialogIn = (frame: number, startFrame = 0): CSSProperties => {
  const t = interpolate(frame, [startFrame, startFrame + ms(160)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease.out,
  });
  return {
    opacity: t,
    transform: `translateY(${(1 - t) * 8}px) scale(${0.98 + t * 0.02})`,
  };
};

/** @keyframes pinShake (280ms var(--ease-out): 0, -6, +6, -6, +6, 0) */
export const uiPinShake = (
  frame: number,
  startFrame: number,
): { x: number; active: boolean } => {
  const local = frame - startFrame;
  const dur = ms(280);
  if (local < 0 || local > dur) return { x: 0, active: false };
  const p = local / dur;
  const x = interpolate(
    p,
    [0, 0.2, 0.4, 0.6, 0.8, 1],
    [0, -6, 6, -6, 6, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
  return { x, active: true };
};

/** summaryComplete wash (400ms ease: #ffffff -> color-mix(#eef2eb 55%, #ffffff) = #f5f7f3) */
export const uiWashAmount = (frame: number, startFrame: number): number =>
  interpolate(frame, [startFrame, startFrame + ms(400)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease.soft,
  });

/** Verbatim CONFETTI_PIECES from src/features/local-tracker/tracker.tsx:2189 */
const CONFETTI_PIECES = [
  { dx: -76, dy: -46, rot: -210, delay: 0, color: "primary", round: false },
  { dx: -52, dy: -66, rot: 140, delay: 20, color: "warning", round: true },
  { dx: -24, dy: -74, rot: -160, delay: 10, color: "quitProgress", round: false },
  { dx: 8, dy: -78, rot: 190, delay: 30, color: "primary", round: true },
  { dx: 36, dy: -70, rot: -120, delay: 15, color: "warning", round: false },
  { dx: 64, dy: -56, rot: 220, delay: 25, color: "quitProgress", round: false },
  { dx: 84, dy: -28, rot: 150, delay: 5, color: "primary", round: true },
  { dx: 82, dy: 12, rot: -180, delay: 40, color: "warning", round: false },
  { dx: 56, dy: 34, rot: 130, delay: 35, color: "quitProgress", round: true },
  { dx: 22, dy: 42, rot: -140, delay: 20, color: "primary", round: false },
  { dx: -18, dy: 40, rot: 170, delay: 30, color: "warning", round: true },
  { dx: -54, dy: 30, rot: -200, delay: 15, color: "quitProgress", round: false },
  { dx: -82, dy: 6, rot: 160, delay: 35, color: "primary", round: false },
  { dx: -86, dy: -24, rot: -130, delay: 10, color: "warning", round: true },
] as const;

/** Exact @keyframes confettiFly (850ms var(--ease-out)) rendered deterministically in Remotion. */
export const ConfettiBurst: React.FC<{
  frame: number;
  startFrame: number;
  scale?: number;
  mode?: ThemeMode;
}> = ({ frame, startFrame, scale = 1.65, mode = "light" }) => {
  const tokens = THEME[mode];
  const dur = ms(850);

  return (
    <div
      style={{
        position: "relative",
        width: 0,
        height: 0,
        pointerEvents: "none",
      }}
    >
      {CONFETTI_PIECES.map((piece, idx) => {
        const local = frame - startFrame - ms(piece.delay);
        if (local < 0 || local > dur) return null;
        const t = ease.out(local / dur);
        const p20 = 0.2;
        const x =
          local / dur < p20
            ? interpolate(t, [0, ease.out(p20)], [0, piece.dx * 0.65 * scale])
            : interpolate(
                t,
                [ease.out(p20), 1],
                [piece.dx * 0.65 * scale, piece.dx * scale],
              );
        const y =
          local / dur < p20
            ? interpolate(t, [0, ease.out(p20)], [0, piece.dy * 0.65 * scale])
            : interpolate(
                t,
                [ease.out(p20), 1],
                [piece.dy * 0.65 * scale, (piece.dy + 28) * scale],
              );
        const rot =
          local / dur < p20
            ? interpolate(t, [0, ease.out(p20)], [0, piece.rot * 0.4])
            : interpolate(t, [ease.out(p20), 1], [piece.rot * 0.4, piece.rot]);
        const pieceScale =
          local / dur < p20
            ? interpolate(t, [0, ease.out(p20)], [0.6, 1.05])
            : interpolate(t, [ease.out(p20), 1], [1.05, 0.75]);
        const opacity =
          local / dur < p20
            ? 1
            : interpolate(local / dur, [p20, 1], [1, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });

        const bg =
          piece.color === "primary"
            ? tokens.primary
            : piece.color === "warning"
              ? tokens.warning
              : tokens.quitProgress;

        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: -5 * scale,
              top: -5 * scale,
              width: 7 * scale,
              height: (piece.round ? 7 : 12) * scale,
              borderRadius: piece.round ? 999 : 2.5 * scale,
              background: bg,
              opacity,
              transform: `translate3d(${x}px, ${y}px, 0) scale(${pieceScale}) rotate(${rot}deg)`,
            }}
          />
        );
      })}
    </div>
  );
};
