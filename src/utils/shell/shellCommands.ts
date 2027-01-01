import type { PaletteCommand } from "@/components/CommandPalette";
import { entryPath } from "@/utils/archive/entries";
import { withCampaign } from "@/utils/campaigns/scope";
import type { KindSpec } from "@/utils/catalog/kinds";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import type { CatalogEntry } from "@/types/ordem";
import type { NavNote } from "./campaignNav";

export interface FoundCreature {
  key: string;
  name: string;
  campaignId?: string;
}

interface ShellCommandsInput {
  notes: readonly NavNote[];
  campaigns: readonly Campaign[];
  agents: readonly Pick<CharacterRecord, "id" | "name">[];
  creatures: readonly FoundCreature[];
  entries: readonly Pick<CatalogEntry, "kind" | "slug" | "name" | "campaignId">[];
  kinds: readonly Pick<KindSpec, "kind" | "path">[];
  navigate: (to: string) => void;
}

export function shellCommands({
  notes,
  campaigns,
  agents,
  creatures,
  entries,
  kinds,
  navigate,
}: ShellCommandsInput): PaletteCommand[] {
  const command = (group: string, label: string, to: string): PaletteCommand => ({
    id: `${group}:${to}`,
    group,
    label,
    run: () => navigate(to),
  });
  const masters =
    notes.some(({ key }) => key === "bestiario") || campaigns.some(({ role }) => role === "master");
  const catalogNote = notes.find(({ key }) => key === "catalogo");
  const catalogSearch = catalogNote?.to.split("?")[1];
  const entryCommands = (catalogNote ? entries : []).flatMap((entry) => {
    const path = kinds.find(({ kind }) => kind === entry.kind)?.path;
    if (!path) return [];
    const to = `/catalogo/${path}/${entry.slug}`;
    return [command("Catálogo", entry.name, catalogSearch ? `${to}?${catalogSearch}` : to)];
  });
  return [
    ...notes.map(({ label, to }) => command("Página", label, to)),
    ...campaigns.map(({ id, name }) => command("Campanha", name, `/campanhas/${id}`)),
    ...agents.map(({ id, name }) => command("Agente", name, `/fichas/${id}`)),
    ...(masters
      ? creatures.map(({ key, name, campaignId }) =>
          command("Criatura", name, withCampaign(entryPath(key), campaignId ?? null)),
        )
      : []),
    ...entryCommands,
  ];
}
