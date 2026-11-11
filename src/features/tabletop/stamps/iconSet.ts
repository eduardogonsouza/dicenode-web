import { useEffect, useState } from "react";

export type IconBodies = ReadonlyMap<string, string>;

let loaded: IconBodies | null = null;
let pending: Promise<IconBodies> | null = null;

export function loadIconSet(): Promise<IconBodies> {
  pending ??= import("@iconify-json/tabler").then(({ icons }) => {
    const bodies = new Map(Object.entries(icons.icons).map(([name, icon]) => [name, icon.body]));
    for (const [name, alias] of Object.entries(icons.aliases ?? {})) {
      const body = bodies.get(alias.parent);
      if (body) {
        bodies.set(name, body);
      }
    }
    loaded = bodies;
    return bodies;
  });
  return pending;
}

export function useIconSet(active = true): IconBodies | null {
  const [bodies, setBodies] = useState(loaded);
  useEffect(() => {
    if (active && !bodies) {
      void loadIconSet().then(setBodies);
    }
  }, [active, bodies]);
  return bodies;
}
