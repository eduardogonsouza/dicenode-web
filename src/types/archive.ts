import type { z } from "zod";
import type * as schema from "@/utils/archive/schema";

export type TokenItem = z.output<typeof schema.tokenItemSchema>;
export type ObjectItem = z.output<typeof schema.objectItemSchema>;
export type Creature = z.output<typeof schema.creatureSchema>;
export type CampaignBestiary = z.output<typeof schema.campaignBestiarySchema>;
export type CampaignEntryCopy = z.output<typeof schema.campaignEntryCopySchema>;

export type TokenItemDraft = Partial<
  Pick<
    TokenItem,
    | "name"
    | "color"
    | "frame"
    | "opacity"
    | "defaultSize"
    | "rotation"
    | "mirrorX"
    | "mirrorY"
    | "showLabel"
    | "variantAssetIds"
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
  tags: string[];
  imageAssetId: string | null;
}

export interface CreatureAttack {
  id: string;
  name: string;
  bonus: number;
  damage: string;
  notes: string;
  dice?: number;
  critical?: number;
  multiplier?: number;
  damageType?: string;
  range?: string;
  extraDamage?: string;
}

export type ResourceMode = "pe-san" | "pd";
