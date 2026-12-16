import { useMemo } from "react";
import { useParams } from "react-router";
import { useTabletop } from "@/hooks/campaigns/queries";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { useSession } from "@/utils/session/store";
import { PlayerScreen } from "./components/PlayerScreen";
import { cloudScope, GUEST_SCOPE } from "@/utils/live/scopes";

const GUEST_TARGET = { scope: GUEST_SCOPE, tabletopId: null };

export function GuestPlayersPage() {
  return <PlayerScreen target={GUEST_TARGET} userId={null} name="Segunda janela" />;
}

export function CloudPlayersPage() {
  const { tabletopId = "" } = useParams();
  const session = useSession();
  const target = useMemo(() => ({ scope: cloudScope(tabletopId), tabletopId }), [tabletopId]);
  const profile = session?.profile;
  const tabletop = useTabletop(tabletopId);
  const characters = useCampaignCharacters(tabletop.data?.campaignId ?? null);
  const mine = useMemo(
    () => characters.data?.filter((character) => character.ownerId === profile?.id),
    [characters.data, profile?.id],
  );
  return (
    <PlayerScreen
      key={tabletopId}
      target={target}
      userId={profile?.id ?? null}
      name={profile?.displayName ?? profile?.email ?? "Jogador"}
      characters={mine}
      exitTo={tabletop.data?.campaignId ? `/campanhas/${tabletop.data.campaignId}` : "/campanhas"}
    />
  );
}
