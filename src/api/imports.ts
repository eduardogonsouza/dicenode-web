import { apiFetch } from "@/api/client";
import { crisSheetSchema } from "@/utils/character/crisImport";

export function importFromCris(link: string) {
  return apiFetch("/imports/cris", crisSheetSchema, { method: "POST", body: { link } });
}
