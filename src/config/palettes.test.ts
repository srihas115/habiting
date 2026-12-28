import { describe, expect, it } from "vitest";
import {
  COLOR_PALETTES,
  DEFAULT_PALETTE,
  isPaletteId,
  METALLIC_GRADIENTS,
  PALETTE_STORAGE_KEY,
} from "./palettes";

describe("color palettes", () => {
  it("defines unique ids, names, groups, and valid hex swatches including the default", () => {
    const ids = new Set(COLOR_PALETTES.map((p) => p.id));
    const names = new Set(COLOR_PALETTES.map((p) => p.name));
    expect(COLOR_PALETTES.length).toBe(10);
    expect(ids.size).toBe(COLOR_PALETTES.length);
    expect(names.size).toBe(COLOR_PALETTES.length);
    expect(ids.has(DEFAULT_PALETTE)).toBe(true);
    expect(PALETTE_STORAGE_KEY).toBe("habiting-palette");
    expect(COLOR_PALETTES.filter((p) => p.group === "classic").length).toBe(7);
    expect(COLOR_PALETTES.filter((p) => p.group === "metallic").length).toBe(3);
    for (const palette of COLOR_PALETTES) {
      expect(palette.swatches.length).toBeGreaterThanOrEqual(4);
      for (const hex of palette.swatches) {
        expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
      }
      if (palette.gradient) {
        expect(palette.gradient).toMatch(/^linear-gradient\(/);
      }
    }
    expect(Object.keys(METALLIC_GRADIENTS)).toEqual(["titanium", "gunmetal"]);
  });

  it("validates classic and metallic palette ids safely", () => {
    for (const id of [
      "hunter",
      "sage",
      "midnight",
      "lavender",
      "ocean",
      "terracotta",
      "mint",
      "titanium",
      "gunmetal",
      "steel-gold",
    ]) {
      expect(isPaletteId(id)).toBe(true);
    }
    expect(isPaletteId("unknown")).toBe(false);
    expect(isPaletteId(null)).toBe(false);
    expect(isPaletteId(undefined)).toBe(false);
  });
});
