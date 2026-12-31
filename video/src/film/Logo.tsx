import React from "react";
import { THEME, type ThemeMode } from "../theme";

/** Exact habiting BrandMark SVG path from src/components/brand-name.tsx. */
export const LogoMark: React.FC<{
  size?: number;
  mode?: ThemeMode;
  background?: string;
  color?: string;
}> = ({ size = 96, mode = "light", background, color }) => {
  const tokens = THEME[mode];
  const radius = Math.round(size * (9 / 32));
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: background ?? tokens.primary,
        color: color ?? tokens.onPrimary,
        display: "grid",
        placeItems: "center",
      }}
    >
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <path
          d="m16 41 12-12 9 8 11-15m-12 0h12v12"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
