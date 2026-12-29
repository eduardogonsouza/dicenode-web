import { useState } from "react";
import { SearchField } from "@/components/SearchField";
import { choiceSlots, grantedSkills, toggleChoice } from "@/utils/characters/draft";
import { plural } from "@/utils/format";
import { skills } from "@/utils/ordem/skills";
import { searchBy } from "@/utils/search";
import type { ChoiceSlot } from "@/types/character";
import type { AttributeKey, SkillSpec } from "@/types/ordem";
import type { StepProps } from "@/screens/Wizard";

const FREE_SLOT = "classe-livres";

interface SkillGroupProps {
  title: string;
  options: readonly SkillSpec[];
  chosen: readonly string[];
  taken: ReadonlySet<string>;
  attributes: Record<AttributeKey, number>;
  searchable?: boolean;
  onToggle?: (key: string) => void;
}

function SkillGroup({
  title,
  options,
  chosen,
  taken,
  attributes,
  searchable,
  onToggle,
}: SkillGroupProps) {
  const [query, setQuery] = useState("");
  const dice = ({ attribute }: SkillSpec) =>
    attributes[attribute.toLowerCase() as AttributeKey] || 2;
  return (
    <fieldset className="grid grid-cols-1 gap-2.5 min-w-0 m-0 p-0 border-0">
      <legend className="mb-2.5 p-0 [font:600_var(--text-sm)/1.35_var(--font-sans)] text-muted">
        {title}
      </legend>
      {searchable && (
        <SearchField
          className="md:max-w-[320px]"
          tone="desk"
          label="Procurar perícia"
          placeholder="Procurar perícia"
          value={query}
          onChange={setQuery}
        />
      )}
      <div className="flex flex-wrap gap-2 max-w-[660px]">
        {searchBy(options, query, [({ label }) => label]).map((skill) => (
          <button
            key={skill.key}
            type="button"
            className="inline-flex items-center gap-2 min-h-[max(36px,var(--control-height,0px))] px-3.5 max-md:px-3 [font:600_var(--text-sm)/1.35_var(--font-sans)] whitespace-nowrap text-muted bg-surface border border-line rounded-(--radius-pill) [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] enabled:cursor-pointer aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] enabled:aria-pressed:hover:bg-[#b026ff40] enabled:not-aria-pressed:hover:text-text enabled:not-aria-pressed:hover:bg-black enabled:not-aria-pressed:hover:border-line-strong disabled:not-aria-pressed:text-[color:var(--disabled-text)] disabled:not-aria-pressed:bg-[var(--disabled-bg)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
            aria-pressed={chosen.includes(skill.key)}
            disabled={!onToggle || taken.has(skill.key)}
            onClick={() => onToggle?.(skill.key)}
          >
            {skill.label}
            <span className="[font:400_var(--text-xs)/1_var(--font-stencil)]">
              {dice(skill)}d20
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function WizardSkills({ draft, catalog, onChange }: StepProps) {
  const granted = grantedSkills(draft, catalog);
  const picked = (slot: ChoiceSlot) => draft.choices[slot.key] ?? [];
  const slots = choiceSlots(draft, catalog);
  const takenFor = (slot: ChoiceSlot) =>
    new Set([...granted, ...slots.filter(({ key }) => key !== slot.key).flatMap(picked)]);

  return (
    <div className="grid grid-cols-1 gap-5">
      {granted.length > 0 && (
        <SkillGroup
          title="Já vêm com o agente"
          options={skills.filter(({ key }) => granted.includes(key))}
          chosen={granted}
          taken={new Set(granted)}
          attributes={draft.attributes}
        />
      )}
      {slots.map((slot) => (
        <SkillGroup
          key={slot.key}
          title={
            slot.key === FREE_SLOT
              ? `Livres: ${plural(slot.count, "perícia", "perícias")} à sua escolha`
              : slot.label
          }
          options={slot.options}
          chosen={picked(slot)}
          taken={takenFor(slot)}
          attributes={draft.attributes}
          searchable={slot.key === FREE_SLOT}
          onToggle={(key) => onChange(toggleChoice(draft, slot, key))}
        />
      ))}
    </div>
  );
}
