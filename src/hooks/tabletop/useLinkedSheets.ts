import { useQueries, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { getCharacter } from "@/api/characters";
import { useCampaignResource } from "@/hooks/campaigns/queries";
import { characterKeys, useOrdemCatalog } from "@/hooks/characters/queries";
import { createVitalsPatch, useBatchedSend } from "@/hooks/characters/useVitalsPatch";
import { withCampaignResource, type CampaignResource } from "@/utils/campaigns/resource";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals } from "@/utils/characters/sheet";
import { undoDiff } from "@/utils/tabletop/model/linkedVitals";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import type { CharacterData, CharacterRecord, CharacterVitals } from "@/types/character";
import type {
  LinkedSheet,
  LinkedSheets,
  LinkedTarget,
  LinkedVitals,
  SheetLinks,
} from "@/types/editor";
import type { OrdemCatalog } from "@/types/ordem";

const LINKED_REFETCH_MS = 4000;

type VitalsPatch = ReturnType<typeof createVitalsPatch>;

export function linkedSheetQuery(characterId: string) {
  return {
    queryKey: characterKeys.one(characterId),
    queryFn: () => getCharacter(characterId),
    refetchInterval: LINKED_REFETCH_MS,
    refetchIntervalInBackground: false,
  };
}

function linkedSheetOf(
  record: CharacterRecord,
  catalog: OrdemCatalog,
  resource: CampaignResource,
): LinkedSheet | "unavailable" {
  const { data: stored, readOnly } = normalizeCharacter(record.data);
  const data = withCampaignResource(stored, resource);
  return readOnly
    ? "unavailable"
    : {
        name: record.name,
        player: record.playerName,
        data,
        max: maxVitals(data, catalog),
        revision: record.vitalsRevision,
      };
}

export function useLinkedSheets(
  characterIds: readonly string[],
  campaignId: string | null,
): LinkedSheets {
  const { catalog } = useOrdemCatalog(campaignId);
  const { resource, isLoading } = useCampaignResource(campaignId);
  const results = useQueries({
    queries: characterIds.map(linkedSheetQuery),
    combine: (queries) =>
      queries.map((query, index) => ({
        id: characterIds[index] ?? "",
        record: query.data,
        failed: query.isError,
      })),
  });
  return useMemo(
    () =>
      new Map(
        results.flatMap(({ id, record, failed }) => {
          if (isLoading) {
            return [];
          }
          if (record) {
            const chosen = record.campaignId === campaignId ? resource : null;
            return [[id, linkedSheetOf(record, catalog, chosen)] as const];
          }
          return failed ? [[id, "unavailable"] as const] : [];
        }),
      ),
    [results, catalog, campaignId, resource, isLoading],
  );
}

export function createLinkedVitals(client: QueryClient) {
  const patches = new Map<string, VitalsPatch>();

  const patchOf = (characterId: string) => {
    const known = patches.get(characterId);
    if (known) {
      return known;
    }
    const created = createVitalsPatch(client, characterId);
    patches.set(characterId, created);
    return created;
  };

  const sheetData = (characterId: string) => patchOf(characterId).current();

  const push = (characterId: string, diff: VitalsDiff, max: CharacterVitals | null) =>
    patchOf(characterId).apply(diff, max);

  const damage = (targets: readonly LinkedTarget[], amount: number) => {
    const before = new Map<string, { data: CharacterData; max: CharacterVitals | null }>();
    for (const { characterId, max } of targets) {
      const data = sheetData(characterId);
      if (!data) {
        continue;
      }
      if (!before.has(characterId)) {
        before.set(characterId, { data, max });
      }
      push(characterId, { pv: -amount }, max);
    }
    const undos = [...before].map(([characterId, { data, max }]) => {
      const after = sheetData(characterId);
      return { characterId, max, diff: after ? undoDiff(data, after) : {} };
    });
    return () => undos.forEach(({ characterId, diff, max }) => push(characterId, diff, max));
  };

  const sendAll = () => Promise.all([...patches.values()].map((patch) => patch.send()));

  return { push, damage, sendAll };
}

function useLinkedVitals(sheets: LinkedSheets): LinkedVitals {
  const client = useQueryClient();
  const writer = useMemo(() => createLinkedVitals(client), [client]);
  const queue = useBatchedSend(writer.sendAll);

  return useMemo(() => {
    const maxOf = (characterId: string) => {
      const sheet = sheets.get(characterId);
      return sheet && sheet !== "unavailable" ? sheet.max : null;
    };
    return {
      push: (characterId, diff) => {
        writer.push(characterId, diff, maxOf(characterId));
        queue();
      },
      damage: (characterIds, amount) => {
        const undo = writer.damage(
          characterIds.map((characterId) => ({ characterId, max: maxOf(characterId) })),
          amount,
        );
        queue();
        return () => {
          undo();
          queue();
        };
      },
    };
  }, [writer, queue, sheets]);
}

export function useSheetLinks(
  characterIds: readonly string[],
  campaignId: string | null,
): SheetLinks {
  const sheets = useLinkedSheets(characterIds, campaignId);
  const { catalog } = useOrdemCatalog(campaignId);
  const { resource } = useCampaignResource(campaignId);
  const vitals = useLinkedVitals(sheets);
  return useMemo(
    () => ({ sheets, catalog, resource, vitals }),
    [sheets, catalog, resource, vitals],
  );
}
