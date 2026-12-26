import {
  parseBackup,
  formatBackup,
  serializeTracker,
  TrackerError,
  type TrackerCommand,
  type TrackerData,
} from "../local-tracker/model";
import { STORAGE_KEY } from "../local-tracker/store";
import type { CloudDocument, CloudMutation } from "./contracts";
import {
  deviceStorageKey,
  readDevice,
  mutateDevice,
  refreshDevice,
} from "./device";

type Snapshot = {
  mode: "cloud" | "local";
  localOwnerKey: string | null;
  ready: boolean;
  data: TrackerData | null;
  error: string | null;
  clock: number;
  tabLock: boolean;
  accountId: string | null;
  revision: number;
  locked: boolean;
  uncertain: boolean;
};
const initial: Snapshot = {
  mode: "cloud",
  localOwnerKey: null,
  ready: false,
  data: null,
  error: null,
  clock: 0,
  tabLock: true,
  accountId: null,
  revision: 0,
  locked: false,
  uncertain: false,
};
let snapshot = initial;
let epoch = 0;
let clockOffset = 0;
let unresolved: CloudMutation | null = null;
let reading: number | null = null;
const listeners = new Set<() => void>();
const SIGN_OUT_KEY = "habiting.signed-out";
const LOCAL_OWNER_KEY = "habiting.local-tracker.owner.v1";
function publish(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
export const getSnapshot = () => snapshot;
/** Server time minus this device's clock, from the last confirmed response. */
export const serverClockOffset = () => clockOffset;
export const getServerSnapshot = () => initial;
export function lockTracker() {
  epoch++;
  unresolved = null;
  publish({
    ...initial,
    ready: true,
    locked: true,
    error: "Your habits are locked. Sign in to open them.",
  });
}
export function completeSignOut() {
  lockTracker();
  try {
    window.localStorage.setItem(SIGN_OUT_KEY, crypto.randomUUID());
  } catch {
    /* The session cookie is still cleared by Auth.js. */
  }
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("habiting-session");
    channel.postMessage("signed-out");
    channel.close();
  }
  window.dispatchEvent(new Event("habiting:signed-out"));
}
function acceptDocument(document: CloudDocument) {
  if (snapshot.accountId && snapshot.accountId !== document.accountId) {
    lockTracker();
    window.location.replace("/habits");
    return;
  }
  if (
    snapshot.accountId === document.accountId &&
    document.revision < snapshot.revision
  )
    return;
  const data =
    document.data === null ? null : parseBackup(JSON.stringify(document.data));
  clockOffset = new Date(document.serverTime).getTime() - Date.now();
  publish({
    ...snapshot,
    ready: true,
    locked: false,
    mode: document.mode ?? "cloud",
    localOwnerKey: document.localOwnerKey ?? document.accountId,
    tabLock: document.mode === "local" ? !!navigator.locks : true,
    data,
    accountId: document.accountId,
    revision: document.revision,
    clock: Date.now() + clockOffset,
    error: snapshot.uncertain
      ? "This change could not be confirmed. Retry the same change before continuing."
      : null,
  });
}
async function request(mutation?: CloudMutation): Promise<CloudDocument> {
  const requestEpoch = epoch;
  const localWrite = mutation && snapshot.mode === "local";
  const response = await fetch("/api/tracker", {
    method: mutation && !localWrite ? "POST" : "GET",
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(15000),
    ...(mutation && !localWrite
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mutation),
        }
      : {}),
  });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401) {
      lockTracker();
      window.location.replace("/login");
    }
    const error = new TrackerError(
      typeof result.error === "string"
        ? result.error
        : "Your habits could not be opened.",
    );
    Object.assign(error, { status: response.status });
    throw error;
  }
  if (result.mode === "local") {
    if (snapshot.accountId && snapshot.accountId !== result.accountId) {
      lockTracker();
      window.location.replace("/habits");
      throw new TrackerError(
        "The signed-in account changed. Open your habits again.",
      );
    }
    try {
      if (mutation) {
        const save = () => {
          if (
            requestEpoch !== epoch ||
            snapshot.locked ||
            snapshot.accountId !== result.accountId
          )
            throw new TrackerError(
              "Sign in again before changing your habits.",
            );
          return mutateDevice(window.localStorage, result, mutation, () =>
            crypto.randomUUID(),
          );
        };
        return navigator.locks
          ? await navigator.locks.request(
              deviceStorageKey(result.localOwnerKey),
              save,
            )
          : save();
      }
      const owner = result.localOwnerKey;
      const load = () =>
        refreshDevice(window.localStorage, owner, new Date(result.serverTime));
      return {
        ...result,
        ...(navigator.locks
          ? await navigator.locks.request(deviceStorageKey(owner), load)
          : load()),
      };
    } catch (cause) {
      const error =
        cause instanceof TrackerError
          ? cause
          : new TrackerError(
              "The change could not be saved in this browser. Check storage permissions and free space, then try again.",
            );
      Object.assign(error, { status: 409 });
      throw error;
    }
  }
  if (localWrite) {
    const error = new TrackerError(
      "Cloud storage is now available. Refresh and review your browser history before importing it.",
    );
    Object.assign(error, { status: 409 });
    throw error;
  }
  return result;
}
export async function refresh(hide = false) {
  if (reading === epoch || snapshot.locked) return;
  const version = epoch;
  reading = version;
  if (hide) publish({ ...snapshot, ready: false, data: null });
  try {
    const document = await request();
    if (version === epoch) acceptDocument(document);
  } catch (error) {
    if (version === epoch)
      publish({
        ...snapshot,
        ready: true,
        error:
          error instanceof TrackerError
            ? error.message
            : "Could not refresh your habits. Check your connection and try again.",
      });
  } finally {
    if (reading === version) reading = null;
  }
}
async function send(mutation: CloudMutation) {
  if (snapshot.locked) throw new TrackerError("Sign in to open your habits.");
  const version = epoch;
  try {
    const document = await request(mutation);
    if (version !== epoch) return;
    unresolved = null;
    publish({ ...snapshot, uncertain: false });
    acceptDocument(document);
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("habiting-session");
      channel.postMessage("changed");
      channel.close();
    }
  } catch (error) {
    if (version !== epoch) throw error;
    // A transport/server failure might follow a committed write. Keep its exact
    // request ID until a successful retry confirms it; never create another delta.
    const status = (error as { status?: number }).status;
    if (!status || status >= 500) unresolved = mutation;
    publish({
      ...snapshot,
      uncertain: unresolved !== null,
      error: unresolved
        ? "This change could not be confirmed. Retry the same change before continuing."
        : error instanceof TrackerError
          ? error.message
          : "The change could not be saved.",
    });
    if (!unresolved) {
      const message = snapshot.error;
      await refresh();
      publish({ ...snapshot, error: message });
    }
    throw error;
  }
}
function mutate(mutation: CloudMutation) {
  if (unresolved)
    throw new TrackerError("Retry the unconfirmed change before continuing.");
  return send(mutation);
}
export async function retryLastChange() {
  if (unresolved) await send(unresolved);
}
export function perform(command: TrackerCommand) {
  return mutate({ type: "command", requestId: crypto.randomUUID(), command });
}
export function initialise(timeZone: string) {
  return mutate({
    type: "initialize",
    requestId: crypto.randomUUID(),
    timeZone,
  });
}
export function replaceWithBackup(data: TrackerData) {
  return mutate({
    type: "import",
    requestId: crypto.randomUUID(),
    data: parseBackup(serializeTracker(data)),
    expectedRevision: snapshot.revision,
  });
}
export function currentBackup() {
  if (!snapshot.data || snapshot.locked)
    throw new TrackerError("Sign in and open your habits first.");
  return formatBackup(snapshot.data);
}
/** Private caches and older guest archives are imported only with confirmation. */
function candidateEntry() {
  if (!snapshot.accountId || !snapshot.localOwnerKey || snapshot.locked)
    return null;
  try {
    if (
      snapshot.mode === "cloud" &&
      /^[a-f0-9]{64}$/.test(snapshot.localOwnerKey)
    ) {
      const saved = readDevice(window.localStorage, snapshot.localOwnerKey);
      if (saved.data) return { data: saved.data, claimLegacy: false };
    }
    const owner = window.localStorage.getItem(LOCAL_OWNER_KEY);
    if (owner && owner !== snapshot.localOwnerKey) return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? { data: parseBackup(raw), claimLegacy: true } : null;
  } catch {
    return null;
  }
}
export function localCandidate() {
  return candidateEntry()?.data ?? null;
}
export async function importLocalHistory() {
  const candidate = candidateEntry();
  if (!candidate || snapshot.data !== null)
    throw new TrackerError("Use a backup preview to replace existing history.");
  if (candidate.claimLegacy) {
    try {
      window.localStorage.setItem(LOCAL_OWNER_KEY, snapshot.localOwnerKey!);
    } catch {
      const error =
        "This browser could not record which account owns its archive. Restore a downloaded backup instead.";
      publish({ ...snapshot, error });
      throw new TrackerError(error);
    }
  }
  await replaceWithBackup(candidate.data);
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  const first = listeners.size === 1;
  if (!first)
    return () => {
      listeners.delete(listener);
    };
  // A remount cannot reveal a previous visit's in-memory account data.
  if (!snapshot.locked)
    queueMicrotask(() => {
      void refresh(true);
    });
  const visible = () => {
    if (document.visibilityState === "visible") void refresh(true);
  };
  const storage = (event: StorageEvent) => {
    if (event.key === SIGN_OUT_KEY) {
      lockTracker();
      window.location.replace("/login?signedOut=1");
    }
  };
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("habiting-session")
      : null;
  if (channel)
    channel.onmessage = (event) => {
      if (event.data === "changed") {
        void refresh();
      }
      if (event.data === "signed-out") {
        lockTracker();
        window.location.replace("/login?signedOut=1");
      }
    };
  const signedOut = () => {
    lockTracker();
  };
  const online = () => {
    void refresh();
  };
  const pageShow = () => {
    void refresh(true);
  };
  window.addEventListener("storage", storage);
  window.addEventListener("habiting:signed-out", signedOut);
  window.addEventListener("focus", visible);
  window.addEventListener("online", online);
  window.addEventListener("pageshow", pageShow);
  document.addEventListener("visibilitychange", visible);
  const timer = window.setInterval(() => {
    if (document.visibilityState === "visible" && !snapshot.locked) {
      publish({ ...snapshot, clock: Date.now() + clockOffset });
      void refresh();
    }
  }, 15000);
  return () => {
    listeners.delete(listener);
    window.clearInterval(timer);
    channel?.close();
    window.removeEventListener("storage", storage);
    window.removeEventListener("habiting:signed-out", signedOut);
    window.removeEventListener("focus", visible);
    window.removeEventListener("online", online);
    window.removeEventListener("pageshow", pageShow);
    document.removeEventListener("visibilitychange", visible);
    epoch++;
    publish(initial);
  };
}
