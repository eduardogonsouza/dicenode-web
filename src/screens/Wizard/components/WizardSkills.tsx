import { IconX } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { PickMany } from "@/components/FormControls";
import { SearchField } from "@/components/SearchField";
import { choiceSlots, grantedSkills, missingChoices, toggleChoice } from "@/utils/characters/draft";
import { plural } from "@/utils/format";
import { searchBy } from "@/utils/search";
import type { ChoiceSlot } from "@/types/character";
import { skillLabel } from "./WizardOrigin";
import type { StepProps } from "@/screens/Wizard";

const FREE_SLOT = "classe-livres";

interface SlotProps {
  slot: ChoiceSlot;
  chosen: string[];
  taken: ReadonlySet<string>;
  onToggle: (key: string) => void;
}

function SkillOptions({ slot, chosen, taken, onToggle }: SlotProps) {
  return (
    <PickMany
      label={slot.label}
      chosen={chosen}
      onToggle={onToggle}
      options={slot.options.map((skill) => ({
        value: skill.key,
        label: skill.label,
        detail: skill.attribute,
        disabled: taken.has(skill.key),
      }))}
    />
  );
}

function FreeSlot(props: SlotProps) {
  const [query, setQuery] = useState("");
  const options = searchBy(props.slot.options, query, [(skill) => skill.label]);
  return (
    <SlotBox>
      <legend>Livres: {plural(props.slot.count, "perícia", "perícias")} à sua escolha</legend>
      <SearchField label="Procurar perícia" value={query} onChange={setQuery} />
      <SkillOptions {...props} slot={{ ...props.slot, options }} />
    </SlotBox>
  );
}

export function WizardSkills({ draft, catalog, onChange }: StepProps) {
  const granted = grantedSkills(draft, catalog);
  const slots = choiceSlots(draft, catalog);
  const missing = missingChoices(draft, catalog);
  const picks = slots.flatMap((slot) =>
    (draft.choices[slot.key] ?? []).map((key) => ({ slot, key })),
  );
  const toggle = (slot: ChoiceSlot) => (key: string) => onChange(toggleChoice(draft, slot, key));
  const takenFor = (slot: ChoiceSlot) =>
    new Set([
      ...granted,
      ...picks.filter((pick) => pick.slot.key !== slot.key).map((pick) => pick.key),
    ]);

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="sticky top-0 z-[1] grid gap-2 py-3 px-4 text-text bg-surface border-b border-line-strong shadow-[0_6px_12px_#00000040]">
        <p className="flex justify-between items-baseline m-0 [font:600_var(--text-xs)/1_var(--font-sans)] [&_b]:[font:800_var(--text-md)/1_var(--font-sans)]">
          <span>Seu agente sabe</span>
          <b>{missing > 0 ? `Faltam ${missing}` : "Pronto"}</b>
        </p>
        <ul
          className="flex flex-wrap gap-[5px] m-0 p-0 list-none [&_li[data-granted]]:pt-[5px] [&_li[data-granted]]:px-2.5 [&_li[data-granted]]:pb-1 [&_li[data-granted]]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_li[data-granted]]:bg-raised [&_li[data-granted]]:border [&_li[data-granted]]:border-dashed [&_li[data-granted]]:border-line-strong [&_li[data-granted]]:rounded-[var(--radius-pill)]"
          aria-label="Perícias do agente"
        >
          {granted.map((key) => (
            <li key={key} data-granted="">
              {skillLabel(key)}
            </li>
          ))}
          {picks.map(({ slot, key }) => (
            <li key={`${slot.key}-${key}`}>
              <button
                className="inline-flex items-center gap-1 pt-[5px] pr-2 pb-1 pl-2.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-raised border border-line-strong rounded-[var(--radius-pill)] cursor-pointer hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[13px]"
                type="button"
                aria-label={`Tirar ${skillLabel(key)}`}
                onClick={() => toggle(slot)(key)}
              >
                {skillLabel(key)}
                <IconX aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {slots.map((slot) => {
        const props = {
          slot,
          chosen: draft.choices[slot.key] ?? [],
          taken: takenFor(slot),
          onToggle: toggle(slot),
        };
        return slot.key === FREE_SLOT ? (
          <FreeSlot key={slot.key} {...props} />
        ) : (
          <SlotBox key={slot.key}>
            <legend>{slot.label}</legend>
            <SkillOptions {...props} />
          </SlotBox>
        );
      })}
    </div>
  );
}

function SlotBox({ children }: { children: ReactNode }) {
  return (
    <fieldset className="grid grid-cols-1 gap-2.5 min-w-0 my-0 mx-4 p-0 border-0 [&_legend]:w-full [&_legend]:mb-2 [&_legend]:[padding:0_0_5px] [&_legend]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_legend]:border-b-2 [&_legend]:border-line-strong">
      {children}
    </fieldset>
  );
}
