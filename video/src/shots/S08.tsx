import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Stage } from "../film/Camera";
import { ease, lerp, ramp } from "../lib/motion";
import { uiDialogIn, uiPinShake } from "../lib/ui-animations";
import { PALETTES, THEME, type PaletteKey } from "../theme";
import { FPS } from "../timing";

export const stills = { search: 60, pinShake: 186, pinUnlocked: 274, palettes: 350 };

const KEY_FRAMES = [24, 32, 39, 47]; // Exact match to generate-audio.py
const QUERY = "Read";
const PALETTE_KEYS = Object.keys(PALETTES) as PaletteKey[];

const ITEMS = [
  { label: "Habits · Read a little" },
  { label: "Yearly · Read books (17 / 20)" },
  { label: "Settings · Security & PIN" },
  { label: "Settings · Themes" },
];

/**
 * S08 — Command K + real pinShake → Unlocked ✓ + all 10 palettes (6.5 s = 390 f).
 * Every SFX beat in generate-audio.py matches the exact frame numbers below.
 */
export const S08: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const dialogIn = uiDialogIn(f, 0);
  const toPin = ramp(f, 102, 18, ease.inOut);
  const toPalettes = ramp(f, 305, 22, ease.inOut);

  const typedCount = KEY_FRAMES.filter((kf) => f >= kf).length;
  const typed = QUERY.slice(0, typedCount);
  const visible = typed
    ? ITEMS.filter((item) => item.label.toLowerCase().includes(typed.toLowerCase()))
    : ITEMS;

  // Attempt 1 (132,144,156,168) -> Wrong shake (180-198) -> Attempt 2 (214,226,238,250) -> Unlocked (262+)
  const shake = uiPinShake(f, 180);
  const wrongPhase = f >= 180 && f < 208;
  const unlocked = f >= 262;
  const filledDots = wrongPhase
    ? 4
    : f < 180
      ? [132, 144, 156, 168].filter((kf) => f >= kf).length
      : [214, 226, 238, 250].filter((kf) => f >= kf).length;

  const activeIdx = Math.min(9, Math.floor(Math.max(0, f - 315) / 8));
  const activeKey = PALETTE_KEYS[activeIdx];

  return (
    <Stage
      mode={f >= 305 ? "dark" : "light"}
      dots={f >= 305 ? 0.35 : 0.6}
    >
      {/* Beat 1: Command K typing */}
      {f < 122 && (
        <At
          x={960}
          y={540}
          anchor={[0.5, 0.5]}
          opacity={(dialogIn.opacity as number) * (1 - toPin)}
        >
          <div
            style={{
              width: 880,
              background: tokens.surface,
              border: `1px solid ${tokens.borderStrong}`,
              borderRadius: 18,
              padding: 36,
              boxShadow: tokens.shadowCard,
              transform: dialogIn.transform,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 36,
                fontWeight: 500,
                paddingBottom: 24,
                borderBottom: `1px solid ${tokens.border}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center" }}>
                <span
                  style={{
                    color: typed ? tokens.foreground : tokens.foregroundMuted,
                  }}
                >
                  {typed || "Jump anywhere…"}
                </span>
                <span
                  style={{
                    width: 3,
                    height: 38,
                    marginLeft: 2,
                    borderRadius: 2,
                    background:
                      typedCount < 4 || Math.floor(f / (FPS / 2)) % 2 === 0
                        ? tokens.primary
                        : "transparent",
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: 28,
                  color: tokens.foregroundMuted,
                  border: `1px solid ${tokens.border}`,
                  borderRadius: 8,
                  padding: "6px 14px",
                }}
              >
                ⌘K
              </span>
            </div>
            {visible.map((row, i) => (
              <div
                key={row.label}
                style={{
                  fontSize: 30,
                  padding: "18px 18px",
                  marginTop: 8,
                  borderRadius: 10,
                  background: i === 0 ? tokens.habitTint : "transparent",
                  color: i === 0 ? tokens.primary : tokens.foreground,
                  fontWeight: i === 0 ? 500 : 400,
                }}
              >
                {row.label}
              </div>
            ))}
          </div>
        </At>
      )}

      {/* Beat 2: 4-dot PIN lock with real pinShake -> Unlocked ✓ */}
      {f >= 102 && f < 328 && (
        <At
          x={960}
          y={540}
          anchor={[0.5, 0.5]}
          opacity={toPin * (1 - toPalettes)}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 36,
              background: tokens.surface,
              border: `1.5px solid ${wrongPhase ? tokens.danger : unlocked ? tokens.primary : tokens.border}`,
              borderRadius: 24,
              padding: "60px 84px",
              boxShadow: tokens.shadowCard,
              transform: `translateX(${shake.x}px)`,
            }}
          >
            <div style={{ fontSize: 48, fontWeight: 600 }}>
              {unlocked ? "Unlocked ✓" : "4-digit PIN lock"}
            </div>
            <div style={{ display: "flex", gap: 40 }}>
              {[0, 1, 2, 3].map((dot) => {
                const filled = dot < filledDots;
                const dotColor = wrongPhase ? tokens.danger : tokens.primary;
                return (
                  <div
                    key={dot}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 999,
                      background: filled ? dotColor : tokens.surfaceMuted,
                      border: `2.5px solid ${filled ? dotColor : tokens.borderStrong}`,
                    }}
                  />
                );
              })}
            </div>
            <div
              style={{
                fontSize: 30,
                color: wrongPhase
                  ? tokens.danger
                  : unlocked
                    ? tokens.primary
                    : tokens.foregroundMuted,
              }}
            >
              {wrongPhase
                ? "Wrong PIN — try again."
                : "Interface lock only · App & Hidden PINs stay separate."}
            </div>
          </div>
        </At>
      )}

      {/* Beat 3: All 10 live dark-mode palettes */}
      {f >= 305 && (
        <At
          x={960}
          y={540}
          anchor={[0.5, 0.5]}
          opacity={toPalettes}
          scale={lerp(0.95, 1, toPalettes)}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 36,
            }}
          >
            <div
              style={{
                fontSize: 58,
                fontWeight: 600,
                color: THEME.dark.foreground,
                letterSpacing: "-0.03em",
              }}
            >
              10 palettes · Light, dark &amp; system
            </div>
            <div style={{ display: "flex", gap: 22 }}>
              {PALETTE_KEYS.map((key, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <div
                    key={key}
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 999,
                      background: PALETTES[key].dark.primary,
                      border: `4px solid ${isActive ? "#ffffff" : "transparent"}`,
                      transform: `scale(${isActive ? 1.18 : 1})`,
                    }}
                  />
                );
              })}
            </div>
            <div style={{ fontSize: 32, color: THEME.dark.foregroundMuted }}>
              {PALETTES[activeKey].name}
            </div>
          </div>
        </At>
      )}
    </Stage>
  );
};
