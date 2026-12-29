import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { brand } from "@/config/brand";
import { COLOR_PALETTES, iconColors } from "@/config/palettes";

const themes = COLOR_PALETTES.flatMap(({ id }) => {
  const [light, dark, ink] = iconColors[id];
  return [
    { key: id + "-light", background: light, arrow: "#fff" },
    { key: id + "-dark", background: dark, arrow: ink },
  ];
});

const androidSizes = [192, 512];
const variants = themes.flatMap((theme) => [
  { ...theme, variant: theme.key + ".png", width: 180, rounded: false },
  { ...theme, variant: theme.key + "-favicon.png", width: 192, rounded: true },
  ...androidSizes.map((width) => ({
    ...theme,
    variant: `${theme.key}-${width}.png`,
    width,
    rounded: false,
  })),
  {
    ...theme,
    variant: theme.key + ".webmanifest",
    width: null,
    rounded: false,
  },
]);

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
  if (colors.width === null) {
    // All palette variants identify the same installed web app.
    return Response.json(
      {
        name: brand.name,
        short_name: brand.name,
        id: "/",
        start_url: "/habits",
        scope: "/",
        display: "standalone",
        theme_color: colors.background,
        background_color: colors.key.endsWith("-dark") ? "#101113" : "#f7f8fa",
        icons: androidSizes.map((width) => ({
          src: `/touch-icon/${colors.key}-${width}.png`,
          sizes: `${width}x${width}`,
          type: "image/png",
          purpose: width === 512 ? "any maskable" : "any",
        })),
      },
      { headers: { "Content-Type": "application/manifest+json" } },
    );
  }
  const size = { width: colors.width, height: colors.width };
  const source = await readFile(
    join(
      process.cwd(),
      "public",
      colors.rounded ? "icon.svg" : "home-screen-icon.svg",
    ),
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
