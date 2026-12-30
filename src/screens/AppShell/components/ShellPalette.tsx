import { useNavigate } from "react-router";
import { CommandPalette } from "@/components/CommandPalette";
import { useCreatures, useTokenItems } from "@/hooks/archive/queries";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useCampaigns } from "@/hooks/campaigns/queries";
import {
  useCampaignCharacters,
  useCatalogEntries,
  useCharacters,
} from "@/hooks/characters/queries";
import { buildEntries } from "@/utils/archive/entries";
import type { NavNote } from "@/utils/shell/campaignNav";
import { shellCommands, type FoundCreature } from "@/utils/shell/shellCommands";

interface ShellPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notes: readonly NavNote[];
  campaignId: string | null;
}

function uniqueBy<T>(items: readonly T[], keyOf: (item: T) => string) {
  return [...new Map(items.map((item) => [keyOf(item), item])).values()];
}

function usePlaces(campaignId: string | null, open: boolean) {
  const mine = buildEntries(useTokenItems(open).data ?? [], useCreatures(open).data ?? []);
  const shared = useCampaignBestiary(campaignId, open).data;
  const party = useCampaignCharacters(open ? campaignId : null).data ?? [];
  const entries = useCatalogEntries(campaignId, open).data ?? [];
  const inCampaign = shared ? buildEntries(shared.tokens, shared.creatures) : [];
  const creatures: FoundCreature[] = [
    ...mine.map(({ key, name }) => ({ key, name })),
    ...inCampaign.map(({ key, name }) => ({ key, name, campaignId: campaignId ?? undefined })),
  ];
  return {
    creatures: uniqueBy(creatures, ({ key }) => key),
    party,
    entries,
  };
}

export function ShellPalette({ open, onOpenChange, notes, campaignId }: ShellPaletteProps) {
  const navigate = useNavigate();
  const campaigns = useCampaigns();
  const characters = useCharacters();
  const { creatures, party, entries } = usePlaces(campaignId, open);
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
