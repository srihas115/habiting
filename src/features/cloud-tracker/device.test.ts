import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { deviceStorageKey, readDevice, mutateDevice } from "./device";
import type { CloudDocument, CloudMutation } from "./contracts";
const ownerA = "a".repeat(64),
  ownerB = "b".repeat(64);
function storage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}
const document = (owner: string): CloudDocument => ({
  mode: "local",
  localOwnerKey: owner,
  accountId: `local:${owner}`,
  revision: 0,
  data: null,
  serverTime: "2026-12-22T12:00:00Z",
});
const initialize = (): CloudMutation => ({
  type: "initialize",
  requestId: randomUUID(),
  timeZone: "UTC",
});
describe("account-scoped browser tracking", () => {
  it("keeps accounts separate without modifying the older guest archive", () => {
    const store = storage();
    store.setItem("habiting.local-tracker.v1", "retained synthetic archive");
    mutateDevice(store, document(ownerA), initialize(), randomUUID);
    expect(readDevice(store, ownerA).data?.timeZone).toBe("UTC");
    expect(readDevice(store, ownerB).data).toBeNull();
    expect(store.getItem("habiting.local-tracker.v1")).toBe(
      "retained synthetic archive",
    );
  });
  it("rejects corrupt account history without overwriting it", () => {
    const store = storage();
    const key = deviceStorageKey(ownerA);
    store.setItem(key, "corrupt synthetic history");
    expect(() =>
      mutateDevice(store, document(ownerA), initialize(), randomUUID),
    ).toThrow("has not been overwritten");
    expect(store.getItem(key)).toBe("corrupt synthetic history");
  });
  it("rejects a stale replacement after another tab saves", () => {
    const store = storage();
    const first = mutateDevice(
      store,
      document(ownerA),
      initialize(),
      randomUUID,
    );
    mutateDevice(
      store,
      first,
      {
        type: "command",
        requestId: randomUUID(),
        command: {
          type: "add",
          expectedToday: "2026-12-22",
          input: {
            name: "Synthetic habit",
            trackingType: "boolean",
            target: 1,
            unit: "",
          },
        },
      },
      randomUUID,
    );
    expect(() =>
      mutateDevice(
        store,
        first,
        {
          type: "import",
          requestId: randomUUID(),
          data: first.data!,
          expectedRevision: first.revision,
        },
        randomUUID,
      ),
    ).toThrow("Another tab");
    expect(readDevice(store, ownerA).data?.habits).toHaveLength(1);
  });
  it("preserves saved state if browser storage rejects a write", () => {
    const store = storage();
    const first = mutateDevice(
      store,
      document(ownerA),
      initialize(),
      randomUUID,
    );
    const full = {
      getItem: store.getItem,
      setItem: () => {
        throw new Error("synthetic storage failure");
      },
    };
    expect(() =>
      mutateDevice(
        full,
        first,
        {
          type: "command",
          requestId: randomUUID(),
          command: {
            type: "add",
            expectedToday: "2026-12-22",
            input: {
              name: "Unsaved synthetic habit",
              trackingType: "boolean",
              target: 1,
              unit: "",
            },
          },
        },
        randomUUID,
      ),
    ).toThrow();
    expect(readDevice(store, ownerA).revision).toBe(1);
    expect(readDevice(store, ownerA).data?.habits).toHaveLength(0);
  });
});
