/**
 * Exact semantic design tokens mirrored from ../../src/app/globals.css.
 * Keep in sync with the live app so cuts between motion graphics and captured
 * real UI never shift colors.
 */
export type ThemeMode = "light" | "dark";

export interface ThemeTokens {
  background: string;
  surface: string;
  surfaceMuted: string;
  foreground: string;
  foregroundMuted: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  habitProgress: string;
  habitTint: string;
  quitProgress: string;
  onQuit: string;
  warning: string;
  warningTint: string;
  danger: string;
  onDanger: string;
  dangerTint: string;
  birthday: string;
  shadowCard: string;
}

export const THEME: Record<ThemeMode, ThemeTokens> = {
  light: {
    background: "#f7f8fa",
    surface: "#ffffff",
    surfaceMuted: "#eef0f3",
    foreground: "#191b22",
    foregroundMuted: "#606774",
    border: "#dee2e8",
    borderStrong: "#88909d",
    primary: "#386641",
    primaryHover: "#2d5334",
    onPrimary: "#ffffff",
    habitProgress: "#386641",
    habitTint: "#eef2eb",
    quitProgress: "#57803f",
    onQuit: "#ffffff",
    warning: "#8a5900",
    warningTint: "#f2e8cf",
    danger: "#bc4749",
    onDanger: "#ffffff",
    dangerTint: "#fbf1f1",
    birthday: "#c8377a",
    shadowCard: "0 20px 70px -40px rgba(56, 102, 65, 0.22)",
  },
  dark: {
    background: "#101113",
    surface: "#191b1f",
    surfaceMuted: "#23262c",
    foreground: "#f2f3f5",
    foregroundMuted: "#a8afbc",
    border: "#343840",
    borderStrong: "#686f7d",
    primary: "#a7c957",
    primaryHover: "#bad674",
    onPrimary: "#1a2a11",
    habitProgress: "#a7c957",
    habitTint: "#212918",
    quitProgress: "#7fa84f",
    onQuit: "#10160b",
    warning: "#e8ba67",
    warningTint: "#332712",
    danger: "#e38688",
    onDanger: "#2b1314",
    dangerTint: "#331e1f",
    birthday: "#ec6fa8",
    shadowCard: "none",
  },
};

export const FONT_SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';

export type PaletteKey =
  | "hunter"
  | "sage"
  | "midnight"
  | "lavender"
  | "ocean"
  | "terracotta"
  | "mint"
  | "titanium"
  | "gunmetal"
  | "steel-gold";

/** All 10 live palettes from src/app/globals.css for S07's palette sweep. */
export const PALETTES: Record<
  PaletteKey,
  {
    name: string;
    light: { primary: string; tint: string; onPrimary: string };
    dark: { primary: string; tint: string; onPrimary: string };
  }
> = {
  hunter: {
    name: "Hunter Green",
    light: { primary: "#386641", tint: "#eef2eb", onPrimary: "#ffffff" },
    dark: { primary: "#a7c957", tint: "#212918", onPrimary: "#1a2a11" },
  },
  sage: {
    name: "Sage & Cream",
    light: { primary: "#496d64", tint: "#eef2ed", onPrimary: "#ffffff" },
    dark: { primary: "#8ba888", tint: "#1e2a25", onPrimary: "#15231f" },
  },
  midnight: {
    name: "Midnight & Lime",
    light: { primary: "#49690d", tint: "#f0f7df", onPrimary: "#ffffff" },
    dark: { primary: "#c5f467", tint: "#242c17", onPrimary: "#141d06" },
  },
  lavender: {
    name: "Lavender & Indigo",
    light: { primary: "#7055cf", tint: "#f0ecfd", onPrimary: "#ffffff" },
    dark: { primary: "#b4a1ec", tint: "#27213a", onPrimary: "#1b1433" },
  },
  ocean: {
    name: "Ocean Blue",
    light: { primary: "#3269c7", tint: "#eaf2fa", onPrimary: "#ffffff" },
    dark: { primary: "#82b4df", tint: "#1b2736", onPrimary: "#0f2035" },
  },
  terracotta: {
    name: "Terracotta & Sand",
    light: { primary: "#a6543a", tint: "#f6eee7", onPrimary: "#ffffff" },
    dark: { primary: "#d99b7c", tint: "#30231d", onPrimary: "#2b1910" },
  },
  mint: {
    name: "Mint & Charcoal",
    light: { primary: "#1b715a", tint: "#e9f6f1", onPrimary: "#ffffff" },
    dark: { primary: "#72d6ad", tint: "#182d26", onPrimary: "#0e2920" },
  },
  titanium: {
    name: "Brushed Titanium",
    light: { primary: "#454c54", tint: "#edf0f3", onPrimary: "#ffffff" },
    dark: { primary: "#a7b0ba", tint: "#24282d", onPrimary: "#101214" },
  },
  gunmetal: {
    name: "Gunmetal & Electric Blue",
    light: { primary: "#1f68c7", tint: "#eaf2fc", onPrimary: "#ffffff" },
    dark: { primary: "#559cff", tint: "#1c2838", onPrimary: "#0c1420" },
  },
  "steel-gold": {
    name: "Black Steel & Gold",
    light: { primary: "#846224", tint: "#f7f2e8", onPrimary: "#ffffff" },
    dark: { primary: "#c9a96e", tint: "#2a251c", onPrimary: "#1a1409" },
  },
};
