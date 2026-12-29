import { IconRefresh } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { Select } from "@/components/FormControls";
import { Choice, SwitchRow } from "@/components/PaperControls";
import { OptionRow } from "@/components/ToolPanel";
import type { AudioLibraryItem, TriggerRules } from "@/types/tabletop";
import { SOUND_LABELS } from "@/utils/sound/kinds";

const MOMENTS = [
  { value: "enter", label: "Entra" },
  { value: "leave", label: "Sai" },
] as const;

interface TriggerFieldsProps {
  rules: TriggerRules;
  sounds: readonly AudioLibraryItem[];
  onChange: (patch: Partial<TriggerRules>) => void;
}

const marked = (on: boolean) => (on ? true : undefined);

export function TriggerFields({ rules, sounds, onChange }: TriggerFieldsProps) {
  const sound = sounds.find((item) => item.id === rules.soundId);
  return (
    <>
      <OptionRow label="Dispara quando um token">
        <Choice
          label="Dispara quando um token"
          value={rules.onLeave ? "leave" : "enter"}
          options={MOMENTS}
          onChange={(moment) => onChange({ onLeave: marked(moment === "leave") })}
          wide
        />
      </OptionRow>
      <OptionRow label="Som que toca">
        <Select
          aria-label="Som que toca"
          value={sound?.id ?? ""}
          options={[
            { value: "", label: "Sem som" },
            ...sounds.map(({ id, name, kind }) => ({
              value: id,
              label: `${name} (${SOUND_LABELS[kind].toLowerCase()})`,
            })),
          ]}
          onChange={(event) => onChange({ soundId: event.currentTarget.value || undefined })}
        />
      </OptionRow>
      {sound?.kind !== "music" && (
        <SwitchRow
          label="Parar a música"
          checked={rules.stopsMusic === true}
          onChange={(on) => onChange({ stopsMusic: marked(on) })}
        />
      )}
      <SwitchRow
        label="Disparar uma vez só"
        checked={rules.once === true}
        onChange={(on) => onChange({ once: marked(on), spent: undefined })}
      />
      {rules.once && rules.spent && (
        <Button onClick={() => onChange({ spent: undefined })}>
          <IconRefresh aria-hidden="true" />
          Já disparou. Armar de novo
        </Button>
      )}
    </>
  );
}
