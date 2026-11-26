import { useEffect, useEffectEvent, useRef } from "react";
import { pointInTemplate } from "@/utils/tabletop/stage/shapes";
import type { AreaTemplate, TabletopScene, TokenEntity } from "@/types/tabletop";

interface Seen {
  sceneId: string;
  zones: Set<string>;
  inside: Set<string>;
}

export function useTriggerZones(
  scene: TabletopScene,
  onEnter: (token: TokenEntity, zone: AreaTemplate) => void,
) {
  const seen = useRef<Seen | null>(null);
  const enter = useEffectEvent(onEnter);
  useEffect(() => {
    const zones = scene.templates.filter((template) => template.trigger);
    const before = seen.current?.sceneId === scene.id ? seen.current : null;
    const inside = new Set<string>();
    const entered: Array<[TokenEntity, AreaTemplate]> = [];
    for (const zone of zones) {
      for (const token of scene.tokens) {
        if (!pointInTemplate(zone, token)) {
          continue;
        }
        const key = `${zone.id}:${token.id}`;
        inside.add(key);
        if (before?.zones.has(zone.id) && !before.inside.has(key)) {
          entered.push([token, zone]);
        }
      }
    }
    seen.current = { sceneId: scene.id, zones: new Set(zones.map((zone) => zone.id)), inside };
    entered.forEach(([token, zone]) => enter(token, zone));
  }, [scene]);
}
