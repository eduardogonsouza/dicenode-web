import { useEffect, useSyncExternalStore } from "react";
import { GAME_ICON_PREFIX } from "./catalog";

export interface IconShape {
  body: string;
  size: number;
}

export type IconBodies = ReadonlyMap<string, IconShape>;
export type IconSetId = "tabler" | "game";

type IconSetData = (typeof import("@iconify-json/tabler"))["icons"];

const SETS: Record<IconSetId, { prefix: string; load: () => Promise<{ icons: IconSetData }> }> = {
  tabler: { prefix: "", load: () => import("@iconify-json/tabler") },
  game: { prefix: GAME_ICON_PREFIX, load: () => import("@iconify-json/game-icons") },
};

const loaded = new Map<IconSetId, IconBodies>();
const pending = new Map<IconSetId, Promise<void>>();
const listeners = new Set<() => void>();

function readSet({ icons, aliases = {}, width = 16 }: IconSetData, prefix: string): IconBodies {
  const bodies = new Map(
    Object.entries(icons).map(([name, icon]) => [
      prefix + name,
      { body: icon.body, size: icon.width ?? width },
    ]),
  );
  for (const [name, alias] of Object.entries(aliases)) {
    const shape = bodies.get(prefix + alias.parent);
    if (shape) {
      bodies.set(prefix + name, shape);
    }
  }
  return bodies;
}

function loadIconSet(id: IconSetId) {
  if (!pending.has(id)) {
    const { prefix, load } = SETS[id];
    pending.set(
      id,
      load().then(({ icons }) => {
        loaded.set(id, readSet(icons, prefix));
        listeners.forEach((listener) => listener());
      }),
    );
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const iconSetOf = (name: string): IconSetId =>
  name.startsWith(GAME_ICON_PREFIX) ? "game" : "tabler";

export function useIconSet(id: IconSetId, active = true): IconBodies | null {
  const bodies = useSyncExternalStore(subscribe, () => loaded.get(id) ?? null);
  useEffect(() => {
    if (active && !bodies) {
      loadIconSet(id);
    }
  }, [active, bodies, id]);
  return bodies;
}
