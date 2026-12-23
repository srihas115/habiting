import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// iOS ignores SVG icons for "Add to Home Screen" and falls back to a letter
// tile, so the artwork lives in public/home-screen-icon.svg and is rendered
// here to the 180×180 PNG iOS needs, once at build time. Its lettering is
// already converted to outlines, so no font is needed to draw it.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const svg = await readFile(
    join(process.cwd(), "public", "home-screen-icon.svg"),
  );
  return new ImageResponse(
    <img
      src={`data:image/svg+xml;base64,${svg.toString("base64")}`}
      width={size.width}
      height={size.height}
      alt=""
    />,
    size,
  );
}
