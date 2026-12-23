import { ImageResponse } from "next/og";

// iOS ignores SVG favicons for "Add to Home Screen" and falls back to a letter
// tile. This renders the same mark as icon.svg as a 180×180 PNG at build time.
// The square is full-bleed: iOS applies its own rounded-corner mask.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#16734b",
      }}
    >
      <svg width="180" height="180" viewBox="0 0 64 64">
        <path
          d="m16 41 12-12 9 8 11-15m-12 0h12v12"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>,
    size,
  );
}
