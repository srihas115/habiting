import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Stage } from "../film/Camera";
import { LogoMark } from "../film/Logo";
import { ProgressRing } from "../film/ProgressRing";
import { ease, lerp, pop, ramp } from "../lib/motion";
import { ConfettiBurst, uiPop, uiWashAmount } from "../lib/ui-animations";
import { THEME } from "../theme";

export const stills = { confetti: 52, features: 220 };

const FEATURES = [
  "Checkboxes",
  "Counters",
  "Checklists",
  "Focus timers",
  "Folders",
];

/**
 * S03 — Real 100% completion celebration → logo + feature row (5.0 s = 300 f).
 * Confetti radiates from the ring (zero text overlap), checkmark appears inside,
 * card clears fully before LogoMark enters.
 */
export const S03: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const hit100 = 30; // Exact chime SFX hit
  const wash = uiWashAmount(f, hit100);
  const celebOut = ramp(f, 106, 20, ease.in);
  const markIn = pop(f, 128, { damping: 16, stiffness: 185 });
  const textIn = ramp(f, 146, 24, ease.out);
  const pct = lerp(90, 100, ramp(f, 8, 22, ease.out));
  const checkIn = pop(f, hit100, { damping: 14, stiffness: 220 });

  const bgR = Math.round(lerp(255, 246, wash));
  const bgG = Math.round(lerp(255, 248, wash));
  const bgB = Math.round(lerp(255, 244, wash));

  return (
    <Stage mode="light">
      {f < 128 && (
        <At
          x={960}
          y={540}
          anchor={[0.5, 0.5]}
          opacity={1 - celebOut}
          scale={lerp(1, 0.86, celebOut)}
        >
          <div
            style={{
              width: 900,
              background: `rgb(${bgR}, ${bgG}, ${bgB})`,
              border: `1px solid ${tokens.border}`,
              borderRadius: 24,
              padding: "56px 68px",
              boxShadow: tokens.shadowCard,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  display: "inline-block",
                  fontSize: 108,
                  fontWeight: 500,
                  letterSpacing: "-0.04em",
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1,
                  ...uiPop(f, hit100),
                }}
              >
                {pct.toFixed(2)}
                <span style={{ color: tokens.foregroundMuted, fontSize: 58 }}>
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
                Every habit complete.
              </div>
            </div>

            <div style={{ position: "relative", width: 184, height: 184 }}>
              <ProgressRing percent={pct} size={184} strokeWidth={13} />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "grid",
                  placeItems: "center",
                  color: tokens.primary,
                  fontSize: 72,
                  fontWeight: 600,
                  opacity: Math.min(1, checkIn),
                  transform: `scale(${lerp(0.4, 1, checkIn)})`,
                }}
              >
                ✓
              </div>
              <div style={{ position: "absolute", left: "50%", top: "50%" }}>
                <ConfettiBurst frame={f} startFrame={hit100} scale={1.75} />
              </div>
            </div>
          </div>
        </At>
      )}

      {f >= 126 && (
        <At
          x={960}
          y={520}
          anchor={[0.5, 0.5]}
          opacity={Math.min(1, markIn)}
          scale={lerp(0.65, 1, markIn)}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 32,
            }}
          >
            <LogoMark size={136} mode="light" />
            <div
              style={{
                textAlign: "center",
                opacity: textIn,
                transform: `translateY(${lerp(18, 0, textIn)}px)`,
              }}
            >
              <div
                style={{
                  fontSize: 84,
                  fontWeight: 600,
                  letterSpacing: "-0.04em",
                  lineHeight: 1.05,
                }}
              >
                habiting
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 18,
                  marginTop: 28,
                  flexWrap: "wrap",
                  justifyContent: "center",
                }}
              >
                {FEATURES.map((label, i) => {
                  const chipIn = ramp(f, 152 + i * 10, 18, ease.out);
                  return (
                    <span
                      key={label}
                      style={{
                        fontSize: 30,
                        fontWeight: 500,
                        padding: "12px 24px",
                        borderRadius: 12,
                        background: tokens.surface,
                        border: `1px solid ${tokens.border}`,
                        color: tokens.foreground,
                        opacity: chipIn,
                        transform: `translateY(${lerp(10, 0, chipIn)}px)`,
                      }}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </At>
      )}
    </Stage>
  );
};
