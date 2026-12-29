import { IconAlertTriangle, IconTrendingUp, type Icon } from "@tabler/icons-react";
import type { HomebrewKind } from "@/types/ordem";
import { homebrewSpec } from "@/utils/catalog/source";

const ICONS: Record<HomebrewKind, Icon> = {
  weapon: homebrewSpec("weapon").icon,
  item: homebrewSpec("item").icon,
  power: homebrewSpec("power").icon,
  ritual: homebrewSpec("ritual").icon,
  condition: IconAlertTriangle,
  upgrade: IconTrendingUp,
  origin: homebrewSpec("origin").icon,
  class: homebrewSpec("class").icon,
  trail: homebrewSpec("trail").icon,
};

export function KindIcon({ kind }: { kind: HomebrewKind }) {
  const Glyph = ICONS[kind];
  return <Glyph aria-hidden="true" />;
}
