import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Stage } from "../film/Camera";
import { ease, lerp, pop, ramp } from "../lib/motion";
import { THEME } from "../theme";

export const stills = { sync: 180, backup: 310 };

const NodeBox: React.FC<{ title: string; subtitle: string; highlight?: boolean }> = ({
  title,
  subtitle,
  highlight = false,
}) => {
  const tokens = THEME.light;
  return (
    <div
      style={{
        width: 340,
        padding: "36px 28px",
        borderRadius: 20,
        background: highlight ? tokens.habitTint : tokens.surface,
        border: `1.5px solid ${highlight ? tokens.primary : tokens.borderStrong}`,
        textAlign: "center",
        boxShadow: tokens.shadowCard,
      }}
    >
      <div
        style={{
          fontSize: 38,
          fontWeight: 600,
          color: highlight ? tokens.primary : tokens.foreground,
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 28,
          color: tokens.foregroundMuted,
          marginTop: 8,
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};

/**
 * S06 — Cross-device sync & validated JSON backups (6.5 s = 390 f):
 * Shows atomic retry receipts + 15s refresh architecture (honestly labeled
 * "cloud schema ready · account-local active on dev") + portable JSON backup.
 */
export const S06: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const headIn = ramp(f, 0, 24, ease.out);
  const pulse1 = ramp(f, 75, 50, ease.inOut);
  const pulse2 = ramp(f, 138, 50, ease.inOut);
  const backupIn = pop(f, 210, { damping: 18, stiffness: 170 });

  return (
    <Stage mode="light">
      <At x={960} y={160} anchor={[0.5, 0.5]} opacity={headIn}>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 600,
              letterSpacing: "-0.035em",
            }}
          >
            Built for cross-device sync.
          </div>
          <div
            style={{
              fontSize: 30,
              color: tokens.foregroundMuted,
              marginTop: 10,
            }}
          >
            Row-locked commands, retry receipts &amp; 15s refresh (cloud activation pending).
          </div>
        </div>
      </At>

      {/* 3-node sync diagram */}
      <At x={960} y={470} anchor={[0.5, 0.5]}>
        <div
          style={{
            position: "relative",
            width: 1380,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Connecting lines */}
          <div
            style={{
              position: "absolute",
              left: 340,
              right: 340,
              top: "50%",
              height: 3,
              background: tokens.border,
              zIndex: 0,
            }}
          />
          {pulse1 > 0 && pulse1 < 1 && (
            <div
              style={{
                position: "absolute",
                left: lerp(340, 520, pulse1),
                top: "50%",
                width: 22,
                height: 22,
                borderRadius: 999,
                background: tokens.primary,
                transform: "translate(-50%, -50%)",
                zIndex: 1,
              }}
            />
          )}
          {pulse2 > 0 && pulse2 < 1 && (
            <div
              style={{
                position: "absolute",
                left: lerp(860, 1040, pulse2),
                top: "50%",
                width: 22,
                height: 22,
                borderRadius: 999,
                background: tokens.primary,
                transform: "translate(-50%, -50%)",
                zIndex: 1,
              }}
            />
          )}
          <div style={{ zIndex: 2 }}>
            <NodeBox title="Web" subtitle="Live today" />
          </div>
          <div style={{ zIndex: 2 }}>
            <NodeBox
              title="habiting_sync"
              subtitle="Atomic receipts + RLS"
              highlight
            />
          </div>
          <div style={{ zIndex: 2 }}>
            <NodeBox title="Phone" subtitle="Native apps coming" />
          </div>
        </div>
      </At>

      {/* Validated JSON backup card */}
      <At
        x={960}
        y={790}
        anchor={[0.5, 0.5]}
        opacity={Math.min(1, backupIn)}
        scale={lerp(0.94, 1, backupIn)}
      >
        <div
          style={{
            width: 1120,
            background: tokens.surface,
            border: `1px solid ${tokens.border}`,
            borderRadius: 20,
            padding: "32px 48px",
            boxShadow: tokens.shadowCard,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: 34, fontWeight: 600 }}>
              Portable JSON backup &amp; restore
            </div>
            <div
              style={{
                fontSize: 30,
                color: tokens.foregroundMuted,
                marginTop: 6,
              }}
            >
              Schema-validated up to 2 MB. Confirmed before replace.
            </div>
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 600,
              color: tokens.primary,
              background: tokens.habitTint,
              padding: "14px 28px",
              borderRadius: 12,
              whiteSpace: "nowrap",
            }}
          >
            Export .json
          </div>
        </div>
      </At>
    </Stage>
  );
};
