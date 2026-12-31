import React from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { AppWindow } from "../film/Frames";
import { ease, lerp, ramp } from "../lib/motion";
import { THEME } from "../theme";

export const stills = { lineup: 150 };

/**
 * S09 — Honest platform & integration roadmap (5.5 s = 330 f):
 * Uses desktop-habits.png (no duplicate tagline before S10!) with >= 30px type
 * well above the 990px subtitle safe-zone boundary.
 */
export const S09: React.FC = () => {
  const f = useCurrentFrame();
  const tokens = THEME.light;
  const enter = ramp(f, 0, 28, ease.out);
  const zoom = lerp(0.96, 1.0, ramp(f, 0, 260, ease.soft));

  return (
    <Stage mode="light">
      <Camera x={960} y={540} zoom={zoom} rotate={0.02}>
        <At x={960} y={425} anchor={[0.5, 0.5]} opacity={enter}>
          <AppWindow
            src="screens/desktop-habits.png"
            width={1060}
            height={663}
          />
        </At>
      </Camera>

      <At x={960} y={880} anchor={[0.5, 0.5]} opacity={enter}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div
            style={{
              fontSize: 44,
              fontWeight: 600,
              letterSpacing: "-0.025em",
            }}
          >
            Available on the web today.
          </div>
          <div
            style={{
              display: "flex",
              gap: 24,
              fontSize: 30,
              color: tokens.foregroundMuted,
            }}
          >
            <span>Android · Coming soon</span>
            <span>·</span>
            <span>iOS &amp; macOS · Coming soon</span>
            <span>·</span>
            <span>Integrations · Preview</span>
          </div>
        </div>
      </At>
    </Stage>
  );
};
