import { PartTabs } from "@/components/PartTabs";
import {
  IconBackpack,
  IconNotes,
  IconPentagram,
  IconSparkles,
  IconSwords,
} from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { CharacterData } from "@/types/character";
import type { AttackPlan, RollRequest } from "@/types/dice";
import type { OrdemCatalog } from "@/types/ordem";
import { progression } from "@/utils/characters/progression";
import type { ResourceUse } from "@/utils/characters/spending";
import { AbilitiesCard } from "./SheetAbilities";
import { AttacksCard } from "./SheetAttacks";
import { IdentityCard, type SheetUpdate } from "./SheetCards";
import { ProficienciesCard } from "./SheetProficiencies";
import { InventoryCard } from "./SheetInventory";
import { RitualsCard } from "./SheetRituals";

export interface PartProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: SheetUpdate;
  onRoll: (request: RollRequest) => void;
  onAttack: (plan: AttackPlan) => void;
  testTotal: (plan: AttackPlan) => number | undefined;
  onUse: (use: ResourceUse) => void;
  momentBonus?: ReactNode;
}

interface SheetTabsProps extends PartProps {
  part: Part;
  onPartChange: (part: Part) => void;
}

export const PARTS = [
  { value: "combate", label: "Combate", icon: IconSwords },
  { value: "rituais", label: "Rituais", icon: IconPentagram },
  { value: "habilidades", label: "Habilidades", icon: IconSparkles },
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
  part,
  onPartChange,
  ...actions
}: SheetTabsProps) {
  const counts: Record<Part, number> = {
    combate: data.attacks.length,
    habilidades: progression(data, catalog).gains.filter((gain) => !gain.choose).length,
    rituais: data.rituals.length,
    inventario: data.inventory.items.length,
    descricao: 0,
  };
  const cardProps = { data, catalog, onChange, ...actions };

  return (
    <PartTabs
      parts={PARTS}
      counts={counts}
      part={part}
      onPartChange={onPartChange}
      render={(value) => <PartContent part={value} {...cardProps} />}
    />
  );
}

export function PartContent({
  part,
  onRoll,
  onAttack,
  testTotal,
  onUse,
  momentBonus,
  ...cardProps
}: PartProps & { part: Part }) {
  switch (part) {
    case "combate":
      return (
        <>
          <AttacksCard
            {...cardProps}
            onRoll={onRoll}
            onAttack={onAttack}
            testTotal={testTotal}
            momentBonus={momentBonus}
          />
          <ProficienciesCard {...cardProps} />
        </>
      );
    case "habilidades":
      return <AbilitiesCard {...cardProps} onUse={onUse} />;
    case "rituais":
      return <RitualsCard {...cardProps} onRoll={onRoll} onUse={onUse} />;
    case "inventario":
      return <InventoryCard {...cardProps} />;
    case "descricao":
      return <IdentityCard data={cardProps.data} onChange={cardProps.onChange} />;
  }
}
