import type { CharacterData } from "@/types/character";
import type { VitalKey, VITALS } from "@/utils/characters/sheet";
export function ResourceReadings({
  data,
  keys,
  specs,
}: {
  data: CharacterData;
  keys: VitalKey[];
  specs: typeof VITALS;
}) {
  return (
    <span className="readings">
      {keys.map((key) => (
        <span key={key}>
          {specs.find((s) => s.key === key)?.label} <b>{data.vitals[key]}</b>
        </span>
      ))}
    </span>
  );
}
