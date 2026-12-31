import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Stage } from "../film/Camera";
import { ease, lerp, pop, ramp } from "../lib/motion";
import { THEME } from "../theme";

export const stills = { security: 260 };

const LAYERS = [
  {
    title: "Google-only Auth.js sessions",
    detail: "Encrypted 30-day HttpOnly cookies. No passwords stored.",
    status: "Active",
    accent: true,
  },
  {
    title: "PostgreSQL Row-Level Security",
    detail: "Forced RLS & verified TLS isolate every account.",
    status: "Schema & tests built",
    accent: true,
  },
  {
    title: "Salted SHA-256 PIN locks",
    detail: "Independent 4-digit App & Hidden PINs with constant-time checks.",
    status: "Active (interface lock)",
    accent: true,
  },
  {
    title: "AES-256-GCM encryption at rest",
    detail: "Server-side HABITING_DATA_KEY envelope encryption.",
    status: "Parked on branch (not active)",
    accent: false,
  },
];

/**
 * S05 — Security & encryption architecture (6.5 s = 390 f):
 * 100% honest status labels matching docs/engineering/security.md & ROADMAP.md (ENH-25).
 */
export const S05: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.dark;
  const headingIn = ramp(f, 0, 24, ease.out);

  return (
    <Stage mode="dark" dots={0.45}>
      <At x={960} y={145} anchor={[0.5, 0.5]} opacity={headingIn}>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 600,
              letterSpacing: "-0.035em",
              color: tokens.foreground,
            }}
          >
            Built private from the ground up.
          </div>
          <div
            style={{
              fontSize: 30,
              color: tokens.foregroundMuted,
              marginTop: 10,
            }}
          >
            No ads, no session replay, no third-party tracking.
          </div>
        </div>
      </At>

      <At x={960} y={595} anchor={[0.5, 0.5]}>
        <div
          style={{
            width: 1320,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {LAYERS.map((layer, i) => {
            const appear = pop(f, 28 + i * 50, {
              damping: 18,
              stiffness: 170,
            });
            return (
              <div
                key={layer.title}
                style={{
                  background: tokens.surface,
                  border: `1px solid ${layer.accent ? tokens.border : tokens.borderStrong}`,
                  borderRadius: 18,
                  padding: "30px 40px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  opacity: Math.min(1, appear),
                  transform: `translateY(${lerp(18, 0, appear)}px)`,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 36,
                      fontWeight: 600,
                      color: tokens.foreground,
                    }}
                  >
                    {layer.title}
                  </div>
                  <div
                    style={{
                      fontSize: 30,
                      color: tokens.foregroundMuted,
                      marginTop: 6,
                    }}
                  >
                    {layer.detail}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 500,
                    padding: "10px 22px",
                    borderRadius: 10,
                    whiteSpace: "nowrap",
                    background: layer.accent
                      ? tokens.habitTint
                      : tokens.surfaceMuted,
                    color: layer.accent
                      ? tokens.primary
                      : tokens.foregroundMuted,
                  }}
                >
                  {layer.status}
                </div>
              </div>
            );
          })}
        </div>
      </At>
    </Stage>
  );
};
