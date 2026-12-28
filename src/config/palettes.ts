export type PaletteId =
  "hunter" | "sage" | "midnight" | "lavender" | "ocean" | "terracotta" | "mint";

export type ColorPalette = {
  id: PaletteId;
  name: string;
  description: string;
  swatches: readonly string[];
};

export const DEFAULT_PALETTE: PaletteId = "hunter";
export const PALETTE_STORAGE_KEY = "habiting-palette";

export const COLOR_PALETTES: readonly ColorPalette[] = [
  {
    id: "hunter",
    name: "Hunter Green",
    description: "Default · Earthy, steady, grounded.",
    swatches: ["#386641", "#6a994e", "#a7c957", "#f2e8cf", "#bc4749"],
  },
  {
    id: "sage",
    name: "Sage & Cream",
    description: "Calm, mindful, balanced.",
    swatches: ["#52796f", "#8ba888", "#dce7d5", "#f7f8f2"],
  },
  {
    id: "midnight",
    name: "Midnight & Lime",
    description: "Modern, premium, energetic.",
    swatches: ["#c5f467", "#202329", "#f87171", "#fbbf24"],
  },
  {
    id: "lavender",
    name: "Lavender & Indigo",
    description: "Friendly, approachable, playful.",
    swatches: ["#7055cf", "#b4a1ec", "#e5dfff", "#f8f7ff"],
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    description: "Clean, trustworthy, focused.",
    swatches: ["#3269c7", "#82b4df", "#d5e8f5", "#f0f7fc"],
  },
  {
    id: "terracotta",
    name: "Terracotta & Sand",
    description: "Warm, organic, sophisticated.",
    swatches: ["#b66045", "#d99b7c", "#ebd9c8", "#faf5ef"],
  },
  {
    id: "mint",
    name: "Mint & Charcoal",
    description: "Minimal, fresh, satisfying.",
    swatches: ["#23856a", "#72d6ad", "#d2f1e4", "#f5faf8"],
  },
];

const PALETTE_IDS = new Set<string>(COLOR_PALETTES.map((p) => p.id));
const listeners = new Set<() => void>();

export function isPaletteId(value: unknown): value is PaletteId {
  return typeof value === "string" && PALETTE_IDS.has(value);
}

export function readStoredPalette(): PaletteId {
  if (typeof window === "undefined") return DEFAULT_PALETTE;
  try {
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    return isPaletteId(raw) ? raw : DEFAULT_PALETTE;
  } catch {
    return DEFAULT_PALETTE;
  }
}

export function subscribePalette(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function applyPalette(id: PaletteId, persist = true): void {
  if (typeof document !== "undefined") {
    if (id === DEFAULT_PALETTE) {
      delete document.documentElement.dataset.palette;
    } else {
      document.documentElement.dataset.palette = id;
    }
  }
  if (persist && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, id);
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }
  }
  for (const listener of listeners) listener();
}
