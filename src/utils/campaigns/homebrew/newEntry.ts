import type { CreatedValues } from "@/types/character";
import type { CatalogEntry, HomebrewKind } from "@/types/ordem";
import { homebrewValues } from "./homebrew";
import { startingValues } from "./homebrewDefaults";

export function firstValues(kind: HomebrewKind, from?: CatalogEntry): CreatedValues {
  return startingValues(kind, from ? { ...homebrewValues(from), base: "" } : {});
}
