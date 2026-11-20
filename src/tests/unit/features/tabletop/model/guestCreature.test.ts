import { describe, expect, it, vi } from "vitest";
import { createGuestCreature } from "@/hooks/tabletop/useNewCreature";
import { createEditorStore } from "@/utils/tabletop/editor/store";
import { placeToken } from "@/utils/tabletop/model/operations";
import { normalizeTabletopDocument, tokenLibraryItem } from "@/utils/tabletop/model/schema";

vi.mock("sonner", () => ({ toast: vi.fn() }));
vi.mock("@/api/campaignBestiary", () => ({ createCampaignEntry: vi.fn() }));
vi.mock("@/api/client", () => ({ apiFetch: vi.fn() }));

const SCENE_ID = "scene-1";

function setup(tokenLibrary: unknown[] = []) {
  const store = createEditorStore(
    normalizeTabletopDocument({ scenes: [{ id: SCENE_ID, name: "Cena 1" }], tokenLibrary }),
    () => undefined,
  );
  const flow = createGuestCreature(store);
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
  const document = () => store.getSnapshot().document;
  const token = (tokenId: string) => document().scenes[0]?.tokens.find((t) => t.id === tokenId);
  return { place, document, token };
}

describe("guest quick-table creature", () => {
  it("guest placement adds a createdOnTable library item and links the token", () => {
    const { place, document, token } = setup();

    place("token-a");

    const [item] = document().tokenLibrary;
    expect(item).toMatchObject({ name: "Criatura 1", createdOnTable: true });
    expect(token("token-a")).toMatchObject({
      name: "Criatura 1",
      libraryId: item?.id,
      hp: { current: 20, max: 20 },
    });
    expect(token("token-a")?.creatureId).toBeUndefined();
  });

  it("numbers across the existing library items", () => {
    const { place, token } = setup([
      { id: "lib-1", name: "Criatura 4" },
      { id: "lib-2", name: "Aparição" },
    ]);

    place("token-a");
    place("token-b");

    expect(token("token-a")?.name).toBe("Criatura 5");
    expect(token("token-b")?.name).toBe("Criatura 6");
  });

  it("keeps createdOnTable through the schema roundtrip and defaults it to false", () => {
    const marked = tokenLibraryItem.parse({ name: "Criatura 1", createdOnTable: true });
    expect(tokenLibraryItem.parse(JSON.parse(JSON.stringify(marked))).createdOnTable).toBe(true);
    expect(tokenLibraryItem.parse({ name: "Goblin" }).createdOnTable).toBe(false);
  });
});
