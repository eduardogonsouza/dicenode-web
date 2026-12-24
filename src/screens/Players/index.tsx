import { useMemo } from "react";
import { useParams } from "react-router";
import { useCampaign, useTabletop } from "@/hooks/campaigns/queries";
import { ConditionEffects } from "@/hooks/characters/conditionEffects";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { useSession } from "@/utils/session/store";
import { PlayerScreen } from "./components/PlayerScreen";
import { cloudScope, GUEST_SCOPE } from "@/utils/live/scopes";

const GUEST_TARGET = { scope: GUEST_SCOPE, tabletopId: null };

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
  return (
    <ConditionEffects campaignId={campaignId}>
      <PlayerScreen
        key={tabletopId}
        target={target}
        userId={profile?.id ?? null}
        name={profile?.displayName ?? profile?.email ?? "Jogador"}
        characters={mine}
        campaign={campaign}
        exitTo={campaignId ? `/campanhas/${campaignId}` : "/campanhas"}
      />
    </ConditionEffects>
  );
}
