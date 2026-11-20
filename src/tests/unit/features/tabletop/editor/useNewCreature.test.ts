import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { createCampaignEntry } from "@/api/campaignBestiary";
import { createNewCreature } from "@/hooks/tabletop/useNewCreature";
import { createEditorStore } from "@/utils/tabletop/editor/store";
import { removeEntities } from "@/utils/tabletop/model/entities";
import { placeToken } from "@/utils/tabletop/model/operations";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { dismiss: vi.fn() }) }));
vi.mock("@/api/campaignBestiary", () => ({ createCampaignEntry: vi.fn() }));
vi.mock("@/api/client", () => ({ apiFetch: vi.fn() }));

const SCENE_ID = "scene-1";
const created = vi.mocked(createCampaignEntry);
const toasted = vi.mocked(toast);
const MISCLICK_WINDOW_MS = 15_000;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

const copyOf = (creatureId: string, tokenItemId: string, name: string) =>
  ({
    creature: {
      id: creatureId,
      name,
      system: "ordem",
      imageAssetId: null,
      data: {},
      notes: null,
      campaignId: "camp-1",
      sourceId: null,
    },
    token: {
      id: tokenItemId,
      name,
      color: "#e9e3cf",
      frame: "circle",
      opacity: 1,
      defaultSize: 80,
      rotation: 0,
      mirrorX: false,
      mirrorY: false,
      showLabel: false,
      imageAssetId: null,
      variantAssetIds: [],
    },
  }) as unknown as Awaited<ReturnType<typeof createCampaignEntry>>;

function setup(knownNames: string[] = []) {
  const store = createEditorStore(
    normalizeTabletopDocument({ title: "Porão", scenes: [{ id: SCENE_ID, name: "Cena 1" }] }),
    () => undefined,
  );
  const onBestiaryChanged = vi.fn();
  const removeCreature = vi.fn().mockResolvedValue(undefined);
  const flow = createNewCreature({
    campaignId: "camp-1",
    tabletopId: "table-1",
    tabletopName: "Porão",
    store,
    knownNames: () => knownNames,
    onBestiaryChanged,
    removeCreature,
  });
  const place = (tokenId: string) => {
    store.execute(
      placeToken(
        store.getSnapshot().document,
        SCENE_ID,
        { x: 100, y: 100 },
        "#ffffff",
        tokenId,
        flow.tokenInit(),
      ),
    );
    flow.onTokenPlaced(tokenId);
  };
  const token = (tokenId: string) =>
    store.getSnapshot().document.scenes[0]?.tokens.find((entry) => entry.id === tokenId);
  const remove = (tokenId: string) =>
    store.execute(
      removeEntities(store.getSnapshot().document, SCENE_ID, [{ kind: "token", id: tokenId }]),
    );
  return { store, flow, place, token, remove, removeCreature, onBestiaryChanged };
}

const settle = () => vi.advanceTimersByTimeAsync(0);

