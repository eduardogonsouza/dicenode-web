import { ResourceReadings } from "@/screens/Characters/components/ResourceReadings";
import { BrowseCard, BrowseCards, type BrowseFact } from "@/components/BrowseCard";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useThumbnailUrls } from "@/hooks/archive/queries";
import { campaignResource, withCampaignResource } from "@/utils/campaigns/resource";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { shownVitals, VITALS } from "@/utils/characters/sheet";
import type { BrowseView } from "@/types/browse";
import type { CharacterRecord } from "@/types/character";
import type { Campaign } from "@/types/campaigns";
import { AgentCardActions } from "./AgentCardActions";
interface AgentCardProps {
  record: CharacterRecord;
  view: BrowseView;
  campaignName: string | undefined;
  campaigns: Campaign[];
  myId: string;
}
function AgentCard({ record, view, campaignName, campaigns, myId }: AgentCardProps) {
  const data = withCampaignResource(
    normalizeCharacter(record.data).data,
    campaignResource(campaigns, record.campaignId),
  );
  const urls = useThumbnailUrls([record.imageAssetId]);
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
      nameTo={`/fichas/${record.id}`}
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
        {
          label: "Jogador",
          value: record.playerName || "Sem jogador",
        },
        campaign,
        {
          label: "NEX",
          value: data.progression.nex + "%",
        },
        ...(data.klass ? [klass] : []),
        ...(data.origin
          ? [
              {
                label: "Origem",
                value: data.origin.label,
              },
            ]
          : []),
      ]}
      note={<ResourceReadings data={data} keys={shownVitals(data)} specs={VITALS} />}
      seal={`NEX ${data.progression.nex}%`}
      badge={record.deliveredUnseen ? "Nova" : record.ownerId === myId ? "Minha ficha" : undefined}
      gridFacts={[
        {
          label: "Jogador",
          value: record.playerName || "Sem jogador",
        },
        campaign,
        ...(data.klass ? [klass] : []),
      ]}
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
