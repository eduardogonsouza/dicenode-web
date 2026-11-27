import { IconDice5, IconFileText } from "@tabler/icons-react";
import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";
import type { NavNote } from "./campaignNav";

const placeSchema = z.object({ userId: z.string(), to: z.string(), name: z.string() });

type Place = z.output<typeof placeSchema>;

const PLACES = {
  ficha: { key: "dicenode-last-sheet", label: "Ficha", icon: IconFileText, color: "sand" },
  mesa: { key: "dicenode-last-table", label: "Mesa", icon: IconDice5, color: "sand" },
} as const;

type PlaceKind = keyof typeof PLACES;

export function rememberPlace(kind: PlaceKind, place: Place) {
  writeStored(PLACES[kind].key, place);
}

export function recentNotes(userId: string | undefined, pathname: string): NavNote[] {
  return (Object.keys(PLACES) as PlaceKind[]).flatMap((kind) => {
    const { key, label, icon, color } = PLACES[kind];
    const place = readStored(key, placeSchema);
    if (!place || place.userId !== userId || place.to === pathname) return [];
    return [{ key: `ultima-${kind}`, to: place.to, label: `${label}: ${place.name}`, icon, color }];
  });
}
