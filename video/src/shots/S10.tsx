import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Stage } from "../film/Camera";
import { LogoMark } from "../film/Logo";
import { ease, lerp, pop, ramp } from "../lib/motion";
import { THEME } from "../theme";

export const stills = { end: 200 };

/** S10 — Outro (4.5 s = 270 f): crisp >= 30px URL and calm breathing hold. */
export const S10: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const markIn = pop(f, 10, { damping: 16, stiffness: 175 });
  const textIn = ramp(f, 34, 30, ease.out);

  return (
    <Stage mode="light">
      <At x={960} y={500} anchor={[0.5, 0.5]} scale={lerp(0.86, 1, markIn)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
          }}
        >
          <LogoMark size={128} mode="light" />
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
                fontSize: 38,
                color: tokens.foregroundMuted,
                marginTop: 14,
              }}
            >
              Small steps. Lasting habits.
            </div>
            <div
              style={{
                fontSize: 30,
                color: tokens.foregroundMuted,
                marginTop: 28,
              }}
            >
              github.com/srihas115/habiting
            </div>
          </div>
        </div>
      </At>
    </Stage>
  );
};
