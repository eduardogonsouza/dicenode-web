import type { z } from "zod";
import type * as schema from "@/features/characters/schema";
import type { CharacterData } from "./character";

export type CharacterRecord = z.output<typeof schema.characterSchema>;

export interface CharacterDraft {
  name: string;
  campaignId: string | null;
  playerName: string | null;
  system: string;
  imageAssetId?: string | null;
  data: CharacterData;
}

export interface CharacterPatch {
  name?: string;
  playerName?: string | null;
  campaignId?: string | null;
  imageAssetId?: string | null;
  notes?: string | null;
}

export type SaveState = "saved" | "saving" | "conflict" | "readonly" | "failed";
