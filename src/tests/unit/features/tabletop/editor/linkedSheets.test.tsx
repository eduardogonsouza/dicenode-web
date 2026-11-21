import { QueryClient } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { patchVitals } from "@/api/characters";
import { TokenInspector, type TokenTab } from "@/components/tabletop/shell/panels/TokenInspector";
import { characterKeys } from "@/hooks/characters/queries";
import { withSheetVitals } from "@/hooks/characters/useVitalsPatch";
import { createLinkedVitals, linkedSheetQuery } from "@/hooks/tabletop/useLinkedSheets";
import { emptyCharacterData, normalizeCharacter } from "@/utils/characters/normalize";
import { applyVitalsDiff, type VitalsDiff } from "@/utils/characters/vitalsDiff";
import { applyDocumentCommand, createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { activeScene } from "@/utils/tabletop/model/document";
import { linkSheet } from "@/utils/tabletop/model/linkedVitals";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";
import type { CharacterRecord } from "@/types/character";
import type { LinkedSheets, SheetLinks, TokenOwner } from "@/types/editor";

vi.mock("sonner", () => ({ toast: vi.fn() }));
vi.mock("@/api/characters", () => ({ getCharacter: vi.fn(), patchVitals: vi.fn() }));
vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener: () => undefined });
});

const ID = "arthur";
const MAX = { pv: 10, pe: 4, san: 8, pd: 0 };

function recordWith(pv: number): CharacterRecord {
  const data = emptyCharacterData();
  return {
    id: ID,
    ownerId: "player",
    campaignId: "camp-1",
    name: "Arthur",
    playerName: null,
    system: "ordem-paranormal",
    imageAssetId: null,
    revision: 1,
    vitalsRevision: 1,
    data: { ...data, vitals: { ...data.vitals, pv } },
    notes: null,
    deletedAt: null,
    createdAt: "2026-11-20T00:00:00Z",
    updatedAt: "2026-11-20T00:00:00Z",
  };
}

let server: CharacterRecord;

beforeEach(() => {
  vi.mocked(patchVitals).mockReset();
  server = recordWith(10);
  vi.mocked(patchVitals).mockImplementation(async (_id: string, diff: VitalsDiff) => {
    server = {
      ...withSheetVitals(server, applyVitalsDiff(normalizeCharacter(server.data).data, diff)),
      vitalsRevision: server.vitalsRevision + 1,
    };
    return server;
  });
});

function seededClient() {
  const client = new QueryClient();
  client.setQueryData(characterKeys.one(ID), server);
  return client;
}

const pvOf = (client: QueryClient) =>
  normalizeCharacter(client.getQueryData<CharacterRecord>(characterKeys.one(ID))?.data).data.vitals
    .pv;

