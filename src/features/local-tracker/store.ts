import {
  applyCommand,
  emptyTracker,
  parseBackup,
  formatBackup,
  serializeTracker,
  TrackerError,
  type TrackerCommand,
  type TrackerData,
} from "./model";

export const STORAGE_KEY = "habiting.local-tracker.v1";
type StorageLike = Pick<Storage, "getItem" | "setItem">;
type Snapshot = {
  ready: boolean;
  data: TrackerData | null;
  error: string | null;
  clock: number;
  tabLock: boolean;
};
const serverSnapshot: Snapshot = {
  ready: false,
  data: null,
  error: null,
  clock: 0,
  tabLock: true,
};
let snapshot = serverSnapshot;
const listeners = new Set<() => void>();

export function readStored(storage: StorageLike) {
  const raw = storage.getItem(STORAGE_KEY);
  return raw === null ? null : parseBackup(raw);
}
export function mutateStored(
  storage: StorageLike,
  command: TrackerCommand,
  now: Date,
  id: () => string,
) {
  const current = readStored(storage);
  if (!current) throw new TrackerError("Choose your timezone before tracking.");
  const next = applyCommand(current, command, { now, id });
  storage.setItem(STORAGE_KEY, serializeTracker(next));
  return next;
}
function publish(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
function load() {
  const base = { ready: true, clock: Date.now(), tabLock: !!navigator.locks };
  try {
    return { ...base, data: readStored(window.localStorage), error: null };
  } catch {
    return {
      ...base,
      data: null,
      error:
        "Your saved data could not be opened. It has not been overwritten. Download a recovery copy or restore a backup.",
    };
  }
}
function refresh() {
  publish(load());
}
export function getSnapshot() {
  if (!snapshot.ready) snapshot = load();
  return snapshot;
}
export function getServerSnapshot() {
  return serverSnapshot;
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) refresh();
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") refresh();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", onVisible);
  queueMicrotask(refresh);
  const timer = window.setInterval(
    () => publish({ ...snapshot, clock: Date.now() }),
    15_000,
  );
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", refresh);
    document.removeEventListener("visibilitychange", onVisible);
    window.clearInterval(timer);
  };
}
async function locked<T>(action: () => T) {
  return navigator.locks
    ? navigator.locks.request(STORAGE_KEY, action)
    : action();
}
async function save(action: (storage: Storage) => TrackerData) {
  try {
    await locked(() => {
      const data = action(window.localStorage);
      publish({
        ...snapshot,
        data,
        error: null,
        ready: true,
        clock: Date.now(),
      });
    });
  } catch (error) {
    const current = load();
    publish({
      ...current,
      error:
        error instanceof TrackerError
          ? error.message
          : "The change could not be saved in this browser. Check storage permissions and free space, then try again.",
    });
    throw error;
  }
}
export function perform(command: TrackerCommand) {
  return save((storage) =>
    mutateStored(storage, command, new Date(), () => crypto.randomUUID()),
  );
}
export function initialise(timeZone: string) {
  return save((storage) => {
    const existing = readStored(storage);
    if (existing) return existing;
    const data = emptyTracker(timeZone, new Date());
    storage.setItem(STORAGE_KEY, serializeTracker(data));
    return data;
  });
}
/** Called only after the import preview's explicit Replace confirmation. */
export function replaceWithBackup(data: TrackerData) {
  return save((storage) => {
    const raw = serializeTracker(data);
    storage.setItem(STORAGE_KEY, raw);
    return parseBackup(raw);
  });
}
export function currentBackup() {
  const data = readStored(window.localStorage);
  if (!data) throw new TrackerError("No saved tracker data is available.");
  return formatBackup(data);
}
export function recoveryCopy() {
  return window.localStorage.getItem(STORAGE_KEY) ?? "";
}
