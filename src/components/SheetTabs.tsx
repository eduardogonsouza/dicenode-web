import { Tabs } from "@base-ui/react/tabs";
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
    <Tabs.Root
      className="grid content-start min-w-0"
      value={part}
      onValueChange={(value) => onPartChange(value as Part)}
    >
      <Tabs.List
        data-sheet-parts
        className="flex items-end gap-[3px] px-2 overflow-x-auto [scrollbar-width:none] in-data-sections:hidden"
        aria-label="Partes da ficha"
      >
        {PARTS.map((entry) => (
          <Tabs.Tab
            key={entry.value}
            value={entry.value}
            className="inline-flex flex-none items-baseline gap-1.5 pt-[9px] px-2.5 pb-2 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-surface border border-line-strong border-b-0 rounded-t-md [transition:color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] not-aria-selected:hover:bg-hover aria-selected:bg-brand-soft aria-selected:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          >
            {entry.label}
            {counts[entry.value] > 0 && (
              <span className="[font:400_var(--text-xs)/1_var(--font-stencil)] tracking-normal">
                {counts[entry.value]}
              </span>
            )}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {PARTS.map((entry) => (
        <Tabs.Panel
          key={entry.value}
          value={entry.value}
          className="not-[[hidden]]:grid gap-[18px] min-w-0 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
        >
          <PartContent part={entry.value} {...cardProps} />
        </Tabs.Panel>
      ))}
    </Tabs.Root>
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
