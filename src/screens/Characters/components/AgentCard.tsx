import { IconPlus } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { BrowseCard, BrowseCards, type BrowseFact } from "@/components/BrowseCard";
import { VitalBars } from "@/components/VitalBars";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useThumbnailUrls } from "@/hooks/archive/queries";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { campaignResource, withCampaignResource } from "@/utils/campaigns/resource";
import { withCampaign } from "@/utils/campaigns/scope";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals } from "@/utils/characters/sheet";
import type { BrowseView } from "@/types/browse";
import type { CharacterRecord } from "@/types/character";
import type { Campaign } from "@/types/campaigns";
import { AgentCardActions } from "./AgentCardActions";

interface AgentCardProps {
  record: CharacterRecord;
  view: BrowseView;
  campaigns: Campaign[];
  myId: string;
}

function AgentCard({ record, view, campaigns, myId }: AgentCardProps) {
  const { catalog } = useOrdemCatalog(record.campaignId);
  const data = withCampaignResource(
    normalizeCharacter(record.data).data,
    campaignResource(campaigns, record.campaignId),
  );
  const urls = useThumbnailUrls([record.imageAssetId]);
  const nex = `NEX ${data.progression.nex}%`;
  const path = [data.klass?.label ?? "Sem classe", data.trail?.label];
  const player: BrowseFact = { label: "Jogador", value: record.playerName || "Sem jogador" };
  const masterCampaigns = campaigns.filter(
    ({ id, role }) => role === "master" && (!record.campaignId || id === record.campaignId),
  );
  return (
    <BrowseCard
      view={view}
      name={record.name}
      nameTo={`/fichas/${record.id}`}
      description={[...path, view === "list" && nex].filter(Boolean).join(" · ")}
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
      facts={[player, ...(data.origin ? [{ label: "Origem", value: data.origin.label }] : [])]}
      vitals={<VitalBars data={data} max={maxVitals(data, catalog)} />}
      badge={record.deliveredUnseen ? "Nova" : record.ownerId === myId ? "Minha ficha" : undefined}
      gridFacts={[player, { label: "NEX", value: `${data.progression.nex}%` }]}
    />
  );
}

export function CreateAgentCard({ campaignId }: { campaignId: string | null }) {
  return (
    <li className="grid">
      <Link
        to={withCampaign("/fichas/nova", campaignId)}
        className="grid place-content-center justify-items-center gap-1.5 min-h-[116px] p-4 text-center no-underline text-text border border-dashed border-line-strong rounded-lg [transition:border-color_var(--duration-state)_var(--ease-out)] hover:border-muted hover:bg-black focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      >
        <IconPlus className="size-[26px] text-brand-ink" aria-hidden="true" />
        <span className="[font:700_var(--text-control)/1.25_var(--font-sans)]">Criar agente</span>
        <span className="[font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted">
          Passo a passo, com a ficha montada ao lado
        </span>
      </Link>
    </li>
  );
}

interface AgentCardsProps {
  records: CharacterRecord[];
  view: BrowseView;
  campaigns: Campaign[];
  myId: string;
  children?: ReactNode;
}

export function AgentCards({ records, view, campaigns, myId, children }: AgentCardsProps) {
  return (
    <BrowseCards view={view}>
      {records.map((record) => (
        <li key={record.id}>
          <AssetScope campaignId={record.campaignId}>
            <AgentCard record={record} view={view} campaigns={campaigns} myId={myId} />
          </AssetScope>
        </li>
      ))}
      {children}
    </BrowseCards>
  );
}
