import { InlineEditor } from "@/components/Card";
import { SHEET_NOTE, ENTRIES } from "@/components/sheetClasses";
import {
  effortLeft,
  effortUnit,
  inEffortUnit,
  type RitualVersion,
} from "@/utils/characters/spending";
import type { CharacterData } from "@/types/character";
import { UseCell } from "./UseCell";

interface CastRitualProps {
  data: CharacterData;
  name: string;
  resistance?: string;
  versions: RitualVersion[];
  difficulty: number;
  limit: number;
  onCast: (version: RitualVersion) => void;
  onClose: () => void;
}

export function CastRitual({
  data,
  name,
  resistance,
  versions,
  difficulty,
  limit,
  onCast,
  onClose,
}: CastRitualProps) {
  const unit = effortUnit(data);
  return (
    <InlineEditor title={`Conjurar ${name}`} onCancel={onClose}>
      <p className={SHEET_NOTE}>
        Você tem {effortLeft(data)} {unit}. Seu limite é {limit} {unit} por turno.
        {resistance && ` Resistência: DT ${difficulty}, ${resistance}.`}
      </p>
      <ul className={ENTRIES}>
        {versions.map((version) => (
          <li
            key={version.label}
            className="grid grid-cols-[minmax(0,1fr)_minmax(120px,auto)] items-center gap-3 p-3 bg-bg border border-line rounded-md"
          >
            <div>
              <p className="m-0 [font:700_var(--text-md)/1.3_var(--font-sans)]">{version.label}</p>
              {version.text && <p className={SHEET_NOTE}>{inEffortUnit(data, version.text)}</p>}
              {version.cost > limit && (
                <p className={SHEET_NOTE}>
                  <b>Passa do seu limite por turno.</b>
                </p>
              )}
            </div>
            <UseCell
              data={data}
              verb="Conjurar"
              subject={`${name}, ${version.label}`}
              cost={version.cost}
              value={version.dice || "sem dados"}
              onUse={() => onCast(version)}
            />
          </li>
        ))}
      </ul>
    </InlineEditor>
  );
}
