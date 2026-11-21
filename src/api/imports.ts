import { apiFetch } from "@/api/client";
import { crisSheetSchema } from "@/utils/characters/crisImport";

export function importFromCris(link: string) {
  return apiFetch("/imports/cris", crisSheetSchema, { method: "POST", body: { link } });
}
