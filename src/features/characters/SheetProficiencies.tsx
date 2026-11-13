import { IconSchool, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { IconButton } from "@/components/IconButton";
import { PROFICIENCY_OPTIONS, proficiencyLabel } from "@/features/catalog/details";
import { proficienciesOf } from "./sheet";
import { Card, type CatalogProps } from "./SheetCards";
import styles from "./characters.module.scss";

export function ProficienciesCard({ data, catalog, onChange }: CatalogProps) {
  const [open, setOpen] = useState(false);
  const known = proficienciesOf(data, catalog);
  const missing = PROFICIENCY_OPTIONS.filter((option) => !known.includes(option.value));
  const learned = new Set(data.proficiencies);
  const setLearned = (proficiencies: string[]) =>
    onChange((sheet) => ({ ...sheet, proficiencies }));

  return (
    <Card title="Proficiências" meta="o que o agente sabe usar">
      <ul className={styles.charactersTags}>
        {known.map((key) => (
          <li key={key} data-learned={learned.has(key) || undefined}>
            {proficiencyLabel(key)}
            {learned.has(key) && (
              <IconButton
                label={`Esquecer ${proficiencyLabel(key)}`}
                onClick={() => setLearned(data.proficiencies.filter((entry) => entry !== key))}
              >
                <IconX aria-hidden="true" />
              </IconButton>
            )}
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <div>
          <Button tone="outline" onClick={() => setOpen(true)}>
            <IconSchool aria-hidden="true" />
            Aprender proficiência
          </Button>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen} title="Aprender proficiência">
        <p className={styles.charactersHint}>
          A classe dá as primeiras. Outras vêm de poderes, como Armamento Pesado e Proteção Pesada,
          que já contam sozinhos quando estão na ficha, ou de quando o mestre libera.
        </p>
        <ul className={styles.charactersLearnList}>
          {missing.map((option) => (
            <li key={option.value}>
              <span>{option.label}</span>
              <Button
                tone="ink"
                aria-label={`Aprender ${option.label}`}
                onClick={() => setLearned([...data.proficiencies, option.value])}
              >
                <IconSchool aria-hidden="true" />
                Aprender
              </Button>
            </li>
          ))}
        </ul>
      </Dialog>
    </Card>
  );
}
