import {
  IconChevronDown,
  IconDots,
  IconHistory,
  IconListCheck,
  IconMenu2,
  IconPentagon,
} from "@tabler/icons-react";
import type { ReactNode } from "react";
import { useShellMenu } from "@/hooks/shellMenu";
import { BottomBar, bottomBarItemClass } from "@/components/BottomBar";
import { Button } from "@/components/Button";
import { PARTS, PartContent, type Part, type PartProps } from "./SheetTabs";
import { mobileParts } from "@/utils/characters/sheetParts";
import type { CharacterData } from "@/types/character";

const SHEET_MORE = "grid gap-3 [&>details]:grid [&>details]:gap-3";

const MORE_SUMMARY = [
  "grid grid-cols-[auto_1fr_auto] items-center gap-3 min-h-[54px] px-4",
  "[font:700_var(--text-control)/1_var(--font-sans)] list-none text-text bg-surface shadow-md cursor-pointer",
  "[&::-webkit-details-marker]:hidden focus-visible:outline-solid focus-visible:outline-2",
  "focus-visible:outline-brand focus-visible:outline-offset-2 [&_svg]:size-5 [&_svg:last-child]:text-muted",
  "in-open:bg-brand-soft in-open:shadow-[inset_0_0_0_1px_var(--brand)] in-open:[&_svg:last-child]:rotate-180",
].join(" ");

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
  return (
    <BottomBar label="Partes da ficha">
      {bar.map(({ value, label, icon: PartIcon }) => (
        <button
          key={value}
          type="button"
          className={bottomBarItemClass}
          aria-current={value === section || undefined}
          onClick={() => onPick(value)}
        >
          <PartIcon aria-hidden="true" />
          {label}
        </button>
      ))}
    </BottomBar>
  );
}

export function SheetMore({ rolls, ...props }: PartProps & { rolls?: ReactNode }) {
  const openMenu = useShellMenu();
  return (
    <div className={SHEET_MORE}>
      {mobileParts(props.data)
        .more.map(partEntry)
        .map(({ value, label, icon: PartIcon }) => (
          <details key={value}>
            <summary className={MORE_SUMMARY}>
              <PartIcon aria-hidden="true" />
              {label}
              <IconChevronDown aria-hidden="true" />
            </summary>
            <PartContent part={value} {...props} />
          </details>
        ))}
      {rolls && (
        <details>
          <summary className={MORE_SUMMARY}>
            <IconHistory aria-hidden="true" />
            Rolagens
            <IconChevronDown aria-hidden="true" />
          </summary>
          {rolls}
        </details>
      )}
      {openMenu && (
        <Button className="mt-2 w-full" onClick={openMenu}>
          <IconMenu2 aria-hidden="true" />
          Menu do DiceNode
        </Button>
      )}
    </div>
  );
}
