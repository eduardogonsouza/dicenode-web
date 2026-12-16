import { Count, Pick, type SetValue } from "@/components/FormControls";
import { elements } from "@/utils/ordem/skills";
import { DAYS, EXPERIENCE, TURNS } from "@/utils/profile/options";
import type { SectionProps } from "@/utils/profile/sections";
import { SectionCard } from "./SectionCard";
import { VisibilityPick } from "@/components/VisibilityPick";
import { PROFILE_LABEL } from "@/components/profileClasses";

const PROFILE_EDIT_WEEK = [
  "w-full [table-layout:fixed] [border-collapse:separate] [border-spacing:3px] [font:400_var(--text-xs)/1.3_var(--font-sans)]",
  "text-muted [&_th]:font-semibold [&_th[scope=row]]:text-left [&_[data-week-slot]]:block [&_[data-week-slot]]:w-full",
  "[&_[data-week-slot]]:min-w-0 [&_[data-week-slot]]:h-8.5 [&_[data-week-slot]]:cursor-pointer [&_[data-week-slot]]:bg-surface",
  "[&_[data-week-slot]]:[border:1.5px_solid_var(--line)] [&_[data-week-slot][aria-pressed=true]]:bg-brand-soft",
  "[&_[data-week-slot][aria-pressed=true]]:border-brand pointer-coarse:[&_[data-week-slot]]:h-11",
].join(" ");

interface WeekProps {
  slots: string[];
  onToggle: (slot: string) => void;
}

function Week({ slots, onToggle }: WeekProps) {
  return (
    <table className={PROFILE_EDIT_WEEK}>
      <thead>
        <tr>
          <td />
          {DAYS.map(({ value, label }) => (
            <th key={value} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {TURNS.map((turn) => (
          <tr key={turn.value}>
            <th scope="row">{turn.label}</th>
            {DAYS.map((day) => {
              const slot = `${day.value}-${turn.value}`;
              return (
                <td key={slot}>
                  <button
                    data-week-slot=""
                    type="button"
                    aria-pressed={slots.includes(slot)}
                    aria-label={`${day.name} ${turn.when}`}
                    onClick={() => onToggle(slot)}
                  />
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PlaySection({ profile, value, onChange, onSaved }: SectionProps<"play">) {
  const values = {
    experience: value.experience ?? "",
    experienceYears: String(value.experienceYears ?? 0),
    favoriteElement: value.favoriteElement ?? "",
  };
  const set: SetValue = (key, next) =>
    onChange({ ...value, [key]: key === "experienceYears" ? Number(next) : next });
  const toggle = (slot: string) =>
    onChange({
      ...value,
      availability: value.availability.includes(slot)
        ? value.availability.filter((chosen) => chosen !== slot)
        : [...value.availability, slot],
    });
  return (
    <SectionCard
      section="play"
      title="Como eu jogo"
      meta={<VisibilityPick field="play" profile={profile} />}
      body={value}
      onSaved={onSaved}
    >
      <Pick
        label="Tempo de jogo"
        field="experience"
        values={values}
        options={EXPERIENCE}
        onSet={set}
      />
      <Count
        label="Anos de mesa"
        field="experienceYears"
        values={values}
        min={0}
        max={60}
        onSet={set}
      />
      <Pick
        label="Elemento favorito"
        field="favoriteElement"
        values={values}
        options={elements}
        onSet={set}
      />
      <div>
        <span className={PROFILE_LABEL}>Costumo jogar</span>
        <Week slots={value.availability} onToggle={toggle} />
      </div>
    </SectionCard>
  );
}
