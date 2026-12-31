import { createObjectItem, deleteObjectItem, updateObjectItem, uploadAsset } from "@/api/archive";
import { createCampaignEntry } from "@/api/campaignBestiary";
import { createHomebrew } from "@/api/campaignHomebrew";
import { createCharacter } from "@/api/characters";
import { whenFree } from "@/api/whenFree";
import { saveCreature } from "@/hooks/archive/mutations";
import { uploadImage } from "@/hooks/archive/queries";
import type { ObjectItemDraft } from "@/types/archive";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import type { RawItem, Reading } from "@/types/transfer";
import { sameText } from "@/utils/search";
import { OBJECT_IMAGE_SIZE, TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import { readAnyAgent } from "@/utils/transfer/agents";
import { objectSide, objectSize, readCreature, readObject } from "@/utils/transfer/bestiary";
import { readBrew } from "@/utils/transfer/brewJson";
import { catalogRefs, type HomebrewRefs } from "@/utils/transfer/homebrew";
import { fileFromDataUrl, imageIdsOf, swapImages } from "@/utils/transfer/images";

export type ImportTarget =
  | { kind: "agentes"; campaignId: string | null }
  | { kind: "criaturas" | "objetos"; campaignId: string | null }
  | { kind: "homebrew"; campaignId: string; system: string };

interface Uploaded {
  assetId: string;
  width?: number;
  height?: number;
}

export interface ImportSession {
  target: ImportTarget;
  catalog: OrdemCatalog;
  images: ReadonlyMap<string, string>;
  uploads: Map<string | File, Uploaded>;
  created: CatalogEntry[];
  awaited: (kind: "class" | "power", name: string) => boolean;
}

export class ImportItemError extends Error {}

function draftOf<T>({ draft, problem }: Reading<T>): T {
  if (!draft) throw new ImportItemError(problem ?? "Não deu para ler este item");
  return draft;
}

async function uploadOnce(
  { uploads }: ImportSession,
  key: string | File,
  upload: () => Promise<Uploaded>,
) {
  const known = uploads.get(key);
  if (known) return known;
  const made = await whenFree(upload);
  uploads.set(key, made);
  return made;
}

async function carriedImages(item: RawItem, session: ImportSession) {
  const ids = new Map<string, string>();
  let lost = 0;
  for (const id of imageIdsOf(item)) {
    const dataUrl = session.images.get(id);
    if (!dataUrl) continue;
    try {
      const { assetId } = await uploadOnce(session, id, async () => {
        const file = await fileFromDataUrl(id, dataUrl);
        return { assetId: (await uploadAsset(file, file.name)).id };
      });
      ids.set(id, assetId);
    } catch {
      lost += 1;
    }
  }
  return { ids, lost };
}

function sessionRefs({ catalog, created, awaited }: ImportSession): HomebrewRefs {
  const book = catalogRefs(catalog);
  const find = (kind: "class" | "power", name: string, fallback: string | null) => {
    const made = created.find((entry) => entry.kind === kind && sameText(entry.name, name));
    if (made) return made.slug;
    if (awaited(kind, name)) throw new ImportItemError(`Depende de “${name}”, que não entrou.`);
    return fallback;
  };
  return {
    classId: (name) => find("class", name, book.classId(name)),
    powerId: (name) => find("power", name, book.powerId(name)),
  };
}

async function saveObject(campaignId: string | null, draft: ObjectItemDraft & { name: string }) {
  if (!campaignId) return whenFree(() => createObjectItem(draft));
  const { object } = await whenFree(() =>
    createCampaignEntry(campaignId, "objects", { name: draft.name }),
  );
  if (!object) throw new Error("o objeto da campanha veio incompleto");
  try {
    return await whenFree(() => updateObjectItem(object.id, draft));
  } catch (failure) {
    await whenFree(() => deleteObjectItem(object.id)).catch(() => undefined);
    throw failure;
  }
}

function measured(draft: ObjectItemDraft & { name: string }, picture: Uploaded | null) {
  if (!picture?.width || !picture.height) return draft;
  const { defaultWidth, defaultHeight } = draft;
  const ratio = picture.width / picture.height;
  if (defaultWidth && defaultHeight) return draft;
  if (defaultWidth) return { ...draft, defaultHeight: objectSide(defaultWidth / ratio) };
  if (defaultHeight) return { ...draft, defaultWidth: objectSide(defaultHeight * ratio) };
  return { ...draft, ...objectSize(picture.width, picture.height) };
}

async function postItem(item: RawItem, picture: Uploaded | null, session: ImportSession) {
  const { target, catalog } = session;
  if (target.kind === "homebrew") {
    const draft = draftOf(readBrew(target.system, item, sessionRefs(session)));
    session.created.push(await whenFree(() => createHomebrew(target.campaignId, draft)));
  } else if (target.kind === "agentes") {
    const draft = draftOf(readAnyAgent(item, catalog));
    await whenFree(() => createCharacter({ ...draft, campaignId: target.campaignId }));
  } else if (target.kind === "criaturas") {
    const draft = draftOf(readCreature(item));
    await saveCreature(target.campaignId, draft);
  } else {
    const draft = measured(draftOf(readObject(item)), picture);
    await saveObject(target.campaignId, draft);
  }
}

export async function saveItem(
  item: RawItem,
  picture: File | null,
  session: ImportSession,
): Promise<number> {
  const maxSize = session.target.kind === "objetos" ? OBJECT_IMAGE_SIZE : TOKEN_IMAGE_SIZE;
  const { ids, lost } = await carriedImages(item, session);
  const uploaded = picture
    ? await uploadOnce(session, picture, () => uploadImage(picture, maxSize)).catch(() => null)
    : null;
  await postItem(
    { ...swapImages(item, ids), ...(uploaded ? { imageAssetId: uploaded.assetId } : {}) },
    uploaded,
    session,
  );
  return lost + (picture && !uploaded ? 1 : 0);
}
