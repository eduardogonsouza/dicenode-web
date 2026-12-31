import type { ReactNode } from "react";
import { Link } from "react-router";
import { BrowseCard, BrowseCards, type BrowseFact } from "@/components/BrowseCard";
import { PointBars, VitalBars } from "@/components/VitalBars";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useThumbnailUrls } from "@/hooks/archive/queries";
import { useOrdemCatalog } from "@/hooks/characters/queries";
import { campaignResource, withCampaignResource } from "@/utils/campaigns/resource";
import { firstLetter } from "@/utils/format";
import { barValues, firstBars, normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { isOrdem } from "@/utils/systems/systems";
import { agentSummary } from "@/utils/characters/agentSummary";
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

interface AgentReading {
  summary: string;
  facts: BrowseFact[];
  vitals: ReactNode;
}

function OrdemAgentCard(props: AgentCardProps) {
  const { record, campaigns } = props;
  const { catalog } = useOrdemCatalog(record.campaignId);
  const data = withCampaignResource(
    normalizeCharacter(record.data).data,
    campaignResource(campaigns, record.campaignId),
  );
  const nex = `NEX ${data.progression.nex}%`;
  const path = [data.klass?.label ?? "Sem classe", data.trail?.label];
  return (
    <AgentFace
      {...props}
      summary={[...path, nex].filter(Boolean).join(" · ")}
      facts={data.origin ? [{ label: "Origem", value: data.origin.label }] : []}
      vitals={<VitalBars data={data} max={maxVitals(data, catalog)} />}
    />
  );
}

function BlockAgentCard(props: AgentCardProps) {
  const { record } = props;
  const bars = barValues(normalizeBlockSheet(record.data).data);
  return (
    <AgentFace
      {...props}
      summary={agentSummary(record)}
      facts={[]}
      vitals={bars.length > 0 && <PointBars wrap points={firstBars(bars)} />}
    />
  );
}

function AgentFace({
  record,
  view,
  campaigns,
  myId,
  summary,
  facts,
  vitals,
}: AgentCardProps & AgentReading) {
  const urls = useThumbnailUrls([record.imageAssetId]);
  const mine = record.ownerId === myId;
  const player: BrowseFact = { label: "Jogador", value: record.playerName || "Sem jogador" };
  const masterCampaigns = campaigns.filter(
    ({ id, role }) => role === "master" && (!record.campaignId || id === record.campaignId),
  );
  const imageUrl = record.imageAssetId ? urls.get(record.imageAssetId) : undefined;
  const actions = (
    <AgentCardActions
      record={record}
      campaigns={mine ? masterCampaigns : []}
      canArchive={mine || Boolean(record.campaignId && masterCampaigns.length)}
      view={view}
    />
  );

  if (view === "grid") {
    return (
      <article className="relative grid grid-cols-[96px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)] md:grid-rows-[128px_1fr] h-full overflow-hidden bg-surface border border-line rounded-lg [transition:border-color_var(--duration-state)_var(--ease-out)] hover:border-line-strong">
        <span
          className="grid place-items-center overflow-hidden bg-bg [background-image:linear-gradient(#6f879326_1px,transparent_1px),linear-gradient(90deg,#6f879326_1px,transparent_1px)] bg-size-[28px_28px] max-md:border-r md:border-b border-line [font:400_56px/1_var(--font-stencil)] text-muted"
          aria-hidden="true"
        >
          {imageUrl ? (
            <img
              className="size-full min-h-0 object-cover object-top"
              src={imageUrl}
              alt=""
              loading="lazy"
              draggable={false}
            />
          ) : (
            firstLetter(record.name)
          )}
        </span>
        {record.deliveredUnseen && (
          <span className="absolute top-2 left-2 px-2 py-[3px] [font:600_var(--text-xs)/1.35_var(--font-sans)] text-text bg-raised border border-line-strong rounded-sm">
            Nova
          </span>
        )}
        <div className="grid content-start gap-2.5 md:gap-3 min-w-0 p-3.5 md:px-4 md:pb-4">
          <div className="grid gap-1 min-w-0 max-md:pr-8">
            <h3 className="m-0 [font:700_var(--text-control)/1.25_var(--font-sans)] wrap-anywhere">
              <Link
                to={`/fichas/${record.id}`}
                className="relative z-1 text-text no-underline rounded-xs hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
              >
                {record.name}
              </Link>
            </h3>
            <p className="m-0 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted wrap-anywhere">
              {summary}
              <br />
              Jogador: {player.value}
              {mine && " (você)"}
            </p>
          </div>
          {vitals}
        </div>
        {actions}
      </article>
    );
  }

  return (
    <BrowseCard
      view={view}
      name={record.name}
      nameTo={`/fichas/${record.id}`}
      description={summary}
      actions={actions}
      imageUrl={imageUrl}
      facts={[player, ...facts]}
      vitals={vitals}
      badge={record.deliveredUnseen ? "Nova" : mine ? "Minha ficha" : undefined}
      gridFacts={[]}
    />
  );
}

interface AgentCardsProps {
  records: CharacterRecord[];
  view: BrowseView;
  campaigns: Campaign[];
  myId: string;
}

export function AgentCards({ records, view, campaigns, myId }: AgentCardsProps) {
  const cards = records.map((record) => {
    const Card = isOrdem(record.system) ? OrdemAgentCard : BlockAgentCard;
    return (
      <li key={record.id} className="min-w-0">
        <AssetScope campaignId={record.campaignId}>
          <Card record={record} view={view} campaigns={campaigns} myId={myId} />
        </AssetScope>
      </li>
    );
  });
  return view === "grid" ? (
    <ul className="grid gap-3 md:gap-4 md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] m-0 p-0 list-none">
      {cards}
    </ul>
  ) : (
    <BrowseCards view={view}>{cards}</BrowseCards>
  );
}
