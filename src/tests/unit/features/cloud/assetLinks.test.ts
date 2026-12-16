import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  bindAssetLinks,
  forgetAsset,
  forgetAssetById,
  linkAsset,
  linkedAssetId,
} from "@/utils/cloud/assetLinks";

function createMemoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear() {
      entries.clear();
    },
    getItem(key: string) {
      return entries.get(key) ?? null;
    },
    key(index: number) {
      return [...entries.keys()][index] ?? null;
    },
    removeItem(key: string) {
      entries.delete(key);
    },
    setItem(key: string, value: string) {
      entries.set(key, value);
    },
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", createMemoryStorage());
  bindAssetLinks(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("assetLinks", () => {
  it("persists links per user across reloads", () => {
    bindAssetLinks("u1");
    linkAsset("k1", "id1");

    bindAssetLinks("u1");
    expect(linkedAssetId("k1")).toBe("id1");
  });

  it("isolates links by account", () => {
    bindAssetLinks("u1");
    linkAsset("k1", "id1");

    bindAssetLinks("u2");
    expect(linkedAssetId("k1")).toBeUndefined();
  });

  it("removes forgotten keys permanently", () => {
    bindAssetLinks("u1");
    linkAsset("k1", "id1");
    forgetAsset("k1");

    expect(linkedAssetId("k1")).toBeUndefined();
    bindAssetLinks("u1");
    expect(linkedAssetId("k1")).toBeUndefined();
  });

  it("forgets all keys linked to a dead asset id", () => {
    bindAssetLinks("u1");
    linkAsset("k1", "ID-1");
    linkAsset("k2", "id-2");
    forgetAssetById("id-1");

    expect(linkedAssetId("k1")).toBeUndefined();
    expect(linkedAssetId("k2")).toBe("id-2");
    bindAssetLinks("u1");
    expect(linkedAssetId("k1")).toBeUndefined();
    expect(linkedAssetId("k2")).toBe("id-2");
  });

  it("recovers cleanly from corrupted storage values", () => {
    localStorage.setItem("dicenode-assets:u1", "{invalid-json");
    expect(() => bindAssetLinks("u1")).not.toThrow();
    expect(linkedAssetId("k1")).toBeUndefined();

    localStorage.setItem("dicenode-assets:u1", JSON.stringify({ k1: 123 }));
    expect(() => bindAssetLinks("u1")).not.toThrow();
    expect(linkedAssetId("k1")).toBeUndefined();
  });
});
