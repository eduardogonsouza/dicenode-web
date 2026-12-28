import type { z } from "zod";
import { toDataUrl } from "@/utils/tabletop/editor/imageFiles";
import type { LiveSoundtrack } from "@/types/live";
import { loadAudio } from "@/utils/tabletop/editor/persistence";
import type { LiveChannel } from "./channel";
import { createId } from "@/utils/id";
import { MAX_AUDIO_BYTES } from "@/utils/tabletop/model/limits";
import { AUDIO_CHUNK_BYTES as CHUNK_BYTES, type audioMessageSchema } from "./protocol";

type AudioMessage = z.output<typeof audioMessageSchema>;

export async function sendAudio(
  channel: LiveChannel,
  track: LiveSoundtrack,
  blobId: string | null,
  effect: boolean,
  signal?: AbortSignal,
) {
  const transfer = createId("audio");
  const header = { type: "audio", transfer, track, effect };
  if (track.url) {
    channel.sendLossy({ ...header, index: 0, last: true, mime: "audio/mpeg", data: "" });
    return;
  }
  if (!blobId) return;
  const blob = await loadAudio(blobId).catch(() => null);
  if (!blob || blob.size > MAX_AUDIO_BYTES) return;
  const mime = blob.type.split(";")[0];
  for (let offset = 0; offset < blob.size; offset += CHUNK_BYTES) {
    const end = offset + CHUNK_BYTES;
    const part = await toDataUrl(blob.slice(offset, end)).catch(() => null);
    await channel.drained();
    if (!part || signal?.aborted) return;
    channel.sendLossy({
      ...header,
      index: offset / CHUNK_BYTES,
      last: end >= blob.size,
      mime,
      data: part.slice(part.indexOf(",") + 1),
    });
  }
}

export function audioReceiver() {
  const transfers = new Map<string, string[]>();
  const finished = new Set<string>();
  return (message: AudioMessage) => {
    const { transfer, index, track, data, mime, last, effect } = message;
    if (finished.has(transfer)) return;
    if (!transfers.has(transfer) && index === 0) {
      if (transfers.size >= 4) transfers.delete(transfers.keys().next().value!);
      transfers.set(transfer, []);
    }
    const parts = transfers.get(transfer);
    if (!parts || index !== parts.length) return;
    parts.push(data);
    if (!last) return;
    transfers.delete(transfer);
    if (finished.size >= 128) finished.delete(finished.keys().next().value!);
    finished.add(transfer);
    const url = track.url ?? `data:${mime};base64,${parts.join("")}`;
    return { ...track, url, effect };
  };
}
