import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCharacter, patchVitals, saveCharacterData } from "@/api/characters";
import { ApiError } from "@/api/http";
import { characterKeys } from "@/hooks/characters/queries";
import { createVitalsPatch, withSheetVitals } from "@/hooks/characters/useVitalsPatch";
import { emptyCharacterData, normalizeCharacter } from "@/utils/characters/normalize";
import { applyVitalsDiff, withVitalsFrom, type VitalsDiff } from "@/utils/characters/vitalsDiff";
import type { CharacterData, CharacterRecord } from "@/types/character";

vi.mock("sonner", () => ({ toast: vi.fn() }));
vi.mock("@/api/characters", () => ({
  getCharacter: vi.fn(),
  patchVitals: vi.fn(),
  saveCharacterData: vi.fn(),
}));

const ID = "char-1";
const KEY = characterKeys.one(ID);
const MAX = { pv: 10, pe: 4, san: 8, pd: 0 };

const sheetOf = (record: CharacterRecord | undefined) => normalizeCharacter(record?.data).data;

function startingRecord(pv: number): CharacterRecord {
  const data = emptyCharacterData();
  return {
    id: ID,
    ownerId: "player",
    campaignId: "camp-1",
    name: "Arthur",
    playerName: null,
    system: "ordem-paranormal",
    imageAssetId: null,
    revision: 3,
    vitalsRevision: 1,
    data: { ...data, vitals: { ...data.vitals, pv } },
    notes: null,
    deletedAt: null,
    createdAt: "2026-11-20T00:00:00Z",
    updatedAt: "2026-11-20T00:00:00Z",
  };
}

let server: CharacterRecord;

function serverPatch(diff: VitalsDiff) {
  server = {
    ...withSheetVitals(server, applyVitalsDiff(sheetOf(server), diff)),
    vitalsRevision: server.vitalsRevision + 1,
  };
  return server;
}

function serverSave(expectedRevision: number, data: CharacterData) {
  if (expectedRevision !== server.revision) {
    throw new ApiError(409, "conflict", "conflict");
  }
  server = withSheetVitals({ ...server, revision: server.revision + 1, data }, sheetOf(server));
  return server;
}

function playerClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { queryFn: () => getCharacter(ID), retry: false } },
  });
  client.setQueryData(KEY, server);
  return client;
}

const shownPv = (client: QueryClient) => sheetOf(client.getQueryData(KEY)).vitals.pv;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  vi.clearAllMocks();
  server = startingRecord(10);
  vi.mocked(getCharacter).mockImplementation(async () => server);
  vi.mocked(patchVitals).mockImplementation(async (_id, diff) => serverPatch(diff));
  vi.mocked(saveCharacterData).mockImplementation(async (_id, revision, data) =>
    serverSave(revision, data),
  );
});

