"use client";
import { ThemeProvider as NextThemeProvider, useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import {
  DEFAULT_PALETTE,
  readStoredPalette,
  subscribePalette,
} from "@/config/palettes";

function HomeScreenIcon() {
  const palette = useSyncExternalStore(
    subscribePalette,
    readStoredPalette,
    () => DEFAULT_PALETTE,
  );
  const { resolvedTheme } = useTheme();
  const mode = resolvedTheme === "dark" ? "dark" : "light";
  const base = `/touch-icon/${palette}-${mode}`;
  return (
    <>
      <link rel="manifest" href={`${base}.webmanifest`} />
      <link
        rel="icon"
        sizes="192x192"
        type="image/png"
        href={`${base}-favicon.png`}
      />
      <link
        rel="apple-touch-icon"
        sizes="180x180"
        type="image/png"
        href={`${base}.png`}
      />
    </>
  );
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemeProvider
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="habiting-theme"
    >
      <HomeScreenIcon />
      {children}
    </NextThemeProvider>
  );
}
