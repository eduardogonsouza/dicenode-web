export const SOUND_KINDS = ["music", "ambient", "sfx", "voice", "narration"] as const;

export type SoundKind = (typeof SOUND_KINDS)[number];

export const SOUND_LABELS: Record<SoundKind, string> = {
  music: "Música",
  ambient: "Ambiente",
  sfx: "Efeito",
  voice: "Voz",
  narration: "Narração",
};

export const CHANNEL_LABELS: Record<SoundKind, string> = {
  music: "Música",
  ambient: "Ambiente",
  sfx: "Efeitos",
  voice: "Vozes",
  narration: "Narração",
};

export function isSpeech(kind: SoundKind) {
  return kind === "voice" || kind === "narration";
}

export function loopsByDefault(kind: SoundKind) {
  return kind === "music" || kind === "ambient";
}
