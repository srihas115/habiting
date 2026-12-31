import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { ProgressRing } from "../film/ProgressRing";
import { ease, lerp, ramp } from "../lib/motion";
import { THEME } from "../theme";

export const stills = { open: 30, hover: 210 };

/**
 * S01 — Hook (4.0 s = 240 f):
 * Pinned identically at (960, 540) to match S02 frame 0 with zero cut jump.
 * Cursor is mounted inside the card container so its tip lands dead-center on `+`.
 */
export const S01: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const enter = ramp(f, 0, 26, ease.out);
  const ringDraw = ramp(f, 8, 52, ease.out);
  const moveCursor = ramp(f, 120, 75, ease.inOut);
  const zoom = lerp(1.16, 1.06, ramp(f, 0, 180, ease.soft));
  const cursorOpacity = ramp(f, 108, 20);

  // Relative to the 980px card container; `+` button center sits at (882, 316)
  const cx = lerp(740, 882, moveCursor);
  const cy = lerp(420, 316, moveCursor);

  return (
    <Stage mode="light">
      <Camera x={960} y={540} zoom={zoom} rotate={0.02}>
        <At x={960} y={540} anchor={[0.5, 0.5]} opacity={enter}>
          <div
            style={{
              position: "relative",
              width: 980,
              background: tokens.surface,
              border: `1px solid ${tokens.border}`,
              borderRadius: 20,
              padding: "56px 64px",
              boxShadow: tokens.shadowCard,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 44,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 120,
                    fontWeight: 500,
                    lineHeight: 1.0,
                    letterSpacing: "-0.04em",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {(64.17 * ringDraw).toFixed(2)}
                  <span style={{ color: tokens.foregroundMuted, fontSize: 64 }}>
                    %
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 32,
                    color: tokens.foregroundMuted,
                    marginTop: 14,
                  }}
                >
                  Most apps only count all or nothing.
                </div>
              </div>
              <ProgressRing
                percent={64.17 * ringDraw}
                size={196}
                strokeWidth={13}
              />
            </div>

            <div
              style={{
                borderTop: `1px solid ${tokens.border}`,
                paddingTop: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: 34, fontWeight: 500 }}>
                  Read a little
                </div>
                <div
                  style={{
                    fontSize: 30,
                    color: tokens.foregroundMuted,
                    marginTop: 4,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  9 of 10 pages
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 14,
                    border: `1.5px solid ${tokens.border}`,
                    background: tokens.surface,
                    display: "grid",
                    placeItems: "center",
                    fontSize: 34,
                    color: tokens.foregroundMuted,
                  }}
                >
                  −
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 500,
                    minWidth: 36,
                    textAlign: "center",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  9
                </div>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 14,
                    border: `1.5px solid ${moveCursor > 0.85 ? tokens.primary : tokens.borderStrong}`,
                    background:
                      moveCursor > 0.85 ? tokens.habitTint : tokens.surface,
                    display: "grid",
                    placeItems: "center",
                    fontSize: 38,
                    fontWeight: 500,
                    color: tokens.primary,
                  }}
                >
                  +
                </div>
              </div>
            </div>

            <Cursor
              x={cx}
              y={cy}
              scale={1.25}
              rotate={lerp(-10, 0, moveCursor)}
              opacity={cursorOpacity}
            />
          </div>
        </At>
      </Camera>
    </Stage>
  );
};
