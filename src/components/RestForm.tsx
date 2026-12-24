import { useState } from "react";
import { InlineEditor } from "@/components/Card";
import { Count, Drop, Pick, PickMany, type FormValues } from "@/components/FormControls";
import { readCount } from "@/components/CreateForm";
import { toastUndo } from "@/components/Toaster";
import { SHEET_NOTE } from "@/components/sheetClasses";
import { REST_DISHES, REST_PLACES, restGains } from "@/utils/characters/rest";
import { VITALS } from "@/utils/characters/sheet";
import { applyVitalsDiff, capHeals, type VitalsDiff } from "@/utils/characters/vitalsDiff";
import { undoDiff } from "@/utils/tabletop/model/linkedVitals";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";

const PREVIEW = "m-0 [font:600_var(--text-md)/1.4_var(--font-sans)]";
const PLACE = "[&_[role=group]>button]:basis-2/5";
const MAX_RELAXING = 12;
const SLEEP = "dormir";
const RELAX = "relaxar";

interface RestFormProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  max: CharacterVitals;
  onVitals: (diff: VitalsDiff) => void;
  onClose: () => void;
}

const gainsText = (gains: VitalsDiff) =>
  VITALS.filter(({ key }) => gains[key])
    .map(({ key, label }) => `+${gains[key]} ${label}`)
    .join(" · ");

export function RestForm({ data, catalog, max, onVitals, onClose }: RestFormProps) {
  const [values, setValues] = useState<FormValues>({ place: "normal", relaxing: "1", dish: "" });
  const [actions, setActions] = useState<string[]>([SLEEP, RELAX]);
  const bound = {
    values,
    onSet: (key: string, value: string) => setValues((now) => ({ ...now, [key]: value })),
  };
  const toggle = (action: string) =>
    setActions((now) =>
      now.includes(action) ? now.filter((entry) => entry !== action) : [...now, action],
    );
  const relax = actions.includes(RELAX);
  const offered = restGains(data, catalog, {
    place: values.place ?? "normal",
    sleep: actions.includes(SLEEP),
    relax,
    relaxing: readCount(values.relaxing, 1),
    dish: values.dish ?? "",
  });
  const gains = capHeals(data, offered, max);
  const summary = gainsText(gains);
  const usesPd = data.resource === "pd";

  const rest = () => {
    if (summary) {
      const undo = undoDiff(data, applyVitalsDiff(data, gains));
      onVitals(gains);
      toastUndo(`Descanso: ${summary}.`, () => onVitals(undo));
    }
    onClose();
  };

  return (
    <InlineEditor title="Descanso" saveLabel="Descansar" onCancel={onClose} onSave={rest}>
      <PickMany
        label="O que você fez"
        options={[
          { value: SLEEP, label: "Dormir", detail: usesPd ? "Recupera PV" : "Recupera PV e PE" },
          { value: RELAX, label: "Relaxar", detail: usesPd ? "Recupera PD" : "Recupera SAN" },
        ]}
        chosen={actions}
        onToggle={toggle}
      />
      <div className={PLACE}>
        <Pick {...bound} label="Conforto do lugar" field="place" options={REST_PLACES} />
      </div>
      {relax && (
        <Count
          {...bound}
          label="Quantos relaxaram juntos, com você"
          field="relaxing"
          min={1}
          max={MAX_RELAXING}
        />
      )}
      <Drop
        {...bound}
        label="Prato especial"
        field="dish"
        options={REST_DISHES.filter((dish) => !usesPd || dish.value !== "energetico")}
      />
      <p className={PREVIEW} aria-live="polite">
        {summary || "Nada a recuperar."}
      </p>
      <p className={SHEET_NOTE}>Para mais que isso, como cuidados médicos, mude os pontos à mão.</p>
    </InlineEditor>
  );
}
