import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { COLOR_PALETTES, iconColors } from "@/config/palettes";

const variants = COLOR_PALETTES.flatMap(({ id }) => {
  const [light, dark, ink] = iconColors[id];
  return [
    { variant: id + "-light.png", background: light, arrow: "#fff" },
    { variant: id + "-dark.png", background: dark, arrow: ink },
  ];
});

export const dynamicParams = false;
export const dynamic = "force-static";
export function generateStaticParams() {
  return variants.map(({ variant }) => ({ variant }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ variant: string }> },
) {
  const { variant } = await params;
  const colors = variants.find((item) => item.variant === variant);
  if (!colors) return new Response(null, { status: 404 });
  const size = { width: 180, height: 180 };
  const source = await readFile(
    join(process.cwd(), "public", "home-screen-icon.svg"),
    "utf8",
  );
  const svg = Buffer.from(
    source.replace("#386641", colors.background).replace("#fff", colors.arrow),
  );
  return new ImageResponse(
    // ImageResponse rasterizes this inline SVG at build time.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`data:image/svg+xml;base64,${svg.toString("base64")}`}
      width={size.width}
      height={size.height}
      alt=""
    />,
    size,
  );
}
