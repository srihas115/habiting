import React from "react";

/** Crisp vector arrow cursor that scales cleanly at any camera zoom. */
export const Cursor: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  opacity?: number;
}> = ({ x, y, scale = 1, rotate = 0, opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      opacity,
      pointerEvents: "none",
      transformOrigin: "4px 2px",
      transform: `rotate(${rotate}deg) scale(${scale})`,
      filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.18))",
    }}
  >
    <svg width="44" height="52" viewBox="0 0 44 52" fill="none">
      <path
        d="M4 3L4 42L14 33L21 48L27 45L20 30L34 30L4 3Z"
        fill="#fafaf9"
        stroke="#191b22"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  </div>
);
