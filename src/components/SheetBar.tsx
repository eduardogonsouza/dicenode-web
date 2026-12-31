import {
  IconChevronDown,
  IconDots,
  IconListCheck,
  IconMenu2,
  IconPentagon,
} from "@tabler/icons-react";
import { useShellMenu } from "@/hooks/shellMenu";
import { Button } from "@/components/Button";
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
  const openMenu = useShellMenu();
  return (
    <div className="grid gap-3">
      {mobileParts(props.data)
        .more.map(partEntry)
        .map(({ value, label, icon: PartIcon }) => (
          <details key={value} className="grid gap-3">
            <summary className="grid grid-cols-[auto_1fr_auto] items-center gap-3 min-h-[54px] px-4 [font:700_var(--text-control)/1_var(--font-sans)] list-none text-text bg-surface in-open:bg-brand-soft shadow-md in-open:shadow-[inset_0_0_0_1px_var(--brand)] cursor-pointer [&::-webkit-details-marker]:hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2">
              <PartIcon className="size-5" aria-hidden="true" />
              {label}
              <IconChevronDown
                className="size-5 text-muted in-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <PartContent part={value} {...props} />
          </details>
        ))}
      {openMenu && (
        <Button className="mt-2 w-full" onClick={openMenu}>
          <IconMenu2 aria-hidden="true" />
          Menu do DiceNode
        </Button>
      )}
    </div>
  );
}
