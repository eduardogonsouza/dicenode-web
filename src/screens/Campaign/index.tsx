import { lazy, Suspense } from "react";
import { CampaignAgentEmpty } from "@/components/CampaignAgentEmpty";
import { AssetScope } from "@/hooks/archive/assetScope";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { knowsSessions } from "@/utils/campaigns/session";
import { useSession } from "@/utils/session/store";
import { CampaignCover } from "./components/CampaignCover";
import { CampaignRolls } from "./components/CampaignRolls";
import { CluesPanel } from "./components/CluesPanel";
import { GroupPanel } from "./components/GroupPanel";
import { NextSession } from "./components/NextSession";
import { PrepTasks } from "./components/PrepTasks";

const ScenesPanel = lazy(() => import("./components/ScenesPanel"));

export function CampaignPage() {
  const { campaign, fallback } = useCampaignRoute();
  const members = useMembers(campaign?.id ?? "");
  const characters = useCampaignCharacters(campaign?.id ?? null);
  const myId = useSession()?.profile.id ?? "";
  if (!campaign) return fallback;

  const isMaster = campaign.role === "master";
  const me = members.data?.find(({ userId }) => userId === myId);
  const needsAgent =
    !isMaster && characters.isSuccess && !characters.data.some(({ ownerId }) => ownerId === myId);

  return (
    <AssetScope campaignId={campaign.id}>
      <CampaignCover
        campaign={campaign}
        canLeave={me !== undefined && !me.creator}
        primaryAction={!needsAgent}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_320px] items-start gap-4">
        {needsAgent && (
          <div className="col-span-full">
            <CampaignAgentEmpty campaign={campaign} />
          </div>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          {isMaster && (
            <Suspense fallback={null}>
              <ScenesPanel campaign={campaign} />
            </Suspense>
          )}
          <GroupPanel campaign={campaign} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          {knowsSessions(campaign) && (
            <>
              <NextSession campaign={campaign} />
              {isMaster && <PrepTasks campaignId={campaign.id} />}
            </>
          )}
          <CluesPanel campaign={campaign} />
        </div>
        {isMaster && <CampaignRolls campaignId={campaign.id} />}
      </div>
    </AssetScope>
  );
}
