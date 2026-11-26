import { updateDocument } from "./operations";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

const DAY = 0;
const TWILIGHT = 0.35;
const NIGHT = 0.7;

export function darknessAt(hour: number): number {
  if (hour >= 7 && hour <= 16) {
    return DAY;
  }
  return hour === 5 || hour === 6 || hour === 17 || hour === 18 ? TWILIGHT : NIGHT;
}

export function setWorldHour(
  document: TabletopDocument,
  hour: number,
): ReversibleDocumentCommand | null {
  const worldHour = ((Math.round(hour) % 24) + 24) % 24;
  const darkness = darknessAt(worldHour);
  return updateDocument(document, (current) => ({
    ...current,
    worldHour,
    scenes: current.scenes.map((scene) =>
      scene.lighting.followsHour && scene.lighting.darkness !== darkness
        ? { ...scene, lighting: { ...scene.lighting, darkness } }
        : scene,
    ),
  }));
}