describe("sheet vitals through the diff endpoint", () => {
  it("damage from another source updates vitals without conflict", async () => {
    const opened = server;
    const player = playerClient();
    const local = { ...sheetOf(opened), identity: { ...sheetOf(opened).identity, player: "Ana" } };

    const master = createVitalsPatch(new QueryClient(), ID);
    master.apply({ pv: -4 }, MAX);
    await master.send();
    player.setQueryData(KEY, await getCharacter(ID));

    const shown = withVitalsFrom(local, sheetOf(player.getQueryData(KEY)));
    expect(shown.vitals.pv).toBe(6);
    expect(shown.identity.player).toBe("Ana");
    expect(server.revision).toBe(opened.revision);

    const mine = createVitalsPatch(player, ID);
    mine.apply({ pv: -1 }, MAX);
    await mine.send();
    expect(patchVitals).toHaveBeenLastCalledWith(ID, { pv: -1 });
    expect(sheetOf(server).vitals.pv).toBe(5);
    expect(shownPv(player)).toBe(5);
  });

  it("player with unsaved inventory edit does not get conflict after master damage", async () => {
    const opened = server;
    const player = playerClient();
    const mine = createVitalsPatch(player, ID);
    const item = {
      uid: "item-1",
      source: { kind: "free" as const },
      name: "Lanterna",
      slots: 1,
      quantity: 1,
      category: "0",
      notes: "",
      equipped: false,
    };
    const local = {
      ...sheetOf(opened),
      inventory: { ...sheetOf(opened).inventory, items: [item] },
    };

    const master = createVitalsPatch(new QueryClient(), ID);
    master.apply({ pv: -4 }, MAX);
    await master.send();
    mine.apply({ pv: -1 }, MAX);

    const saved = await saveCharacterData(ID, opened.revision, local);
    mine.receive(saved);

    expect(sheetOf(server).inventory.items.map((entry) => entry.name)).toEqual(["Lanterna"]);
    expect(sheetOf(server).vitals.pv).toBe(6);
    expect(shownPv(player)).toBe(5);

    await mine.send();
    expect(sheetOf(server).vitals.pv).toBe(5);
    expect(shownPv(player)).toBe(5);
  });

  it("heal above max is clamped to the max", async () => {
    server = startingRecord(9);
    const player = playerClient();
    const mine = createVitalsPatch(player, ID);

    mine.apply({ pv: 5 }, MAX);
    expect(shownPv(player)).toBe(10);
    mine.apply({ pv: 3 }, MAX);

    await mine.send();
    expect(patchVitals).toHaveBeenCalledTimes(1);
    expect(patchVitals).toHaveBeenCalledWith(ID, { pv: 1 });
    expect(shownPv(player)).toBe(10);
  });

  it("a push made while a save is on its way stays on screen when the answer arrives", async () => {
    const player = playerClient();
    const mine = createVitalsPatch(player, ID);
    const first = deferred<CharacterRecord>();
    vi.mocked(patchVitals).mockImplementationOnce(async (_id, diff) => {
      const answer = serverPatch(diff);
      return first.promise.then(() => answer);
    });

    mine.apply({ pv: -2 }, MAX);
    const sending = mine.send();
    mine.apply({ pv: -3 }, MAX);
    first.resolve(server);
    await sending;

    expect(shownPv(player)).toBe(5);
    await mine.send();
    expect(sheetOf(server).vitals.pv).toBe(5);
    expect(shownPv(player)).toBe(5);
  });

  it("a temp set after damage goes in its own request", async () => {
    const player = playerClient();
    const mine = createVitalsPatch(player, ID);

    mine.apply({ pv: -2 }, MAX);
    mine.apply({ tempPv: 4 }, MAX);
    await mine.send();

    expect(patchVitals).toHaveBeenNthCalledWith(1, ID, { pv: -2 });
    expect(patchVitals).toHaveBeenNthCalledWith(2, ID, { tempPv: 4 });
    expect(sheetOf(server).vitals.pv).toBe(8);
    expect(sheetOf(server).tempVitals.pv).toBe(4);
  });

  it("a refetch that lands before the push is sent does not drop it", async () => {
    const player = playerClient();
    const mine = createVitalsPatch(player, ID);

    mine.apply({ pv: -5 }, MAX);
    await player.fetchQuery({ queryKey: KEY, staleTime: 0 });
    mine.apply({ pv: 3 }, MAX);
    expect(shownPv(player)).toBe(8);

    await mine.send();
    expect(sheetOf(server).vitals.pv).toBe(8);
    expect(shownPv(player)).toBe(8);
  });

  it("a refetch older than the last answer does not undo it", async () => {
    const before = server;
    const player = playerClient();
    const mine = createVitalsPatch(player, ID);

    mine.apply({ pv: -4 }, MAX);
    await mine.send();
    player.setQueryData(KEY, before);
    mine.apply({ pv: 1 }, MAX);
    expect(shownPv(player)).toBe(7);

    await mine.send();
    expect(sheetOf(server).vitals.pv).toBe(7);
  });

  it("a failed save goes back to the sheet on the server", async () => {
    const player = playerClient();
    const mine = createVitalsPatch(player, ID);
    vi.mocked(patchVitals).mockRejectedValueOnce(new ApiError(500, "boom", "boom"));

    mine.apply({ pv: -3 }, MAX);
    expect(shownPv(player)).toBe(7);
    await mine.send();
    await vi.waitFor(() => expect(shownPv(player)).toBe(10));
  });
});
