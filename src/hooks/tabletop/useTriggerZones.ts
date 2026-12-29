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
  onFire: (token: TokenEntity, zone: AreaTemplate) => void,
) {
  const seen = useRef<Seen | null>(null);
  const fire = useEffectEvent(onFire);
  useEffect(() => {
    const zones = scene.templates.filter((template) => template.trigger);
    const before = seen.current?.sceneId === scene.id ? seen.current : null;
    const inside = new Set<string>();
    const fired: Array<[TokenEntity, AreaTemplate]> = [];
    for (const zone of zones) {
      const crossed = scene.tokens.filter((token) => {
        const key = `${zone.id}:${token.id}`;
        const isInside = pointInTemplate(zone, token);
        if (isInside) {
          inside.add(key);
        }
        const wasInside = before?.inside.has(key) ?? isInside;
        return isInside !== wasInside && isInside !== (zone.onLeave === true);
      });
      const [first] = crossed;
      if (!before?.zones.has(zone.id) || !first || (zone.once && zone.spent)) {
        continue;
      }
      (zone.once ? [first] : crossed).forEach((token) => fired.push([token, zone]));
    }
    seen.current = { sceneId: scene.id, zones: new Set(zones.map((zone) => zone.id)), inside };
    fired.forEach(([token, zone]) => fire(token, zone));
  }, [scene]);
}
