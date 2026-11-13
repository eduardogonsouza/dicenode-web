import { IconX } from "@tabler/icons-react";
import { useState } from "react";
import { SearchField } from "@/components/SearchField";
import {
  choiceSlots,
  grantedSkills,
  missingChoices,
  toggleChoice,
} from "@/features/character/draft";
import { plural } from "@/lib/plural";
import { searchBy } from "@/lib/search";
import type { ChoiceSlot } from "@/types/character";
import { skillLabel } from "./WizardOrigin";
import type { StepProps } from "./WizardPage";
import styles from "./characters.module.scss";

const FREE_SLOT = "classe-livres";

interface SlotProps {
  slot: ChoiceSlot;
  chosen: string[];
  taken: ReadonlySet<string>;
  onToggle: (key: string) => void;
}

function SkillOptions({ slot, chosen, taken, onToggle }: SlotProps) {
  return (
    <ul className={styles.wizardSkillOptions}>
      {slot.options.map((skill) => (
        <li key={skill.key}>
          <button
            type="button"
            aria-pressed={chosen.includes(skill.key)}
            disabled={taken.has(skill.key)}
            onClick={() => onToggle(skill.key)}
          >
            {skill.label}
            <small aria-hidden="true">{skill.attribute}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

function FreeSlot(props: SlotProps) {
  const [query, setQuery] = useState("");
  const options = searchBy(props.slot.options, query, [(skill) => skill.label]);
  return (
    <fieldset className={styles.wizardSlot}>
      <legend>Livres: {plural(props.slot.count, "perícia", "perícias")} à sua escolha</legend>
      <SearchField label="Procurar perícia" value={query} onChange={setQuery} />
      <SkillOptions {...props} slot={{ ...props.slot, options }} />
    </fieldset>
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
    <div className={styles.wizardSkills}>
      <div className={styles.wizardKnown}>
        <p className={styles.wizardKnownHead}>
          <span>Seu agente sabe</span>
          <b>{missing > 0 ? `Faltam ${missing}` : "Pronto"}</b>
        </p>
        <ul className={styles.wizardKnownList} aria-label="Perícias do agente">
          {granted.map((key) => (
            <li key={key} data-granted="">
              {skillLabel(key)}
            </li>
          ))}
          {picks.map(({ slot, key }) => (
            <li key={`${slot.key}-${key}`}>
              <button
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
          <fieldset key={slot.key} className={styles.wizardSlot}>
            <legend>{slot.label}</legend>
            <SkillOptions {...props} />
          </fieldset>
        );
      })}
    </div>
  );
}
