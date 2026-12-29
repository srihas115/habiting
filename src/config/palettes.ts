export type PaletteId =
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

export type PaletteGroup = "classic" | "metallic";

export type ColorPalette = {
  id: PaletteId;
  group: PaletteGroup;
  name: string;
  description: string;
  swatches: readonly string[];
  gradient?: string;
};

export const DEFAULT_PALETTE: PaletteId = "hunter";
export const PALETTE_STORAGE_KEY = "habiting-palette";

export const METALLIC_GRADIENTS = {
  titanium: "linear-gradient(135deg, #454C54, #C4CDD8, #737F91)",
  gunmetal: "linear-gradient(135deg, #121619, #454C54, #20252B)",
} as const;

export const COLOR_PALETTES: readonly ColorPalette[] = [
  {
    id: "hunter",
    group: "classic",
    name: "Hunter Green",
    description: "Default · Earthy, steady, grounded.",
    swatches: ["#386641", "#6a994e", "#a7c957", "#f2e8cf", "#bc4749"],
  },
  {
    id: "sage",
    group: "classic",
    name: "Sage & Cream",
    description: "Calm, mindful, balanced.",
    swatches: ["#52796f", "#8ba888", "#dce7d5", "#f7f8f2"],
  },
  {
    id: "midnight",
    group: "classic",
    name: "Midnight & Lime",
    description: "Modern, premium, energetic.",
    swatches: ["#c5f467", "#202329", "#f87171", "#fbbf24"],
  },
  {
    id: "lavender",
    group: "classic",
    name: "Lavender & Indigo",
    description: "Friendly, approachable, playful.",
    swatches: ["#7055cf", "#b4a1ec", "#e5dfff", "#f8f7ff"],
  },
  {
    id: "ocean",
    group: "classic",
    name: "Ocean Blue",
    description: "Clean, trustworthy, focused.",
    swatches: ["#3269c7", "#82b4df", "#d5e8f5", "#f0f7fc"],
  },
  {
    id: "terracotta",
    group: "classic",
    name: "Terracotta & Sand",
    description: "Warm, organic, sophisticated.",
    swatches: ["#b66045", "#d99b7c", "#ebd9c8", "#faf5ef"],
  },
  {
    id: "mint",
    group: "classic",
    name: "Mint & Charcoal",
    description: "Minimal, fresh, satisfying.",
    swatches: ["#23856a", "#72d6ad", "#d2f1e4", "#f5faf8"],
  },
  {
    id: "titanium",
    group: "metallic",
    name: "Brushed Titanium",
    description: "Industrial, matte, composed.",
    swatches: ["#101214", "#24282d", "#454c54", "#a7b0ba", "#e8edf2"],
    gradient: METALLIC_GRADIENTS.titanium,
  },
  {
    id: "gunmetal",
    group: "metallic",
    name: "Gunmetal & Electric Blue",
    description: "Machined steel with electric focus.",
    swatches: ["#121619", "#252d35", "#53616e", "#559cff", "#e1e8ef"],
    gradient: METALLIC_GRADIENTS.gunmetal,
  },
  {
    id: "steel-gold",
    group: "metallic",
    name: "Black Steel & Gold",
    description: "Dark metal with warm brushed gold.",
    swatches: ["#0d0f11", "#22262b", "#515963", "#c9a96e", "#e9edf1"],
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

// Light background, dark background and dark-mode arrow. Light arrows are white.
export const iconColors: Record<PaletteId, readonly [string, string, string]> =
  {
    hunter: ["#386641", "#a7c957", "#1a2a11"],
    sage: ["#496d64", "#8ba888", "#15231f"],
    midnight: ["#49690d", "#c5f467", "#141d06"],
    lavender: ["#7055cf", "#b4a1ec", "#1b1433"],
    ocean: ["#3269c7", "#82b4df", "#0f2035"],
    terracotta: ["#a6543a", "#d99b7c", "#2b1910"],
    mint: ["#1b715a", "#72d6ad", "#0e2920"],
    titanium: ["#454c54", "#a7b0ba", "#101214"],
    gunmetal: ["#1f68c7", "#559cff", "#0c1420"],
    "steel-gold": ["#846224", "#c9a96e", "#1a1409"],
  };
