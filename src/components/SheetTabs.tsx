import { Tabs } from "@base-ui/react/tabs";
import {
  IconBackpack,
  IconNotes,
  IconPentagram,
  IconSparkles,
  IconSwords,
} from "@tabler/icons-react";
import type { CharacterData } from "@/types/character";
import type { AttackPlan, RollRequest } from "@/types/dice";
import type { OrdemCatalog } from "@/types/ordem";
import { progression } from "@/utils/characters/progression";
import { AbilitiesCard } from "./SheetAbilities";
import { AttacksCard } from "./SheetAttacks";
import { IdentityCard, type SheetUpdate } from "./SheetCards";
import { ProficienciesCard } from "./SheetProficiencies";
import { InventoryCard } from "./SheetInventory";
import { RitualsCard } from "./SheetRituals";
import styles from "@/styles/characters.module.scss";

export interface PartProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: SheetUpdate;
  onRoll: (request: RollRequest) => void;
  onAttack: (plan: AttackPlan) => void;
}

interface SheetTabsProps extends PartProps {
  part: Part;
  onPartChange: (part: Part) => void;
}

export const PARTS = [
  { value: "combate", label: "Combate", icon: IconSwords },
  { value: "habilidades", label: "Habilidades", icon: IconSparkles },
  { value: "rituais", label: "Rituais", icon: IconPentagram },
  { value: "inventario", label: "Inventário", icon: IconBackpack },
  { value: "descricao", label: "Descrição", icon: IconNotes },
] as const;

export type Part = (typeof PARTS)[number]["value"];

export function isPart(value: string): value is Part {
  return PARTS.some((entry) => entry.value === value);
}

export function SheetTabs({
  data,
  catalog,
  onChange,
  onRoll,
  onAttack,
  part,
  onPartChange,
}: SheetTabsProps) {
  const counts: Record<Part, number> = {
    combate: data.attacks.length,
    habilidades: progression(data, catalog).gains.filter((gain) => !gain.choose).length,
    rituais: data.rituals.length,
    inventario: data.inventory.items.length,
    descricao: 0,
  };
  const cardProps = { data, catalog, onChange };

  return (
    <Tabs.Root
      className={`${styles.charactersParts} @max-[1281px]/sheet:col-span-full @max-[721px]/sheet:col-auto`}
      value={part}
      onValueChange={(value) => onPartChange(value as Part)}
    >
      <Tabs.List className={styles.charactersPartList} aria-label="Partes da ficha">
        {PARTS.map((entry) => (
          <Tabs.Tab key={entry.value} value={entry.value} className={styles.charactersPart}>
            {entry.label}
            {counts[entry.value] > 0 && (
              <span className={styles.charactersPartCount}>{counts[entry.value]}</span>
            )}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {PARTS.map((entry) => (
        <Tabs.Panel key={entry.value} value={entry.value} className={styles.charactersPartPanel}>
          <PartContent part={entry.value} {...cardProps} onRoll={onRoll} onAttack={onAttack} />
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}

export function PartContent({ part, onRoll, onAttack, ...cardProps }: PartProps & { part: Part }) {
  switch (part) {
    case "combate":
      return (
        <>
          <AttacksCard {...cardProps} onRoll={onRoll} onAttack={onAttack} />
          <ProficienciesCard {...cardProps} />
        </>
      );
    case "habilidades":
      return <AbilitiesCard {...cardProps} />;
    case "rituais":
      return <RitualsCard {...cardProps} onRoll={onRoll} />;
    case "inventario":
      return <InventoryCard {...cardProps} />;
    case "descricao":
      return <IdentityCard data={cardProps.data} onChange={cardProps.onChange} />;
  }
}
