import { useCampaigns } from "@/features/campaigns/queries";
import { useSession } from "@/lib/session/store";
import type { MemberRole } from "@/types/campaigns";
import type { PlayStyle } from "@/types/session";

export type Audience = "play" | "master";

export const PLAY_STYLES: { value: PlayStyle; label: string; hint: string }[] = [
  { value: "play", label: "Vou jogar", hint: "Criar agentes e entrar nas campanhas dos mestres." },
  { value: "master", label: "Vou mestrar", hint: "Criar campanhas, criaturas e conduzir a mesa." },
  { value: "both", label: "Os dois", hint: "Jogar numas campanhas e mestrar outras." },
];

const ROLE_AUDIENCE: Record<MemberRole, Audience> = { player: "play", master: "master" };

export function audiencesOf(playStyle: PlayStyle | null | undefined, roles: MemberRole[]) {
  const chosen: Audience[] =
    playStyle === "play" || playStyle === "master" ? [playStyle] : ["play", "master"];
  return new Set<Audience>([...chosen, ...roles.map((role) => ROLE_AUDIENCE[role])]);
}

export function useAudiences() {
  const playStyle = useSession()?.profile.playStyle;
  const campaigns = useCampaigns();
  return audiencesOf(
    playStyle,
    (campaigns.data ?? []).map((campaign) => campaign.role),
  );
}
