import {
  applyCommand,
  purgeExpired,
  emptyTracker,
  parseBackup,
  serializeTracker,
  TrackerError,
  type TrackerData,
} from "../local-tracker/model";
import type { CloudDocument, CloudMutation } from "./contracts";
type StorageLike = Pick<Storage, "getItem" | "setItem">;
export function deviceStorageKey(ownerKey: string) {
  if (!/^[a-f0-9]{64}$/.test(ownerKey))
    throw new TrackerError("Sign in again to open your browser history.");
  return `habiting.account-local.v1.${ownerKey}`;
}
export function readDevice(
  storage: StorageLike,
  ownerKey: string,
): { data: TrackerData | null; revision: number } {
  const raw = storage.getItem(deviceStorageKey(ownerKey));
  if (raw === null) return { data: null, revision: 0 };
  try {
    const saved = JSON.parse(raw);
    if (
      saved.format !== "habiting-account-local" ||
      saved.version !== 1 ||
      !Number.isSafeInteger(saved.revision) ||
      saved.revision < 1
    )
      throw new Error();
    return {
      data: parseBackup(JSON.stringify(saved.data)),
      revision: saved.revision,
    };
  } catch {
    throw new TrackerError(
      "This account’s browser history could not be opened. It has not been overwritten.",
    );
  }
}
/** Run only under the same account lock as mutations. */
export function refreshDevice(
  storage: StorageLike,
  ownerKey: string,
  now: Date,
) {
  const current = readDevice(storage, ownerKey);
  if (!current.data) return current;
  const data = purgeExpired(current.data, now);
  if (data === current.data) return current;
  const revision = current.revision + 1;
  storage.setItem(
    deviceStorageKey(ownerKey),
    JSON.stringify({
      format: "habiting-account-local",
      version: 1,
      revision,
      data,
    }),
  );
  return { revision, data };
}
/** Called only after a fresh server session check, under this account's Web Lock. */
export function mutateDevice(
  storage: StorageLike,
  document: CloudDocument,
  mutation: CloudMutation,
  id: () => string,
) {
  const ownerKey = document.localOwnerKey!;
  const current = readDevice(storage, ownerKey);
  let data: TrackerData;
  if (mutation.type === "initialize") {
    if (current.data)
      throw new TrackerError(
        "This account already has browser history. Refresh to open it.",
      );
    data = emptyTracker(mutation.timeZone, new Date(document.serverTime));
  } else if (mutation.type === "import") {
    if (current.revision !== mutation.expectedRevision)
      throw new TrackerError(
        "Another tab changed your history. Review the backup again.",
      );
    data = parseBackup(serializeTracker(mutation.data));
  } else {
    if (!current.data)
      throw new TrackerError("Choose your timezone before tracking.");
    data = applyCommand(current.data, mutation.command, {
      now: new Date(document.serverTime),
      id,
    });
  }
  const validated = purgeExpired(
    parseBackup(serializeTracker(data)),
    new Date(document.serverTime),
  );
  const saved = {
    format: "habiting-account-local",
    version: 1,
    revision: current.revision + 1,
    data: validated,
  };
  storage.setItem(deviceStorageKey(ownerKey), JSON.stringify(saved));
  return { ...document, data: validated, revision: saved.revision };
}
