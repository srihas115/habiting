import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Stage } from "../film/Camera";
import { ease, lerp, pop, ramp } from "../lib/motion";
import { THEME } from "../theme";

export const stills = { settings: 240 };

// Exact 5 groups & 13 categories from src/features/local-tracker/settings-categories.ts
const GROUPS = [
  { name: "Account", items: ["Google profile", "Timezone"] },
  {
    name: "App",
    items: ["Appearance & 10 themes", "Habits & deletion timing", "Quit layout & checks", "Yearly tab", "Notifications", "Keyboard shortcuts"],
  },
  {
    name: "Privacy & Security",
    items: ["App PIN & Hidden PIN", "Hidden items vault"],
  },
  {
    name: "Data & Updates",
    items: ["30-day deleted recovery", "JSON backup & restore", "GitHub changelog"],
  },
  {
    name: "Danger zone",
    items: ["Sign out & lock tabs", "Delete all habits"],
    danger: true,
  },
];

/**
 * S04 — Settings overview (6.0 s = 360 f):
 * Real 5-group / 13-section Settings architecture from settings-categories.ts.
 */
export const S04: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const headingIn = ramp(f, 0, 24, ease.out);

  return (
    <Stage mode="light">
      <At x={960} y={145} anchor={[0.5, 0.5]} opacity={headingIn}>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 600,
              letterSpacing: "-0.035em",
            }}
          >
            13 settings sections. Zero clutter.
          </div>
          <div
            style={{
              fontSize: 30,
              color: tokens.foregroundMuted,
              marginTop: 10,
            }}
          >
            Reminders, dated edits, 30-day recovery, and portable backups.
          </div>
        </div>
      </At>

      <At x={960} y={595} anchor={[0.5, 0.5]}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 450px)",
            gap: 24,
          }}
        >
          {GROUPS.map((group, idx) => {
            const appear = pop(f, 24 + idx * 24, {
              damping: 18,
              stiffness: 170,
            });
            return (
              <div
                key={group.name}
                style={{
                  gridColumn: idx === 1 ? "span 2" : "span 1",
                  background: tokens.surface,
                  border: `1px solid ${group.danger ? tokens.danger : tokens.border}`,
                  borderRadius: 18,
                  padding: "28px 32px",
                  boxShadow: tokens.shadowCard,
                  opacity: Math.min(1, appear),
                  transform: `translateY(${lerp(20, 0, appear)}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 600,
                    color: group.danger ? tokens.danger : tokens.primary,
                    marginBottom: 14,
                  }}
                >
                  {group.name}
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    fontSize: 30,
                    color: tokens.foreground,
                    lineHeight: 1.32,
                  }}
                >
                  {group.items.map((item) => (
                    <div
                      key={item}
                      style={{
                        borderTop: `1px solid ${tokens.border}`,
                        paddingTop: 8,
                      }}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </At>
    </Stage>
  );
};
