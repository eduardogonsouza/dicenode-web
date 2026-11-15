import { IconChevronDown, IconDots, IconListCheck, IconPentagon } from "@tabler/icons-react";
import { PARTS, PartContent, type Part, type PartProps } from "./SheetTabs";
import styles from "@/styles/characters.module.scss";

export type SheetSection = "status" | "pericias" | "mais" | Part;

const [COMBAT, ABILITIES, ...MORE] = PARTS;

const BAR = [
  { value: "status", label: "Status", icon: IconPentagon },
  { value: "pericias", label: "Perícias", icon: IconListCheck },
  COMBAT,
  ABILITIES,
  { value: "mais", label: "Mais", icon: IconDots },
] as const;

interface SheetBarProps {
  section: SheetSection;
  onPick: (section: SheetSection) => void;
}

export function SheetBar({ section, onPick }: SheetBarProps) {
  return (
    <nav className={styles.charactersSheetBar} aria-label="Partes da ficha">
      {BAR.map(({ value, label, icon: PartIcon }) => (
        <button
          key={value}
          type="button"
          aria-current={value === section || undefined}
          onClick={() => onPick(value)}
        >
          <PartIcon aria-hidden="true" />
          {label}
        </button>
      ))}
    </nav>
  );
}

export function SheetMore(props: PartProps) {
  return (
    <div className={styles.charactersSheetMore}>
      {MORE.map(({ value, label, icon: PartIcon }) => (
        <details key={value}>
          <summary>
            <PartIcon aria-hidden="true" />
            {label}
            <IconChevronDown aria-hidden="true" />
          </summary>
          <PartContent part={value} {...props} />
        </details>
      ))}
    </div>
  );
}
