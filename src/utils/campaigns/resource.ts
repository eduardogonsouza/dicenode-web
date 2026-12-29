import { shownVitals, VITALS, type VitalKey } from "@/utils/characters/sheet";
import { RESOURCE_POOLS, poolsFor } from "@/utils/tabletop/model/linkedVitals";
import type { ResourceMode } from "@/types/archive";
import type { Campaign } from "@/types/campaigns";
import type { CharacterData } from "@/types/character";
import type { TabletopScene } from "@/types/tabletop";

export type CampaignResource = Campaign["resource"];

export const RESOURCE_OPTIONS: readonly { value: ResourceMode; label: string }[] = [
  { value: "pe-san", label: "PE e SAN" },
  { value: "pd", label: "PD" },
];

export function campaignResource(
  campaigns: readonly Campaign[] | undefined,
  campaignId: string | null,
): CampaignResource {
  return campaigns?.find(({ id }) => id === campaignId)?.resource ?? null;
}

export function withCampaignResource(
  data: CharacterData,
  resource: CampaignResource,
): CharacterData {
  return resource && resource !== data.resource ? { ...data, resource } : data;
}

export function campaignVitals(resource: CampaignResource): VitalKey[] {
  return resource ? shownVitals({ resource }) : VITALS.map(({ key }) => key);
}

export function campaignUnit(resource: CampaignResource): string {
  if (!resource) return "PE ou PD";
  return resource === "pd" ? "PD" : "PE";
}

export function withCampaignPools(scene: TabletopScene, resource: CampaignResource): TabletopScene {
  if (!resource) return scene;
  const shown = poolsFor(campaignVitals(resource));
  const hidden = Object.fromEntries(
    RESOURCE_POOLS.filter((key) => !shown.includes(key)).map((key) => [key, undefined]),
  );
  return {
    ...scene,
    tokens: scene.tokens.map((token) => (token.characterId ? token : { ...token, ...hidden })),
  };
}
