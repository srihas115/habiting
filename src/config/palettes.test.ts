import { describe, expect, it } from "vitest";
import {
  COLOR_PALETTES,
  DEFAULT_PALETTE,
  isPaletteId,
  PALETTE_STORAGE_KEY,
} from "./palettes";

describe("color palettes", () => {
  it("defines unique ids, names, and valid hex swatches including the default", () => {
    const ids = new Set(COLOR_PALETTES.map((p) => p.id));
    const names = new Set(COLOR_PALETTES.map((p) => p.name));
    expect(COLOR_PALETTES.length).toBe(7);
    expect(ids.size).toBe(COLOR_PALETTES.length);
    expect(names.size).toBe(COLOR_PALETTES.length);
    expect(ids.has(DEFAULT_PALETTE)).toBe(true);
    expect(PALETTE_STORAGE_KEY).toBe("habiting-palette");
    for (const palette of COLOR_PALETTES) {
      expect(palette.swatches.length).toBeGreaterThanOrEqual(4);
      for (const hex of palette.swatches) {
        expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it("validates palette ids safely", () => {
    expect(isPaletteId("hunter")).toBe(true);
    expect(isPaletteId("sage")).toBe(true);
    expect(isPaletteId("midnight")).toBe(true);
    expect(isPaletteId("lavender")).toBe(true);
    expect(isPaletteId("ocean")).toBe(true);
    expect(isPaletteId("terracotta")).toBe(true);
    expect(isPaletteId("mint")).toBe(true);
    expect(isPaletteId("unknown")).toBe(false);
    expect(isPaletteId(null)).toBe(false);
    expect(isPaletteId(undefined)).toBe(false);
  });
});
