import { useMemo } from "react";
import { useParams } from "react-router";
import { useCampaign, useTabletop } from "@/hooks/campaigns/queries";
import { ConditionEffects } from "@/hooks/characters/conditionEffects";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { useSession } from "@/utils/session/store";
import { PlayerScreen } from "./components/PlayerScreen";
import type { SheetSearch } from "./components/SheetSearch";
import { cloudScope, GUEST_SCOPE } from "@/utils/live/scopes";

const GUEST_TARGET = { scope: GUEST_SCOPE, tabletopId: null };

function searchState(
  source: { data: unknown; isError: boolean },
  withoutCampaign: boolean,
): SheetSearch["state"] {
  if (withoutCampaign || source.data !== undefined) {
    return "done";
  }
  return source.isError ? "failed" : "searching";
}

export function GuestPlayersPage() {
  return (
    <ConditionEffects campaignId={null}>
      <PlayerScreen target={GUEST_TARGET} userId={null} name="Segunda janela" />
    </ConditionEffects>
  );
}

export function CloudPlayersPage() {
  const { tabletopId = "" } = useParams();
  const session = useSession();
  const target = useMemo(() => ({ scope: cloudScope(tabletopId), tabletopId }), [tabletopId]);
  const profile = session?.profile;
  const tabletop = useTabletop(tabletopId);
  const campaignId = tabletop.data?.campaignId ?? null;
  const characters = useCampaignCharacters(campaignId);
  const { campaign } = useCampaign(campaignId ?? "");
  const mine = useMemo(
    () => characters.data?.filter((character) => character.ownerId === profile?.id),
    [characters.data, profile?.id],
  );
  const source = tabletop.data ? characters : tabletop;
  const search = {
    state: searchState(source, tabletop.data !== undefined && campaignId === null),
    retry: () => void source.refetch(),
  };
  return (
    <ConditionEffects campaignId={campaignId}>
      <PlayerScreen
        key={tabletopId}
        target={target}
        userId={profile?.id ?? null}
        name={profile?.displayName?.trim() || "Jogador"}
        characters={mine}
        search={search}
        campaign={campaign}
        exitTo={campaignId ? `/campanhas/${campaignId}` : "/campanhas"}
      />
    </ConditionEffects>
  );
}
