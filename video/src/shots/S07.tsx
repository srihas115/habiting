import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Stage } from "../film/Camera";
import { AppWindow, PhoneFrame } from "../film/Frames";
import { ease, lerp, ramp, seeded } from "../lib/motion";
import { THEME } from "../theme";

export const stills = { quitAndRings: 90, yearSquares: 270 };

// FULL 52-week × 7-day rolling year grid (per-habit stats dialog view, ENH-21)
const COLS = 52;
const CELLS = (() => {
  const rand = seeded(42);
  return Array.from({ length: COLS * 7 }, (_, i) => ({
    i,
    col: i % COLS,
    level: Math.floor(rand() * 5),
  }));
})();

const LEVEL_COLORS = ["#eef0f3", "#cdd8d0", "#9cb2a0", "#6a8c70", "#386641"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * S07 — Quits + monthly rings + 52-week per-habit year in squares (6.0 s = 360 f):
 * Honestly reflects ENH-21: per-habit rolling 365-day activity view inside stats dialog.
 */
export const S07: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const swap = ramp(f, 165, 30, ease.inOut);

  return (
    <Stage mode="light">
      {f < 198 && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - swap }}>
          <At x={315} y={540} anchor={[0.5, 0.5]}>
            <PhoneFrame src="screens/mobile-quits.png" width={360} />
          </At>
          <At x={1210} y={540} anchor={[0.5, 0.5]}>
            <AppWindow
              src="screens/desktop-progress.png"
              width={1160}
              height={725}
            />
          </At>
        </div>
      )}

      {f >= 165 && (
        <At
          x={960}
          y={540}
          anchor={[0.5, 0.5]}
          opacity={swap}
          scale={lerp(0.95, 1, swap)}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
              background: tokens.surface,
              border: `1px solid ${tokens.border}`,
              borderRadius: 24,
              padding: "48px 56px",
              boxShadow: tokens.shadowCard,
            }}
          >
            <div
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                fontSize: 30,
                fontWeight: 600,
              }}
            >
              <span>Read a little · Activity (52 weeks)</span>
              <span style={{ color: tokens.foregroundMuted, fontWeight: 400 }}>
                Per-habit view
              </span>
            </div>

            <div
              style={{
                width: COLS * 20 + (COLS - 1) * 5,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 22,
                color: tokens.foregroundMuted,
              }}
            >
              {MONTHS.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${COLS}, 20px)`,
                gridTemplateRows: "repeat(7, 20px)",
                gap: 5,
              }}
            >
              {CELLS.map((cell) => {
                const reveal = ramp(f, 175 + cell.col * 1.1, 16, ease.out);
                return (
                  <div
                    key={cell.i}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      background: LEVEL_COLORS[cell.level],
                      opacity: reveal,
                    }}
                  />
                );
              })}
            </div>

            <div
              style={{
                fontSize: 32,
                fontWeight: 500,
                color: tokens.foreground,
                marginTop: 8,
              }}
            >
              Original dated targets preserved for every single day.
            </div>
          </div>
        </At>
      )}
    </Stage>
  );
};
