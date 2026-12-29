import type { z } from "zod";
import type { SoundKind } from "@/utils/sound/kinds";
import type * as schema from "@/utils/live/protocol";

export type SoundSource = z.output<typeof schema.soundSourceSchema>;

export interface SoundVoice {
  id: string;
  kind: SoundKind;
  name: string;
  source: SoundSource;
  level: number;
  loop: boolean;
  paused: boolean;
  startedAt?: number;
}

export interface SoundShot {
  id: string;
  itemId: string;
}

export type SoundMessage = z.output<typeof schema.soundMessageSchema>;
export type SoundDownMessage =
  | SoundMessage
  | z.output<typeof schema.soundFileMessageSchema>
  | z.output<typeof schema.clockReplySchema>;
export type SoundHealth = (typeof schema.SOUND_HEALTH)[number];
export type SoundOutput = (typeof schema.SOUND_OUTPUTS)[number];

export type VoiceStatus = "loading" | "playing" | "paused" | "blocked" | "error" | "ended";
