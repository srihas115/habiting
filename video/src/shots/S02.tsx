import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { ProgressRing } from "../film/ProgressRing";
import { ease, lerp, press, ramp } from "../lib/motion";
import { uiPop } from "../lib/ui-animations";
import { THEME } from "../theme";

export const stills = { before: 15, tap: 70, settled: 260 };

const HABITS = [
  { name: "Drink water", detail: "2 of 3 bottles", type: "counter", val: 2, fill: 2 / 3 },
  { name: "Read a little", detail: "9 of 10 pages", type: "counter", val: 9, fill: 9 / 10 },
  { name: "Move your body", detail: "Done for today", type: "bool", val: 1, fill: 1 },
  { name: "Evening wind-down", detail: "Not logged yet", type: "bool", val: 0, fill: 0 },
] as const;

/**
 * S02 — Signature move (6.0 s = 360 f):
 * Zero-jump continuation from S01 (same card center, same zoom, same cursor tip).
 * One tap bumps Read a little 9/10 → 10/10 and moves 64.17% → 66.67% (+2.50 pts)
 * with habiting's real @keyframes pop — no contradictory screenshot swap!
 */
export const S02: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const tapFrame = 68;
  const tScore = ramp(f, tapFrame + 2, 42, ease.out);
  const score = lerp(64.166666, 66.666666, tScore);
  const pullBack = ramp(f, 125, 78, ease.camera);
  const zoom = lerp(1.06, 0.90, pullBack);
  const plusScale = press(f, tapFrame, 0.12);
  const done = f >= tapFrame + 2;
  const deltaOpacity = ramp(f, tapFrame + 4, 18) * (1 - ramp(f, 240, 40));

  return (
    <Stage mode="light">
      <Camera x={960} y={540} zoom={zoom} rotate={0.02}>
        <At x={960} y={540} anchor={[0.5, 0.5]}>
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
                <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: 120,
                      fontWeight: 500,
                      lineHeight: 1,
                      letterSpacing: "-0.04em",
                      fontVariantNumeric: "tabular-nums",
                      ...uiPop(f, tapFrame + 2),
                    }}
                  >
                    {score.toFixed(2)}
                    <span style={{ color: tokens.foregroundMuted, fontSize: 64 }}>
                      %
                    </span>
                  </span>
                  <span
                    style={{
                      fontSize: 32,
                      fontWeight: 600,
                      color: tokens.primary,
                      opacity: deltaOpacity,
                      transform: `translateY(${lerp(10, 0, tScore)}px)`,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    +2.50 pts
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 30,
                    color: tokens.foregroundMuted,
                    marginTop: 14,
                  }}
                >
                  Every small step moves your day forward.
                </div>
              </div>
              <ProgressRing percent={score} size={196} strokeWidth={13} />
            </div>

            {HABITS.map((habit, i) => {
              const isRead = i === 1;
              const reveal = isRead ? 1 : pullBack;
              const fill = isRead ? lerp(0.9, 1, tScore) : habit.fill;
              const detail = isRead && done ? "10 of 10 pages" : habit.detail;
              const displayVal = isRead && done ? 10 : habit.val;

              return (
                <div
                  key={habit.name}
                  style={{
                    borderTop: `1px solid ${tokens.border}`,
                    padding: isRead ? "28px 0" : `${24 * reveal}px 0`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    opacity: reveal,
                    maxHeight: isRead ? 160 : 140 * reveal,
                    overflow: "hidden",
                  }}
                >
                  <div style={{ flex: 1, paddingRight: 32 }}>
                    <div style={{ fontSize: 32, fontWeight: 500 }}>
                      {habit.name}
                    </div>
                    <div
                      style={{
                        fontSize: 30,
                        color: tokens.foregroundMuted,
                        marginTop: 4,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {detail}
                    </div>
                    <div
                      style={{
                        marginTop: 12,
                        height: 6,
                        width: 420,
                        borderRadius: 999,
                        background: tokens.surfaceMuted,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${fill * 100}%`,
                          background: tokens.habitProgress,
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>

                  {habit.type === "counter" ? (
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
                        {displayVal}
                      </div>
                      <div
                        style={{
                          width: 68,
                          height: 68,
                          borderRadius: 14,
                          transform: isRead ? `scale(${plusScale})` : undefined,
                          border: `1.5px solid ${isRead ? tokens.primary : tokens.borderStrong}`,
                          background:
                            isRead && done
                              ? tokens.primary
                              : isRead
                                ? tokens.habitTint
                                : tokens.surface,
                          color:
                            isRead && done ? tokens.onPrimary : tokens.primary,
                          display: "grid",
                          placeItems: "center",
                          fontSize: 38,
                          fontWeight: 500,
                        }}
                      >
                        {isRead && done ? "✓" : "+"}
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: 14,
                        border: `1.5px solid ${fill === 1 ? tokens.primary : tokens.borderStrong}`,
                        background:
                          fill === 1 ? tokens.habitTint : tokens.surface,
                        color: tokens.primary,
                        display: "grid",
                        placeItems: "center",
                        fontSize: 30,
                        fontWeight: 600,
                      }}
                    >
                      {fill === 1 ? "✓" : ""}
                    </div>
                  )}
                </div>
              );
            })}

            <Cursor
              x={882 + lerp(0, 70, pullBack)}
              y={316 + lerp(0, 70, pullBack)}
              scale={1.25}
              opacity={1 - ramp(f, 118, 26)}
            />
          </div>
        </At>
      </Camera>
    </Stage>
  );
};
