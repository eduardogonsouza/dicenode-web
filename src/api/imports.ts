import { apiFetch } from "@/api/client";
import { crisSheetSchema } from "@/utils/characters/crisImport";
import { z } from "zod";

const importedSheet = z
  .looseObject({})
  .transform((original) => ({ original, sheet: crisSheetSchema.parse(original) }));

export function importFromCris(link: string) {
  return apiFetch("/imports/cris", importedSheet, { method: "POST", body: { link } });
}

export async function pictureFromCris(link: string, address: string) {
  const picture = await apiFetch("/imports/cris/picture", z.instanceof(Blob), {
    method: "POST",
    body: { link, address },
    responseType: "blob",
  });
  return new File([picture], "imagem", { type: picture.type });
}
