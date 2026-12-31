import React from "react";
import { THEME, type ThemeMode } from "../theme";

/** Completion ring matching DESIGN.md geometry (stroke track + rounded progress arc). */
export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  mode?: ThemeMode;
  color?: string;
  trackColor?: string;
}> = ({ percent, size = 180, strokeWidth = 9, mode = "light", color, trackColor }) => {
  const tokens = THEME[mode];
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={trackColor ?? tokens.surfaceMuted}
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color ?? tokens.habitProgress}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
};
