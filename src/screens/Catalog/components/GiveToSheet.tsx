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
import { useCampaigns } from "@/hooks/campaigns/queries";
import { addedConditions, giveToSheet } from "@/utils/catalog/giveToSheet";
import { canReceive, fitsEntry } from "@/utils/systems/receive";
import { systemOf, type SystemSlug } from "@/utils/systems/systems";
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

function useGive(entry: CatalogEntry, system: SystemSlug) {
  const client = useQueryClient();
  const loadCatalog = useCatalogLoader();

  return useMutation({
    mutationFn: async (agent: CharacterRecord) => {
      const record = await getCharacter(agent.id);
      const { before, received } = await giveToSheet({ record, entry, from: system, loadCatalog });
      if (!received.ok) return received;
      const conditions = addedConditions(before, received.data);
      if (conditions.length > 0) {
        await patchVitals(agent.id, { addConditions: conditions });
        return {
          ok: true as const,
          undo: () => patchVitals(agent.id, { removeConditions: conditions }),
        };
      }
      const saved = await saveCharacterData(agent.id, record.revision, received.data);
      return { ok: true as const, undo: () => saveCharacterData(agent.id, saved.revision, before) };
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
  system,
  campaign,
}: {
  entry: CatalogEntry;
  system: SystemSlug;
  campaign: Campaign | null;
}) {
  const own = useCharacters();
  const ofCampaign = useCampaignCharacters(campaign?.role === "master" ? campaign.id : null);
  const campaigns = useCampaigns();
  const give = useGive(entry, system);
  const systemOfCampaign = (id: string) => campaigns.data?.find((item) => item.id === id)?.system;
  const fits = (agent: CharacterRecord) => {
    const own = systemOf(agent.system)?.slug;
    return (
      own !== undefined &&
      canReceive(own, entry.kind) &&
      fitsEntry(agent, entry, system, systemOfCampaign)
    );
  };
  const agents = new Map(
    [...(own.data ?? []), ...(ofCampaign.data ?? [])]
      .filter(fits)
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
