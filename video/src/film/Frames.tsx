import React from "react";
import { Img, staticFile } from "remotion";
import { THEME, type ThemeMode } from "../theme";

/** Minimalist hairline frame for Retina desktop screenshots (no noisy fake traffic lights). */
export const AppWindow: React.FC<{
  src: string;
  width?: number;
  height?: number;
  mode?: ThemeMode;
  shadow?: string;
}> = ({ src, width = 1360, height = 850, mode = "light", shadow }) => {
  const tokens = THEME[mode];
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 20,
        overflow: "hidden",
        background: tokens.surface,
        border: `1px solid ${tokens.border}`,
        boxShadow:
          shadow ??
          (mode === "light"
            ? "0 30px 90px -24px rgba(25, 27, 34, 0.16), 0 4px 16px rgba(25, 27, 34, 0.05)"
            : "0 30px 90px -20px rgba(0, 0, 0, 0.55)"),
      }}
    >
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "top left",
          display: "block",
        }}
      />
    </div>
  );
};

/** Clean rounded phone frame for mobile-quits.png (780x1688 aspect). */
export const PhoneFrame: React.FC<{
  src: string;
  width?: number;
}> = ({ src, width = 372 }) => {
  const height = Math.round(width * (1688 / 780));
  return (
    <div
      style={{
        width,
        height,
        padding: 12,
        borderRadius: 50,
        background: "#191b22",
        boxShadow:
          "0 36px 90px -24px rgba(25, 27, 34, 0.30), 0 0 0 1px rgba(255,255,255,0.08) inset",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 38,
          overflow: "hidden",
          background: "#f7f8fa",
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </div>
    </div>
  );
};
