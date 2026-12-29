import type { z } from "zod";
import { toDataUrl } from "@/utils/tabletop/editor/imageFiles";
import { loadAudio } from "@/utils/tabletop/editor/persistence";
import type { LiveChannel } from "./channel";
import { SOUND_CHUNK_BYTES, type soundFileMessageSchema } from "./protocol";

const QUIET_MS = 10_000;
const MAX_ASKS = 6;

type SoundFileMessage = z.output<typeof soundFileMessageSchema>;

export function createSoundServer() {
  const serving = new Set<string>();
  let offered: ReadonlySet<string> = new Set();
  return {
    offer(ids: ReadonlySet<string>) {
      offered = ids;
    },
    async serve(channel: LiveChannel, id: string) {
      if (!offered.has(id) || serving.has(id)) {
        return;
      }
      serving.add(id);
      try {
        const blob = await loadAudio(id);
        if (!blob) {
          return;
        }
        const total = Math.ceil(blob.size / SOUND_CHUNK_BYTES);
        const mime = blob.type.split(";")[0];
        for (let index = 0; index < total && offered.has(id); index += 1) {
          const start = index * SOUND_CHUNK_BYTES;
          const part = await toDataUrl(blob.slice(start, start + SOUND_CHUNK_BYTES));
          await channel.drained();
          channel.sendLossy({
            type: "sound-file",
            id,
            index,
            total,
            mime,
            data: part.slice(part.indexOf(",") + 1),
          });
        }
      } finally {
        serving.delete(id);
      }
    },
  };
}

interface Transfer {
  parts: Map<number, Uint8Array<ArrayBuffer>>;
  asks: number;
  timer?: ReturnType<typeof setTimeout>;
  finish: (blob: Blob | null) => void;
  arriving: Promise<Blob | null>;
}

function decode(data: string) {
  return Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
}

export function createSoundRequests(ask: (id: string) => void) {
  const transfers = new Map<string, Transfer>();

  const settle = (id: string, blob: Blob | null) => {
    const transfer = transfers.get(id);
    clearTimeout(transfer?.timer);
    transfers.delete(id);
    transfer?.finish(blob);
  };

  const askAgain = (id: string) => {
    const transfer = transfers.get(id);
    if (!transfer) {
      return;
    }
    if (transfer.asks >= MAX_ASKS) {
      settle(id, null);
      return;
    }
    transfer.asks += 1;
    transfer.timer = setTimeout(() => askAgain(id), QUIET_MS);
    ask(id);
  };

  return {
    request(id: string): Promise<Blob | null> {
      const current = transfers.get(id);
      if (current) {
        return current.arriving;
      }
      let finish: Transfer["finish"] = () => undefined;
      const arriving = new Promise<Blob | null>((resolve) => {
        finish = resolve;
      });
      transfers.set(id, { parts: new Map(), asks: 0, finish, arriving });
      askAgain(id);
      return arriving;
    },
    receive({ id, index, total, data, mime }: SoundFileMessage) {
      const transfer = transfers.get(id);
      if (!transfer) {
        return;
      }
      transfer.parts.set(index, decode(data));
      clearTimeout(transfer.timer);
      transfer.timer = setTimeout(() => askAgain(id), QUIET_MS);
      if (transfer.parts.size === total) {
        const ordered = Array.from({ length: total }, (_, at) => transfer.parts.get(at)!);
        settle(id, new Blob(ordered, { type: mime }));
      }
    },
    close() {
      [...transfers.keys()].forEach((id) => settle(id, null));
    },
  };
}
