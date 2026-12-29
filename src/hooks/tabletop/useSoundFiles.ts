import { useState } from "react";
import type { EditorStore } from "@/types/editor";
import { compressSound } from "@/utils/sound/compress";
import type { SoundKind } from "@/utils/sound/kinds";
import {
  refusedKeptSound,
  refusedSoundFile,
  refusedSoundLink,
  soundNameFromLink,
  soundNameOf,
} from "@/utils/sound/soundFile";
import { youtubeIdOf } from "@/utils/sound/youtube";
import { DocumentFileError, readSoundsFile } from "@/utils/tabletop/editor/documentFiles";
import { storeAudio } from "@/utils/tabletop/editor/persistence";
import { addSounds, soundsFrom, type SoundDraft } from "@/utils/tabletop/model/sounds";

export interface SoundImport {
  name: string;
  at: number;
  total: number;
  done: number;
}

const PACKAGE_NAME = /\.dicenode$/i;

function storageFailure(error: unknown) {
  const full = error instanceof DOMException && error.name === "QuotaExceededError";
  return full
    ? "Falta espaço neste computador para guardar o arquivo. Libere espaço ou tire sons da lista e tente de novo."
    : "Este navegador não deixou guardar o arquivo. A janela anônima costuma impedir; tente numa janela comum.";
}

export function useSoundFiles(store: EditorStore) {
  const [importing, setImporting] = useState<SoundImport | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const add = (drafts: SoundDraft[]) => {
    const { document } = store.getSnapshot();
    const known = new Set(document.audioLibrary.map(({ blobId, url }) => blobId ?? url));
    const fresh = soundsFrom(drafts).filter(({ blobId, url }) => !known.has(blobId ?? url));
    return fresh.length === 0 || store.execute(addSounds(document, fresh)) ? fresh.length : null;
  };

  const importOne = async (
    file: File,
    kind: SoundKind,
    onProgress: (done: number) => void,
  ): Promise<string | null> => {
    if (PACKAGE_NAME.test(file.name)) {
      return add(await readSoundsFile(file)) === 0
        ? `Os sons de ${file.name} já estão na lista.`
        : null;
    }
    const refused = refusedSoundFile(file);
    if (refused) {
      return refused;
    }
    const blob = await compressSound(file, kind, onProgress);
    const tooBig = refusedKeptSound(file.name, blob);
    if (tooBig) {
      return tooBig;
    }
    const name = soundNameOf(file.name);
    const blobId = await storeAudio(blob);
    return add([{ name, kind, blobId }]) === 0 ? `${name} já está na lista.` : null;
  };

  const importFiles = async (files: readonly File[], kind: SoundKind) => {
    if (importing || files.length === 0) {
      return;
    }
    setErrors([]);
    for (const [index, file] of files.entries()) {
      const progress = { name: file.name, at: index + 1, total: files.length };
      setImporting({ ...progress, done: 0 });
      const problem = await importOne(file, kind, (done) =>
        setImporting((current) => {
          const percent = Math.round(done * 100);
          return current?.done === percent ? current : { ...progress, done: percent };
        }),
      ).catch((error: unknown) =>
        error instanceof DocumentFileError ? error.message : storageFailure(error),
      );
      if (problem) {
        setErrors((current) => [...current, problem]);
      }
    }
    setImporting(null);
  };

  const addLink = (url: string, kind: SoundKind) => {
    const refused = refusedSoundLink(url);
    if (refused) {
      setErrors([refused]);
      return false;
    }
    const added = add([
      { name: soundNameFromLink(url), kind: youtubeIdOf(url) ? "music" : kind, url },
    ]);
    setErrors(added === 0 ? ["Esse link já está na lista."] : []);
    return added !== 0;
  };

  return {
    importing,
    errors,
    clearErrors: () => setErrors([]),
    importFiles,
    addLink,
    add,
  };
}
