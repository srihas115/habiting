export type DecoyHabit = {
  id: string;
  name: string;
  icon: string;
  trackingType: "boolean" | "counter";
  target: number;
  unit: string;
  initialCount: number;
};

export type DecoyQuit = {
  id: string;
  name: string;
  icon: string;
  daysClean: number;
};

const DECOY_HABIT_POOL: readonly Omit<DecoyHabit, "id">[] = [
  {
    name: "Drink water",
    icon: "icon:droplet",
    trackingType: "counter",
    target: 3,
    unit: "glasses",
    initialCount: 2,
  },
  {
    name: "Evening walk",
    icon: "icon:walk",
    trackingType: "boolean",
    target: 1,
    unit: "",
    initialCount: 0,
  },
  {
    name: "Read 10 pages",
    icon: "icon:book",
    trackingType: "counter",
    target: 10,
    unit: "pages",
    initialCount: 6,
  },
  {
    name: "Stretch",
    icon: "icon:yoga",
    trackingType: "boolean",
    target: 1,
    unit: "",
    initialCount: 1,
  },
  {
    name: "Take vitamins",
    icon: "icon:pill",
    trackingType: "boolean",
    target: 1,
    unit: "",
    initialCount: 1,
  },
  {
    name: "Journal",
    icon: "icon:notebook",
    trackingType: "boolean",
    target: 1,
    unit: "",
    initialCount: 0,
  },
  {
    name: "Make the bed",
    icon: "icon:bed",
    trackingType: "boolean",
    target: 1,
    unit: "",
    initialCount: 1,
  },
];

const DECOY_QUIT_POOL: readonly Omit<DecoyQuit, "id">[] = [
  { name: "Late-night snacking", icon: "icon:cookie", daysClean: 4 },
  { name: "Snooze button", icon: "icon:alarm", daysClean: 9 },
  { name: "Energy drinks", icon: "icon:coffee", daysClean: 12 },
  { name: "Fast food", icon: "icon:pizza", daysClean: 6 },
  { name: "Soda", icon: "icon:milkshake", daysClean: 15 },
];

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickFromPool<T extends { name: string }>(
  pool: readonly T[],
  excludedNames: Set<string>,
  count: number,
  seed: number,
): T[] {
  const candidates = pool.filter(
    (item) => !excludedNames.has(item.name.trim().toLowerCase()),
  );
  if (candidates.length === 0) return [];
  const chosen: T[] = [];
  const offset = seed % candidates.length;
  for (let i = 0; i < candidates.length && chosen.length < count; i += 1) {
    chosen.push(candidates[(offset + i * 2) % candidates.length]!);
  }
  // Avoid duplicates if step size 2 wraps onto an already-selected index.
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of chosen) {
    if (!seen.has(item.name)) {
      seen.add(item.name);
      unique.push(item);
    }
  }
  for (const item of candidates) {
    if (unique.length >= count) break;
    if (!seen.has(item.name)) {
      seen.add(item.name);
      unique.push(item);
    }
  }
  return unique;
}

/**
 * Generates a deterministic, harmless set of decoy habits and quits that never
 * collide with existing habit or quit names and never expose real hidden data.
 */
export function buildDecoyItems(
  existingNames: Iterable<string>,
  seed: string,
): { habits: DecoyHabit[]; quits: DecoyQuit[] } {
  const excluded = new Set<string>();
  for (const name of existingNames) {
    excluded.add(name.trim().toLowerCase());
  }
  const hashed = hashSeed(seed);
  const habits = pickFromPool(DECOY_HABIT_POOL, excluded, 2, hashed).map(
    (item, index) => ({
      ...item,
      id: `decoy-habit-${index}`,
    }),
  );
  const quits = pickFromPool(DECOY_QUIT_POOL, excluded, 2, hashed >>> 3).map(
    (item, index) => ({
      ...item,
      id: `decoy-quit-${index}`,
    }),
  );
  return { habits, quits };
}
