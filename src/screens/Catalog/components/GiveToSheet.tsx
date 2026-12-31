import { Menu } from "@base-ui/react/menu";
import { IconId } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getCharacter, patchVitals, saveCharacterData } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { buttonClass } from "@/components/Button";
import { MenuItem, MenuPopup } from "@/components/Menu";
import { toastUndo } from "@/components/Toaster";
import {
  refreshCharacters,
  useCampaignCharacters,
  useCatalogLoader,
  useCharacters,
} from "@/hooks/characters/queries";
import { giveEntry } from "@/utils/catalog/give";
import { isOrdem } from "@/utils/systems/systems";
import { normalizeCharacter } from "@/utils/characters/normalize";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import type { CatalogEntry } from "@/types/ordem";

const saveProblem = (agent: CharacterRecord, error: unknown) =>
  toast.error(
    describeError(error, {
      conflict: `A ficha de ${agent.name} mudou em outro lugar. Nada foi gravado; tente de novo.`,
    }),
  );

const undoProblem = (agent: CharacterRecord, error: unknown) =>
  toast.error(
    describeError(error, {
      conflict: `A ficha de ${agent.name} já mudou depois disso, então não dá para desfazer daqui.`,
    }),
  );

function useGive(entry: CatalogEntry) {
  const client = useQueryClient();
  const loadCatalog = useCatalogLoader();

  return useMutation({
    mutationFn: async (agent: CharacterRecord) => {
      const [record, catalog] = await Promise.all([
        getCharacter(agent.id),
        loadCatalog(agent.campaignId),
      ]);
      const { data, readOnly } = normalizeCharacter(record.data);
      const given = readOnly
        ? { ok: false as const, reason: "Esta ficha é de uma versão mais nova do site" }
        : giveEntry(data, entry, catalog);
      if (!given.ok) return given;
      if (entry.kind === "condition") {
        await patchVitals(agent.id, { addConditions: [entry.slug] });
        return {
          ok: true as const,
          undo: () => patchVitals(agent.id, { removeConditions: [entry.slug] }),
        };
      }
      const saved = await saveCharacterData(agent.id, record.revision, given.data);
      return { ok: true as const, undo: () => saveCharacterData(agent.id, saved.revision, data) };
    },
    onSuccess: (result, agent) => {
      if (!result.ok) {
        toast.error(`${agent.name}: ${result.reason}.`);
        return;
      }
      refreshCharacters(client);
      toastUndo(`${entry.name} foi para a ficha de ${agent.name}.`, () => {
        void result.undo().then(
          () => refreshCharacters(client),
          (error: unknown) => undoProblem(agent, error),
        );
      });
    },
    onError: (error, agent) => saveProblem(agent, error),
  });
}

export function GiveToSheet({
  entry,
  campaign,
}: {
  entry: CatalogEntry;
  campaign: Campaign | null;
}) {
  const own = useCharacters();
  const ofCampaign = useCampaignCharacters(campaign?.role === "master" ? campaign.id : null);
  const give = useGive(entry);
  const agents = new Map(
    [...(own.data ?? []), ...(ofCampaign.data ?? [])]
      .filter(({ system }) => isOrdem(system))
      .filter(({ campaignId }) => !entry.campaignId || campaignId === entry.campaignId)
      .map((agent) => [agent.id, agent]),
  );
  if (agents.size === 0) return null;

  return (
    <Menu.Root>
      <Menu.Trigger className={buttonClass("primary")} disabled={give.isPending}>
        <IconId aria-hidden="true" />
        {give.isPending ? "Gravando…" : "Pôr numa ficha"}
      </Menu.Trigger>
      <MenuPopup>
        {[...agents.values()].map((agent) => (
          <MenuItem key={agent.id} onClick={() => give.mutate(agent)}>
            {agent.name}
          </MenuItem>
        ))}
      </MenuPopup>
    </Menu.Root>
  );
}
