import type { CharacterData } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { patente } from "./sheet";
import { effortLimit } from "./spending";
import type { VitalsDiff } from "./vitalsDiff";

export const REST_PLACES = [
  { value: "precaria", label: "Precário", factor: 0.5 },
  { value: "normal", label: "Normal", factor: 1 },
  { value: "confortavel", label: "Confortável", factor: 2 },
  { value: "luxuosa", label: "Luxuoso", factor: 3 },
] as const;

export const REST_DISHES = [
  { value: "", label: "Nenhum" },
  { value: "favorito", label: "Favorito: +2 ao relaxar" },
  { value: "nutritivo", label: "Nutritivo: mais PV ao dormir" },
  { value: "energetico", label: "Energético: mais PE ao dormir" },
] as const;

export interface RestChoice {
  place: string;
  sleep: boolean;
  relax: boolean;
  relaxing: number;
  dish: string;
}

const FAVORITE_DISH_BONUS = 2;

export function restBase(data: CharacterData, catalog: OrdemCatalog): number {
  return data.resource === "pd" ? (patente(data, catalog)?.order ?? 1) : effortLimit(data, catalog);
}

export function restGains(
  data: CharacterData,
  catalog: OrdemCatalog,
  { place, sleep, relax, relaxing, dish }: RestChoice,
): VitalsDiff {
  const factor = REST_PLACES.find((entry) => entry.value === place)?.factor ?? 1;
  const base = restBase(data, catalog);
  const recovered = (extra = 0) => Math.floor(base * (factor + extra));
  const calmed = recovered() + relaxing + (dish === "favorito" ? FAVORITE_DISH_BONUS : 0);
  if (data.resource === "pd") {
    return {
      ...(sleep ? { pv: recovered(dish === "nutritivo" ? 1 : 0) } : {}),
      ...(relax ? { pd: calmed } : {}),
    };
  }
  return {
    ...(sleep
      ? {
          pv: recovered(dish === "nutritivo" ? 1 : 0),
          pe: recovered(dish === "energetico" ? 1 : 0),
        }
      : {}),
    ...(relax ? { san: calmed } : {}),
  };
}
