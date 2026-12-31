import { IconDots, IconListCheck, IconPentagon } from "@tabler/icons-react";
import { MoreParts } from "@/components/MoreParts";
import { PointsStrip, SectionBar } from "./SheetBarParts";
import { PARTS, PartContent, type Part, type PartProps } from "./SheetTabs";
import { mobileParts } from "@/utils/characters/sheetParts";
import { shownVitals, VITALS } from "@/utils/characters/sheet";
import type { CharacterData, CharacterVitals } from "@/types/character";

export type SheetSection = "status" | "pericias" | "mais" | Part;

const partEntry = (part: Part) => PARTS.find((entry) => entry.value === part) ?? PARTS[0];

interface SheetBarProps {
  data: CharacterData;
  section: SheetSection;
  onPick: (section: SheetSection) => void;
}

export function SheetBar({ data, section, onPick }: SheetBarProps) {
  const bar = [
    { value: "status", label: "Status", icon: IconPentagon },
    { value: "pericias", label: "Perícias", icon: IconListCheck },
    ...mobileParts(data).bar.map(partEntry),
    { value: "mais", label: "Mais", icon: IconDots },
  ] as const;
  return <SectionBar items={bar} section={section} onPick={onPick} />;
}

export function VitalStrip({ data, max }: { data: CharacterData; max: CharacterVitals | null }) {
  return (
    <PointsStrip
      points={shownVitals(data).map((key) => {
        const spec = VITALS.find((entry) => entry.key === key);
        return {
          id: key,
          label: spec?.label ?? key,
          name: spec?.name,
          current: data.vitals[key],
          max: max?.[key] ?? null,
        };
      })}
    />
  );
}

export function SheetMore(props: PartProps) {
  return (
    <MoreParts
      parts={mobileParts(props.data).more.map(partEntry)}
      render={(value) => <PartContent part={value} {...props} />}
    />
  );
}
