import {
  IconAlertCircle,
  IconArrowBigDownLines,
  IconBattery1,
  IconBrain,
  IconDroplet,
  IconDropletOff,
  IconDroplets,
  IconEarOff,
  IconEyeOff,
  IconFlame,
  IconFlask,
  IconGhost,
  IconHandGrab,
  IconHeartBroken,
  IconHourglass,
  IconMoodSad,
  IconSkull,
  IconSnowflake,
  IconSoup,
  IconStars,
  IconTemperatureMinus,
  IconVirus,
  IconZzz,
  type Icon,
} from "@tabler/icons-react";
import { useConditionEffect } from "@/hooks/characters/useConditionEffect";
import { sameText } from "@/utils/search";
import { readCondition } from "@/utils/systems/conditionEffect";
import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";

const ICONS: ReadonlyArray<[Icon, readonly string[]]> = [
  [IconSkull, ["Morrendo"]],
  [IconDroplet, ["Machucado", "Sangrando"]],
  [IconArrowBigDownLines, ["Caído"]],
  [IconEyeOff, ["Cego", "Ofuscado"]],
  [IconEarOff, ["Surdo"]],
  [IconZzz, ["Inconsciente", "Indefeso"]],
  [IconSnowflake, ["Paralisado", "Imóvel", "Pasmo"]],
  [IconHandGrab, ["Agarrado", "Enredado", "Contido"]],
  [IconMoodSad, ["Abalado", "Frustrado", "Esmorecido"]],
  [IconGhost, ["Apavorado", "Amedrontado"]],
  [IconFlask, ["Envenenado", "Enjoado"]],
  [IconStars, ["Atordoado", "Confuso", "Fascinado"]],
  [IconHourglass, ["Lento"]],
  [IconBattery1, ["Fatigado", "Exausto", "Exaustão", "Fraco", "Debilitado"]],
  [IconBrain, ["Enlouquecendo", "Perturbado"]],
  [IconFlame, ["Em chamas"]],
  [IconVirus, ["Doente"]],
  [IconDroplets, ["Encharcado"]],
  [IconTemperatureMinus, ["Com frio"]],
  [IconSoup, ["Faminto"]],
  [IconDropletOff, ["Desidratado"]],
  [IconHeartBroken, ["De luto"]],
];

const MAX_SHOWN = 6;
const BADGE = 15;

function iconOf(condition: string): Icon {
  const written = readCondition(condition).name;
  return (
    ICONS.find(([, names]) => names.some((name) => sameText(name, written)))?.[0] ?? IconAlertCircle
  );
}

export function ConditionBadges({ conditions, radius }: { conditions: string[]; radius: number }) {
  const effectOf = useConditionEffect();
  return conditions.slice(0, MAX_SHOWN).map((condition, index) => {
    const angle = ((-60 + index * 32) * Math.PI) / 180;
    const x = Math.cos(angle) * (radius + 6);
    const y = Math.sin(angle) * (radius + 6);
    const Glyph = iconOf(condition);
    return (
      <g key={condition} transform={`translate(${x} ${y})`}>
        <title>{[condition, effectOf(condition)].filter(Boolean).join(": ")}</title>
        <circle
          r={BADGE}
          fill={canvasTheme.tokenFill}
          stroke={canvasTheme.outline}
          strokeWidth={2}
        />
        <Glyph
          x={-BADGE * 0.7}
          y={-BADGE * 0.7}
          width={BADGE * 1.4}
          height={BADGE * 1.4}
          color={canvasTheme.chalk}
          stroke={2}
        />
      </g>
    );
  });
}
