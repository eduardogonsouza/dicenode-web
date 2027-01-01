import { useNavigate } from "react-router";
import { CommandPalette } from "@/components/CommandPalette";
import { useCreatures, useTokenItems } from "@/hooks/archive/queries";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useHomebrewEntries } from "@/hooks/campaigns/homebrew/queries";
import { useCampaigns } from "@/hooks/campaigns/queries";
import {
  useCampaignCharacters,
  useCatalogEntries,
  useCharacters,
} from "@/hooks/characters/queries";
import { buildEntries } from "@/utils/archive/entries";
import { CATALOGS, type CatalogSystem } from "@/utils/catalog/systems";
import type { NavNote } from "@/utils/shell/campaignNav";
import { shellCommands, type FoundCreature } from "@/utils/shell/shellCommands";
import { DEFAULT_SYSTEM, systemOf } from "@/utils/systems/systems";

interface ShellPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notes: readonly NavNote[];
  campaignId: string | null;
}

function uniqueBy<T>(items: readonly T[], keyOf: (item: T) => string) {
  return [...new Map(items.map((item) => [keyOf(item), item])).values()];
}

function usePlaces(campaignId: string | null, open: boolean, catalog: CatalogSystem) {
  const mine = buildEntries(useTokenItems(open).data ?? [], useCreatures(open).data ?? []);
  const shared = useCampaignBestiary(campaignId, open).data;
  const party = useCampaignCharacters(open ? campaignId : null).data ?? [];
  const together = useCatalogEntries(campaignId, open && !catalog.oneKindAtATime);
  const own = useHomebrewEntries(campaignId, open && catalog.oneKindAtATime);
  const entries = (catalog.oneKindAtATime ? own : together).data ?? [];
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
  const system = campaigns.data?.find(({ id }) => id === campaignId)?.system ?? DEFAULT_SYSTEM;
  const catalog = CATALOGS[systemOf(system)?.slug ?? DEFAULT_SYSTEM];
  const { creatures, party, entries } = usePlaces(campaignId, open, catalog);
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
        kinds: catalog.kinds(true),
        navigate: (to) => void navigate(to),
      })}
    />
  );
}
