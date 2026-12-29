import { MAX_AUDIO_BYTES, MAX_KEPT_AUDIO_BYTES } from "@/utils/tabletop/model/limits";
import { youtubeIdOf } from "./youtube";

export const SOUND_ACCEPT = "audio/*,.mp3,.ogg,.oga,.opus,.wav,.m4a,.aac,.flac,.weba";

const SOUND_NAME = /\.(mp3|ogg|oga|opus|wav|m4a|aac|flac|weba|webm)$/i;
const PAGE_HOSTS = [
  "vimeo.com",
  "twitch.tv",
  "tiktok.com",
  "spotify.com",
  "soundcloud.com",
  "youtube.com",
  "youtu.be",
];
const EXTENSIONS: ReadonlyMap<string, string> = new Map([
  ["audio/webm", "webm"],
  ["audio/ogg", "ogg"],
  ["audio/mpeg", "mp3"],
  ["audio/wav", "wav"],
  ["audio/mp4", "m4a"],
]);

export function soundExtension(type: string) {
  return EXTENSIONS.get(type.split(";")[0] ?? "") ?? "audio";
}

export function soundNameOf(fileName: string) {
  return (
    fileName
      .replace(/\.[^.]+$/, "")
      .slice(0, 60)
      .trim() || "Áudio"
  );
}

export function refusedSoundFile(file: File): string | null {
  if (!file.type.startsWith("audio/") && !SOUND_NAME.test(file.name)) {
    return `${file.name} não é um arquivo de áudio.`;
  }
  return file.size > MAX_AUDIO_BYTES ? `${file.name} passa de 200 MB.` : null;
}

export function refusedKeptSound(name: string, blob: Blob): string | null {
  return blob.size > MAX_KEPT_AUDIO_BYTES
    ? `${name} continua com mais de 50 MB depois de comprimido. Divida em partes menores.`
    : null;
}

export function refusedSoundLink(url: string): string | null {
  if (!URL.canParse(url) || !/^https?:$/.test(new URL(url).protocol)) {
    return "Cole um link que comece com http:// ou https://.";
  }
  if (youtubeIdOf(url)) {
    return null;
  }
  const { hostname } = new URL(url);
  return PAGE_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))
    ? "Esse link abre uma página, não o áudio, e não toca aqui. Use o link de um vídeo do YouTube, o link do arquivo de áudio (.mp3, .ogg) ou escolha um arquivo."
    : null;
}

export function soundNameFromLink(url: string) {
  if (youtubeIdOf(url)) {
    return "Vídeo do YouTube";
  }
  const last = new URL(url).pathname.split("/").findLast(Boolean) ?? "";
  try {
    return soundNameOf(decodeURIComponent(last));
  } catch {
    return soundNameOf(last);
  }
}
