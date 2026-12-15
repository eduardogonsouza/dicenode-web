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
import styles from "@/styles/characters.module.scss";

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
    <div className={styles.charactersSheetMore}>
      {mobileParts(props.data)
        .more.map(partEntry)
        .map(({ value, label, icon: PartIcon }) => (
          <details key={value}>
            <summary>
              <PartIcon aria-hidden="true" />
              {label}
              <IconChevronDown aria-hidden="true" />
            </summary>
            <PartContent part={value} {...props} />
          </details>
        ))}
      {rolls && (
        <details>
          <summary>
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
