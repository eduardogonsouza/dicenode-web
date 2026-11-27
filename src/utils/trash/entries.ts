import { normalizeCharacter } from "@/utils/characters/normalize";
import type { Campaign, Tabletop } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";

export const TRASH_DAYS = 30;
const DAY_MS = 86_400_000;
const SOON_DAYS = 7;

export type TrashKind = "campaign" | "tabletop" | "character";

export type TrashBlock =
  | { reason: "campaign-trashed"; campaignId: string }
  | { reason: "campaign-busy"; campaignName: string };

export interface TrashEntry {
  kind: TrashKind;
  id: string;
  name: string;
  detail: string;
  daysLeft: number;
  soon: boolean;
  block: TrashBlock | null;
}

interface TrashInput {
  campaigns: readonly Campaign[];
  tabletops: readonly Tabletop[];
  characters: readonly CharacterRecord[];
  activeCampaigns: readonly Campaign[];
  now: number;
}

export function daysLeft(deletedAt: string | null, now: number): number {
  const deleted = deletedAt ? Date.parse(deletedAt) : Number.NaN;
  if (Number.isNaN(deleted)) return 0;
  return Math.max(0, Math.ceil((deleted + TRASH_DAYS * DAY_MS - now) / DAY_MS));
}

function characterDetail(record: CharacterRecord, campaignName: string | undefined) {
  const { data } = normalizeCharacter(record.data);
  return [data.klass?.label ?? "Sem classe", `NEX ${data.progression.nex}%`, campaignName]
    .filter(Boolean)
    .join(" · ");
}

function tabletopBlock(
  tabletop: Tabletop,
  trashed: ReadonlySet<string>,
  active: ReadonlyMap<string, Campaign>,
): TrashBlock | null {
  if (trashed.has(tabletop.campaignId)) {
    return { reason: "campaign-trashed", campaignId: tabletop.campaignId };
  }
  const owner = active.get(tabletop.campaignId);
  return owner?.tabletopId ? { reason: "campaign-busy", campaignName: owner.name } : null;
}

export function trashEntries({
  campaigns,
  tabletops,
  characters,
  activeCampaigns,
  now,
}: TrashInput): TrashEntry[] {
  const active = new Map(activeCampaigns.map((campaign) => [campaign.id, campaign]));
  const names = new Map([...campaigns, ...activeCampaigns].map((c) => [c.id, c.name]));
  const trashed = new Set(campaigns.map((campaign) => campaign.id));
  const entry = (
    kind: TrashKind,
    item: { id: string; name: string; deletedAt: string | null },
    detail: string,
    block: TrashBlock | null = null,
  ): TrashEntry => {
    const left = daysLeft(item.deletedAt, now);
    return {
      kind,
      id: item.id,
      name: item.name,
      detail,
      daysLeft: left,
      soon: left <= SOON_DAYS,
      block,
    };
  };

  return [
    ...campaigns.map((campaign) =>
      entry("campaign", campaign, campaign.role === "master" ? "Você mestrava" : "Você jogava"),
    ),
    ...tabletops.map((tabletop) => {
      const name = names.get(tabletop.campaignId);
      return entry(
        "tabletop",
        tabletop,
        name ? `Campanha ${name}` : "Sem campanha",
        tabletopBlock(tabletop, trashed, active),
      );
    }),
    ...characters.map((record) =>
      entry(
        "character",
        record,
        characterDetail(record, record.campaignId ? names.get(record.campaignId) : undefined),
      ),
    ),
  ].sort(
    (left, right) => left.daysLeft - right.daysLeft || left.name.localeCompare(right.name, "pt-BR"),
  );
}
