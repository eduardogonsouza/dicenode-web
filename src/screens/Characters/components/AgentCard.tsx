import {
  BrowseCard,
  BrowseCards,
  type BrowseFact,
  type BrowseStat,
} from "@/components/browse/BrowseCard";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useAssetUrls } from "@/hooks/archive/queries";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { normalizeCharacter } from "@/utils/character/normalize";
import { maxVitals, shownVitals, VITALS } from "@/utils/characters/sheet";
import { formatRelative } from "@/utils/format";
import type { BrowseView } from "@/types/browse";
import type { CharacterData, CharacterRecord, CharacterVitals } from "@/types/character";

interface AgentCardProps {
  record: CharacterRecord;
  view: BrowseView;
  campaignName: string | undefined;
}

function vitalStats(data: CharacterData, max: CharacterVitals | null): BrowseStat[] {
  return shownVitals(data).map((key) => ({
    label: VITALS.find((vital) => vital.key === key)?.label ?? key,
    value: data.vitals[key],
    max: max ? max[key] : null,
  }));
}

function AgentCard({ record, view, campaignName }: AgentCardProps) {
  const { data } = normalizeCharacter(record.data);
  const urls = useAssetUrls([record.imageAssetId]);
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
  return (
    <BrowseCard
      to={`/fichas/${record.id}`}
      view={view}
      name={record.name}
      openLabel="Abrir ficha"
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
      gridFacts={[klass, campaign]}
    />
  );
}

interface AgentCardsProps {
  records: CharacterRecord[];
  view: BrowseView;
  campaignNameOf: (record: CharacterRecord) => string | undefined;
}

export function AgentCards({ records, view, campaignNameOf }: AgentCardsProps) {
  return (
    <BrowseCards view={view}>
      {records.map((record) => (
        <li key={record.id}>
          <AssetScope campaignId={record.campaignId}>
            <AgentCard record={record} view={view} campaignName={campaignNameOf(record)} />
          </AssetScope>
        </li>
      ))}
    </BrowseCards>
  );
}