describe("useNewCreature", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    created.mockReset();
    toasted.mockReset();
    toasted.mockReturnValue("toast-1");
    vi.mocked(toast.dismiss).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sets creatureId and libraryId on the token when the request succeeds", async () => {
    const response = deferred<Awaited<ReturnType<typeof createCampaignEntry>>>();
    created.mockReturnValue(response.promise);
    const { store, place, token, onBestiaryChanged } = setup(["Criatura 1"]);

    place("token-a");

    expect(token("token-a")).toMatchObject({
      name: "Criatura 2",
      hp: { current: 20, max: 20 },
    });
    expect(token("token-a")?.creatureId).toBeUndefined();
    expect(created).toHaveBeenCalledWith("camp-1", "creatures", {
      name: "Criatura 2",
      data: { pv: 20, origin: { tabletopId: "table-1", tabletopName: "Porão" } },
    });

    response.resolve(copyOf("creature-9", "item-9", "Criatura 2"));
    await settle();

    expect(token("token-a")).toMatchObject({
      creatureId: "creature-9",
      libraryId: "account:item-9",
    });
    expect(store.getSnapshot().document.tokenLibrary).toEqual([
      expect.objectContaining({ id: "account:item-9", creatureId: "creature-9" }),
    ]);
    expect(onBestiaryChanged).toHaveBeenCalled();
    expect(toasted).toHaveBeenCalledWith(
      "Criatura 2 foi para o bestiário da campanha.",
      expect.objectContaining({ action: expect.objectContaining({ label: "Abrir" }) }),
    );

    store.undo();
    expect(token("token-a")).toBeUndefined();
  });

  it("keeps the token without creatureId when the request fails and shows a retry toast", async () => {
    created.mockRejectedValueOnce(new Error("offline"));
    const { place, token } = setup();

    place("token-a");
    await settle();

    expect(token("token-a")).toMatchObject({ name: "Criatura 1" });
    expect(token("token-a")?.creatureId).toBeUndefined();
    const [message, options] = toasted.mock.calls[0] ?? [];
    expect(message).toBe("Criatura 1 não foi para o bestiário da campanha.");
    const action = (options as { action: { label: string; onClick: () => void } }).action;
    expect(action.label).toBe("Tentar de novo");

    created.mockResolvedValueOnce(copyOf("creature-1", "item-1", "Criatura 1"));
    action.onClick();
    await settle();

    expect(created).toHaveBeenCalledTimes(2);
    expect(token("token-a")).toMatchObject({ creatureId: "creature-1" });
  });

  it("two quick placements get Criatura 3 and Criatura 4", async () => {
    created.mockReturnValue(new Promise(() => undefined));
    const { place, token } = setup(["Criatura 1", "Criatura 2", "Aparição"]);

    place("token-a");
    place("token-b");

    expect(token("token-a")?.name).toBe("Criatura 3");
    expect(token("token-b")?.name).toBe("Criatura 4");
    expect(created.mock.calls.map(([, , entry]) => entry.name)).toEqual([
      "Criatura 3",
      "Criatura 4",
    ]);
  });

  describe("misclick", () => {
    it("deleting the token within 15 seconds dismisses the toast and deletes the creature", async () => {
      created.mockResolvedValue(copyOf("creature-9", "item-9", "Criatura 1"));
      const { store, place, remove, removeCreature } = setup();

      place("token-a");
      await settle();
      await vi.advanceTimersByTimeAsync(MISCLICK_WINDOW_MS - 1000);
      remove("token-a");
      await settle();

      expect(toast.dismiss).toHaveBeenCalledWith("toast-1");
      expect(removeCreature).toHaveBeenCalledWith("creature-9", "item-9");
      expect(store.getSnapshot().document.tokenLibrary).toEqual([]);
    });

    it("undoing the placement counts as deleting the token", async () => {
      created.mockResolvedValue(copyOf("creature-9", "item-9", "Criatura 1"));
      const { store, place, removeCreature } = setup();

      place("token-a");
      await settle();
      store.undo();
      await settle();

      expect(removeCreature).toHaveBeenCalledWith("creature-9", "item-9");
    });

    it("deleting the token after 15 seconds keeps the creature", async () => {
      created.mockResolvedValue(copyOf("creature-9", "item-9", "Criatura 1"));
      const { place, remove, removeCreature } = setup();

      place("token-a");
      await settle();
      await vi.advanceTimersByTimeAsync(MISCLICK_WINDOW_MS + 1);
      remove("token-a");
      await settle();

      expect(toast.dismiss).not.toHaveBeenCalled();
      expect(removeCreature).not.toHaveBeenCalled();
    });

    it("keeps the creature while another token still uses it", async () => {
      created.mockResolvedValue(copyOf("creature-9", "item-9", "Criatura 1"));
      const { store, place, remove, removeCreature } = setup();

      place("token-a");
      await settle();
      store.execute(
        placeToken(
          store.getSnapshot().document,
          SCENE_ID,
          { x: 200, y: 200 },
          "#ffffff",
          "token-b",
          { creatureId: "creature-9" },
        ),
      );
      remove("token-a");
      await settle();

      expect(removeCreature).not.toHaveBeenCalled();
    });

    it("deleting the token before the answer deletes the creature without a toast or link", async () => {
      const response = deferred<Awaited<ReturnType<typeof createCampaignEntry>>>();
      created.mockReturnValue(response.promise);
      const { store, place, remove, removeCreature } = setup();

      place("token-a");
      remove("token-a");
      response.resolve(copyOf("creature-9", "item-9", "Criatura 1"));
      await settle();

      expect(removeCreature).toHaveBeenCalledWith("creature-9", "item-9");
      expect(toasted).not.toHaveBeenCalled();
      expect(store.getSnapshot().document.tokenLibrary).toEqual([]);
    });
  });
});
