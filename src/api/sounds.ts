import { z } from "zod";
import { apiFetch } from "@/api/client";
import { SOUND_KINDS, type SoundKind } from "@/utils/sound/kinds";

const accountSoundSchema = z.object({
  id: z.string(),
  assetId: z.uuid(),
  name: z.string(),
  kind: z.enum(SOUND_KINDS).catch("music"),
  sizeBytes: z.number(),
});

const accountSoundsSchema = z.object({
  items: z.array(accountSoundSchema),
  usedBytes: z.number(),
  quotaBytes: z.number(),
});

export type AccountSound = z.output<typeof accountSoundSchema>;

export function listAccountSounds() {
  return apiFetch("/library/sounds", accountSoundsSchema);
}

export function saveAccountSound(sound: { assetId: string; name: string; kind: SoundKind }) {
  return apiFetch("/library/sounds", accountSoundSchema, { method: "POST", body: sound });
}

export async function deleteAccountSound(id: string) {
  await apiFetch(`/library/sounds/${id}`, z.unknown(), { method: "DELETE" });
}
