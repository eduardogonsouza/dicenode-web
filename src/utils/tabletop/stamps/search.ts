import { searchBy } from "@/utils/search";
import { PORTUGUESE, spokenName } from "./catalog";

const STAMP_RESULTS_LIMIT = 60;

interface StampIcon {
  name: string;
  terms: string;
}

export function stampIcons(names: readonly string[]): StampIcon[] {
  return names.map((name) => ({
    name,
    terms: `${spokenName(name)} ${PORTUGUESE[name] ?? ""}`,
  }));
}

export function searchStamps(icons: readonly StampIcon[], query: string): string[] {
  if (!query.trim()) {
    const known = new Set(icons.map((icon) => icon.name));
    return Object.keys(PORTUGUESE)
      .filter((name) => known.has(name))
      .slice(0, STAMP_RESULTS_LIMIT);
  }
  return searchBy(icons, query, ["terms"])
    .slice(0, STAMP_RESULTS_LIMIT)
    .map((icon) => icon.name);
}
