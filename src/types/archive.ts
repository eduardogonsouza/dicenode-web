import type { z } from "zod";
import type * as schema from "@/features/archive/schema";

export type TokenItem = z.output<typeof schema.tokenItemSchema>;
export type ObjectItem = z.output<typeof schema.objectItemSchema>;
export type Creature = z.output<typeof schema.creatureSchema>;
export type Asset = z.output<typeof schema.assetSchema>;
export type CampaignBestiary = z.output<typeof schema.campaignBestiarySchema>;
export type CampaignCreature = CampaignBestiary["creatures"][number];
export type CampaignObject = CampaignBestiary["objects"][number];
export type CampaignEntryCopy = z.output<typeof schema.campaignEntryCopySchema>;

export type TokenItemDraft = Partial<
  Pick<
    TokenItem,
    "name" | "color" | "frame" | "defaultSize" | "rotation" | "mirrorX" | "mirrorY" | "showLabel"
  >
> & { imageAssetId?: string | null };

export type ObjectItemDraft = Partial<
  Pick<ObjectItem, "name" | "defaultWidth" | "defaultHeight" | "defaultLayer" | "lockAspectRatio">
> & { imageAssetId?: string | null };

export interface CreatureDraft {
  name?: string;
  system?: string;
  data?: Record<string, unknown>;
  notes?: string | null;
}

export interface ArchiveEntry {
  key: string;
  name: string;
  token: TokenItem | null;
  creature: Creature | null;
  element: string | null;
  vd: number | null;
  imageAssetId: string | null;
}

export interface ArchiveGroup {
  key: string;
  label: string;
  color: string | null;
  entries: ArchiveEntry[];
}
