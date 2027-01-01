import { IconEdit } from "@tabler/icons-react";
import { useState } from "react";
import { Card, InlineEditor } from "@/components/Card";
import type { FantasyCardProps } from "@/components/FantasyPieces";
import { Empty } from "@/components/SheetCards";
import { SmallButton } from "@/components/SmallButton";
import type { FantasyDamage, FantasyDefenses } from "@/types/fantasy";
import { DEFENSE_LISTS, hasDefenses } from "@/utils/systems/fantasy/defenses";
import { DAMAGE_TYPES } from "@/utils/systems/fantasy/labels";

const toggled = (types: FantasyDamage[], type: FantasyDamage) =>
  DAMAGE_TYPES.filter((entry) => types.includes(entry) !== (entry === type));

function DefensesEditor({
  defenses,
  onSave,
  onClose,
}: {
  defenses: FantasyDefenses;
  onSave: (defenses: FantasyDefenses) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(defenses);
  return (
    <InlineEditor
      title="Defesas contra dano"
      onCancel={onClose}
      onSave={() => {
        onSave(draft);
        onClose();
      }}
    >
      {DEFENSE_LISTS.map(({ key, label }) => (
        <fieldset key={key} className="m-0 p-0 border-0 min-w-0">
          <legend className="mb-2 p-0 [font:600_var(--text-sm)/1.2_var(--font-sans)]">
            {label}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {DAMAGE_TYPES.map((type) => (
              <SmallButton
                key={type}
                aria-pressed={draft[key].includes(type)}
                onClick={() =>
                  setDraft((current) => ({ ...current, [key]: toggled(current[key], type) }))
                }
              >
                {type}
              </SmallButton>
            ))}
          </div>
        </fieldset>
      ))}
    </InlineEditor>
  );
}

export function FantasyDefensesCard({
  data: { defenses },
  onChange,
}: Pick<FantasyCardProps, "data" | "onChange">) {
  const [editing, setEditing] = useState(false);
  return (
    <Card
      label="Defesas"
      editor={
        editing && (
          <DefensesEditor
            defenses={defenses}
            onSave={(next) => onChange((current) => ({ ...current, defenses: next }))}
            onClose={() => setEditing(false)}
          />
        )
      }
    >
      {hasDefenses(defenses) ? (
        <dl className="grid gap-2 m-0 [&_dd]:m-0">
          {DEFENSE_LISTS.filter(({ key }) => defenses[key].length > 0).map(({ key, label }) => (
            <div key={key}>
              <dt className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
                {label}
              </dt>
              <dd className="[font:500_var(--text-md)/1.35_var(--font-sans)]">
                {defenses[key].join(", ")}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <Empty>Sem resistência, imunidade ou vulnerabilidade a dano.</Empty>
      )}
      <SmallButton onClick={() => setEditing(true)}>
        <IconEdit aria-hidden="true" />
        Marcar defesas
      </SmallButton>
    </Card>
  );
}
