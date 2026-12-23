import { useState } from "react";
import { toast } from "sonner";
import type { TabletopDocument } from "@/types/tabletop";
import { DocumentFileError, readDocumentFile } from "@/utils/tabletop/editor/documentFiles";
import { isImageFile, readMapFile } from "@/utils/tabletop/editor/imageFiles";
import { patchSceneSection } from "@/utils/tabletop/model/operations";
import { importScene } from "@/utils/tabletop/model/scenes";
import type { EditDocument } from "./useDocumentEdit";

interface TableFilesOptions {
  sceneId: string;
  edit: EditDocument;
  onSceneImported: () => void;
}

export function useTableFiles({ sceneId, edit, onSceneImported }: TableFilesOptions) {
  const [replacement, setReplacement] = useState<TabletopDocument | null>(null);

  const dropFiles = async (files: File[]) => {
    const image = files.find(isImageFile);
    if (!image) {
      toast("Solte uma imagem PNG, JPEG, WebP ou GIF para virar o mapa.");
      return;
    }
    try {
      const map = await readMapFile(image);
      edit(
        (current) =>
          patchSceneSection(current, sceneId, "background", {
            imageDataUrl: map.imageDataUrl,
            imageName: map.name,
          }),
        `${map.name} virou o mapa desta cena.`,
      );
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não deu para abrir a imagem.");
    }
  };

  const importFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    try {
      const imported = await readDocumentFile(file);
      if (imported.kind === "table") {
        setReplacement(imported.document);
        return;
      }
      edit(
        (current) => importScene(current, imported.document),
        `${imported.document.scenes[0]?.name ?? "A cena"} entrou na mesa.`,
      );
      onSceneImported();
    } catch (error) {
      toast(error instanceof DocumentFileError ? error.message : "Não deu para ler o arquivo.");
    }
  };

  return { replacement, setReplacement, dropFiles, importFile };
}
