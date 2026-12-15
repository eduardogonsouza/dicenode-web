import { BrowseCard, BrowseCards, type BrowseFact, type BrowseStat } from "@/components/BrowseCard";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useThumbnailUrls } from "@/hooks/archive/queries";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals, shownVitals, VITALS } from "@/utils/characters/sheet";
import { formatRelative } from "@/utils/format";
import type { BrowseView } from "@/types/browse";
import type { CharacterData, CharacterRecord, CharacterVitals } from "@/types/character";
import type { Campaign } from "@/types/campaigns";
import { AgentCardActions } from "./AgentCardActions";

interface AgentCardProps {
  record: CharacterRecord;
  view: BrowseView;
  campaignName: string | undefined;
  campaigns: Campaign[];
  myId: string;
}

function vitalStats(data: CharacterData, max: CharacterVitals | null): BrowseStat[] {
  if (!max) return [];
  return shownVitals(data).map((key) => ({
    label: VITALS.find((vital) => vital.key === key)?.label ?? key,
    value: data.vitals[key],
    max: max[key],
  }));
}

function AgentCard({ record, view, campaignName, campaigns, myId }: AgentCardProps) {
  const { data } = normalizeCharacter(record.data);
  const urls = useThumbnailUrls([record.imageAssetId]);
  const { catalog } = useOrdemCatalog(record.campaignId);
  const klass: BrowseFact = {
    label: "Classe",
    value: data.klass?.label ?? "Sem classe",
    dim: !data.klass,
  };
  const campaign: BrowseFact = {
    label: "Campanha",
    value: campaignName ?? "Sem campanha",
    dim: !campaignName,
  };
  const masterCampaigns = campaigns.filter(
    ({ id, role }) => role === "master" && (!record.campaignId || id === record.campaignId),
  );
  return (
    <BrowseCard
      view={view}
      name={record.name}
      actions={
        <AgentCardActions
          record={record}
          campaigns={record.ownerId === myId ? masterCampaigns : []}
          canArchive={
            record.ownerId === myId || Boolean(record.campaignId && masterCampaigns.length)
          }
          view={view}
        />
      }
      imageUrl={record.imageAssetId ? urls.get(record.imageAssetId) : undefined}
      facts={[
        klass,
        { label: "Origem", value: data.origin?.label ?? "Sem origem", dim: !data.origin },
        { label: "NEX", value: `${data.progression.nex}%` },
        campaign,
        {
          label: "Jogador",
          value: record.playerName || "Sem jogador",
          dim: !record.playerName,
        },
      ]}
      stats={vitalStats(data, maxVitals(data, catalog))}
      note={`Editado ${formatRelative(record.updatedAt)}`}
      seal={`NEX ${data.progression.nex}%`}
      badge={record.deliveredUnseen ? "Nova" : undefined}
      gridFacts={[klass, campaign]}
    />
  );
}

interface AgentCardsProps {
  records: CharacterRecord[];
  view: BrowseView;
  campaignNameOf: (record: CharacterRecord) => string | undefined;
  campaigns: Campaign[];
  myId: string;
}

export function AgentCards({ records, view, campaignNameOf, campaigns, myId }: AgentCardsProps) {
  return (
    <BrowseCards view={view}>
      {records.map((record) => (
        <li key={record.id}>
          <AssetScope campaignId={record.campaignId}>
            <AgentCard
              record={record}
              view={view}
              campaignName={campaignNameOf(record)}
              campaigns={campaigns}
              myId={myId}
            />
          </AssetScope>
        </li>
      ))}
    </BrowseCards>
  );
}
