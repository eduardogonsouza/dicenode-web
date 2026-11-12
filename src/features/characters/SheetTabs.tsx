import { Tabs } from "@base-ui/react/tabs";
import { useState } from "react";
import type { CharacterData } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { OrdemCatalog } from "@/types/ordem";
import { progression } from "./progression";
import { AbilitiesCard } from "./SheetAbilities";
import { AttacksCard } from "./SheetAttacks";
import { IdentityCard, ProficienciesCard } from "./SheetCards";
import { InventoryCard } from "./SheetInventory";
import { RitualsCard } from "./SheetRituals";
import styles from "./characters.module.scss";

interface SheetTabsProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: (data: CharacterData) => void;
  onRoll: (request: RollRequest) => void;
}

const PARTS = [
  { value: "combate", label: "Combate" },
  { value: "habilidades", label: "Habilidades" },
  { value: "rituais", label: "Rituais" },
  { value: "inventario", label: "Inventário" },
  { value: "descricao", label: "Descrição" },
] as const;

type Part = (typeof PARTS)[number]["value"];

export function SheetTabs({ data, catalog, onChange, onRoll }: SheetTabsProps) {
  const [part, setPart] = useState<Part>("combate");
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
      className={styles.charactersParts}
      value={part}
      onValueChange={(value) => setPart(value as Part)}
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
      <Tabs.Panel value="combate" className={styles.charactersPartPanel}>
        <AttacksCard {...cardProps} onRoll={onRoll} />
        <ProficienciesCard {...cardProps} />
      </Tabs.Panel>
      <Tabs.Panel value="habilidades" className={styles.charactersPartPanel}>
        <AbilitiesCard {...cardProps} />
      </Tabs.Panel>
      <Tabs.Panel value="rituais" className={styles.charactersPartPanel}>
        <RitualsCard {...cardProps} onRoll={onRoll} />
      </Tabs.Panel>
      <Tabs.Panel value="inventario" className={styles.charactersPartPanel}>
        <InventoryCard {...cardProps} />
      </Tabs.Panel>
      <Tabs.Panel value="descricao" className={styles.charactersPartPanel}>
        <IdentityCard data={data} onChange={onChange} />
      </Tabs.Panel>
    </Tabs.Root>
  );
}
