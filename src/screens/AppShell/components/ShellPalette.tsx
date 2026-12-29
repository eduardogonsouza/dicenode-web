import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { CommandPalette } from "@/components/CommandPalette";
import { archiveKeys } from "@/hooks/archive/queries";
import { useCampaigns } from "@/hooks/campaigns/queries";
import { characterKeys, useCharacters } from "@/hooks/characters/queries";
import { buildEntries } from "@/utils/archive/entries";
import type { NavNote } from "@/utils/shell/campaignNav";
import { shellCommands, type FoundCreature } from "@/utils/shell/shellCommands";
import type { CampaignBestiary, Creature, TokenItem } from "@/types/archive";
import type { CharacterRecord } from "@/types/character";
import type { CatalogEntry } from "@/types/ordem";

interface ShellPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notes: readonly NavNote[];
  campaignId: string | null;
}

function uniqueBy<T>(items: readonly T[], keyOf: (item: T) => string) {
  return [...new Map(items.map((item) => [keyOf(item), item])).values()];
}

function useCachedPlaces(campaignId: string | null) {
  const client = useQueryClient();
  const mine = buildEntries(
    client.getQueryData<TokenItem[]>(archiveKeys.tokens) ?? [],
    client.getQueryData<Creature[]>(archiveKeys.creatures) ?? [],
  );
  const shared =
    campaignId === null
      ? undefined
      : client.getQueryData<CampaignBestiary>(archiveKeys.campaign(campaignId));
  const inCampaign = shared ? buildEntries(shared.tokens, shared.creatures) : [];
  const creatures: FoundCreature[] = [
    ...mine.map(({ key, name }) => ({ key, name })),
    ...inCampaign.map(({ key, name }) => ({ key, name, campaignId: campaignId ?? undefined })),
  ];
  return {
    creatures: uniqueBy(creatures, ({ key }) => key),
    party:
      client.getQueryData<CharacterRecord[]>(characterKeys.campaign(campaignId)) ??
      ([] as CharacterRecord[]),
    entries: client.getQueryData<CatalogEntry[]>(characterKeys.catalog(campaignId)) ?? [],
  };
}

export function ShellPalette({ open, onOpenChange, notes, campaignId }: ShellPaletteProps) {
  const navigate = useNavigate();
  const campaigns = useCampaigns();
  const characters = useCharacters();
  const { creatures, party, entries } = useCachedPlaces(campaignId);
  return (
    <CommandPalette
      open={open}
      onOpenChange={onOpenChange}
      label="Buscar em tudo"
      placeholder="Página, campanha, agente, criatura ou regra…"
      commands={shellCommands({
        notes,
        campaigns: campaigns.data ?? [],
        agents: uniqueBy([...(characters.data ?? []), ...party], ({ id }) => id),
        creatures,
        entries,
        navigate: (to) => void navigate(to),
      })}
    />
  );
}