describe("linked token vitals", () => {
  it("applying damage to two linked tokens of the same sheet sends one merged diff", async () => {
    const client = seededClient();
    const vitals = createLinkedVitals(client);
    vitals.damage(
      [
        { characterId: ID, max: MAX },
        { characterId: ID, max: MAX },
      ],
      3,
    );
    expect(pvOf(client)).toBe(4);
    await vitals.sendAll();
    expect(patchVitals).toHaveBeenCalledTimes(1);
    expect(patchVitals).toHaveBeenCalledWith(ID, { pv: -6 });
  });

  it("undo sends the opposite diff", async () => {
    const client = seededClient();
    const vitals = createLinkedVitals(client);
    const undo = vitals.damage([{ characterId: ID, max: MAX }], 4);
    await vitals.sendAll();
    undo();
    expect(pvOf(client)).toBe(10);
    await vitals.sendAll();
    expect(patchVitals).toHaveBeenLastCalledWith(ID, { pv: 4 });
    expect(normalizeCharacter(server.data).data.vitals.pv).toBe(10);
  });

  it("undo after a refetch gives back only that damage", async () => {
    const client = seededClient();
    const vitals = createLinkedVitals(client);
    vitals.push(ID, { pv: -2 }, MAX);
    client.setQueryData(characterKeys.one(ID), server);
    const undo = vitals.damage([{ characterId: ID, max: MAX }], 3);
    expect(pvOf(client)).toBe(5);
    undo();
    await vitals.sendAll();
    expect(normalizeCharacter(server.data).data.vitals.pv).toBe(8);
  });

  it("refetches linked sheets every 4 s only while the tab is visible", () => {
    const query = linkedSheetQuery(ID);
    expect(query.queryKey).toEqual(characterKeys.one(ID));
    expect(query.refetchInterval).toBe(4000);
    expect(query.refetchIntervalInBackground).toBe(false);
  });

  it("linking a token clears its own vitals and text conditions in one edit", () => {
    const document = normalizeTabletopDocument({
      scenes: [
        {
          id: "a",
          name: "Cripta",
          tokens: [
            {
              id: "t1",
              name: "Arthur",
              x: 0,
              y: 0,
              hp: { current: 3, max: 9 },
              pe: { current: 1, max: 2 },
              conditions: ["Abalado"],
            },
          ],
        },
      ],
      activeSceneId: "a",
    });
    const command = createPatchTokenCommand(document, "a", "t1", linkSheet(ID));
    const [token] = activeScene(applyDocumentCommand(document, command!)).tokens;
    expect(token).toMatchObject({ characterId: ID });
    expect(token?.hp).toBeUndefined();
    expect(token?.pe).toBeUndefined();
    expect(token?.conditions).toBeUndefined();
  });
});

describe("inspector of a linked token", () => {
  const document = normalizeTabletopDocument({
    scenes: [{ id: "a", name: "Cripta", tokens: [{ id: "t1", name: "Arthur", x: 0, y: 0 }] }],
    activeSceneId: "a",
  });
  const scene = activeScene(document);
  const linkedToken = { ...scene.tokens[0]!, characterId: ID };

  const render = (sheets: LinkedSheets, tab: TokenTab = "sheet", owners?: TokenOwner[]) => {
    const links: SheetLinks = {
      sheets,
      catalog: EMPTY_CATALOG,
      vitals: { push: vi.fn(), damage: vi.fn(() => () => undefined) },
    };
    return renderToStaticMarkup(
      <MemoryRouter>
        <TokenInspector
          scene={scene}
          token={linkedToken}
          number={1}
          edit={vi.fn()}
          tab={tab}
          onTabChange={vi.fn()}
          onDeselect={vi.fn()}
          onAddToInitiative={vi.fn()}
          owners={owners}
          links={links}
        />
      </MemoryRouter>,
    );
  };

  it("max is read-only for linked tokens", () => {
    const data = normalizeCharacter(recordWith(7).data).data;
    const html = render(new Map([[ID, { name: "Arthur", data, max: MAX, revision: 1 }]]));
    expect(html).toContain("O que mudar aqui muda na ficha.");
    expect(html).toContain('aria-label="Pontos de vida atual"');
    expect(html).not.toContain('aria-label="Pontos de vida máximo"');
    expect(html).toContain('href="/fichas/arthur"');
  });

  it("the token tab shows the sheet owner instead of a player picker", () => {
    const data = normalizeCharacter(recordWith(7).data).data;
    const owners: TokenOwner[] = [
      { id: "u1", name: "Marina", sheets: [{ id: ID, name: "Arthur" }] },
    ];
    const html = render(
      new Map([[ID, { name: "Arthur", data, max: MAX, revision: 1 }]]),
      "settings",
      owners,
    );
    expect(html).toContain("Vem da ficha ligada a este token.");
    expect(html).toContain("Marina");
    expect(html).not.toContain(">Ninguém<");
  });

  it("shows Ficha indisponível and no zero while the sheet is not loaded", () => {
    for (const sheets of [new Map(), new Map([[ID, "unavailable" as const]])]) {
      const html = render(sheets);
      expect(html).toContain("Ficha indisponível");
      expect(html).not.toContain('aria-label="Pontos de vida atual"');
      expect(html).not.toContain("Dano");
    }
  });
});
