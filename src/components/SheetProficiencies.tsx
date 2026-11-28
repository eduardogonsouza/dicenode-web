import { IconSchool } from "@tabler/icons-react";
import { useState } from "react";
import { InlineEditor, PaperCard } from "@/components/PaperCard";
import { Button } from "@/components/Button";
import { PickMany } from "@/components/FormControls";
import { Tags } from "@/components/Tags";
import { PROFICIENCY_OPTIONS, proficiencyLabel } from "@/utils/catalog/details";
import { proficienciesOf } from "@/utils/characters/sheet";
import { type CatalogProps } from "./SheetCards";
import sheet from "@/styles/components.module.scss";

export function ProficienciesCard({ data, catalog, onChange }: CatalogProps) {
  const [open, setOpen] = useState(false);
  const known = proficienciesOf(data, catalog);
  const missing = PROFICIENCY_OPTIONS.filter((option) => !known.includes(option.value));
  const learned = new Set(data.proficiencies);
  const setLearned = (proficiencies: string[]) =>
    onChange((sheet) => ({ ...sheet, proficiencies }));
  const toggleLearned = (key: string) =>
    setLearned(
      learned.has(key)
        ? data.proficiencies.filter((entry) => entry !== key)
        : [...data.proficiencies, key],
    );
  const editor = open && (
    <InlineEditor title="Aprender proficiência" onCancel={() => setOpen(false)}>
      <p className={sheet.sheetMuted}>
        A classe dá as primeiras. Outras vêm de poderes, como Armamento Pesado e Proteção Pesada,
        que já contam sozinhos quando estão na ficha, ou de quando o mestre libera.
      </p>
      <PickMany
        label="Proficiências aprendidas"
        chosen={data.proficiencies}
        onToggle={toggleLearned}
        options={PROFICIENCY_OPTIONS.map((option) => {
          const fromClass = known.includes(option.value) && !learned.has(option.value);
          return {
            value: option.value,
            label: option.label,
            detail: fromClass ? "já sabe" : undefined,
            disabled: fromClass,
          };
        })}
      />
    </InlineEditor>
  );
  return (
    <PaperCard label="Proficiências" meta="o que o agente sabe usar" editor={editor}>
      <Tags
        removeVerb="Esquecer"
        items={known.map((key) => ({
          label: proficiencyLabel(key),
          onRemove: learned.has(key)
            ? () => setLearned(data.proficiencies.filter((entry) => entry !== key))
            : undefined,
        }))}
      />
      {missing.length > 0 && (
        <div>
          <Button tone="secondary" onClick={() => setOpen(true)}>
            <IconSchool aria-hidden="true" />
            Aprender proficiência
          </Button>
        </div>
      )}
    </PaperCard>
  );
}
