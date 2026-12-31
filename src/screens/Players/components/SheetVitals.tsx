import { IconEraser, IconMoon, IconPlus } from "@tabler/icons-react";
import { useId, useState } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { PointsMeter } from "@/components/PointsMeter";
import { Choice } from "@/components/PaperControls";
import { RestForm } from "@/components/RestForm";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { RESOURCE_OPTIONS } from "@/utils/campaigns/resource";
import {
  clampVital,
  hasTempVitals,
  setVitalMax,
  shownVitals,
  VITALS,
  type VitalKey,
} from "@/utils/characters/sheet";
import { TEMP_OF, type VitalsDiff } from "@/utils/characters/vitalsDiff";
import { CreateForm, readCount, type CreateVariant } from "@/components/CreateForm";

interface VitalProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  max: CharacterVitals | null;
  onChange: (data: CharacterData) => void;
  onVitals: (diff: VitalsDiff) => void;
}

interface VitalMeterProps {
  vital: VitalKey;
  data: CharacterData;
  limit: number | null;
  onChange?: (data: CharacterData) => void;
  onVitals: (diff: VitalsDiff) => void;
  onEditTemps?: () => void;
}

export function VitalMeter({
  vital,
  data,
  limit,
  onChange,
  onVitals,
  onEditTemps,
}: VitalMeterProps) {
  const spec = VITALS.find((entry) => entry.key === vital);
  const current = data.vitals[vital];
  const temp = data.tempVitals[vital];
  return (
    <PointsMeter
      id={vital}
      label={spec?.label ?? vital}
      name={spec?.name ?? vital}
      current={current}
      temp={temp}
      limit={limit}
      onDelta={(delta) => onVitals({ [vital]: delta })}
      onRestore={(previous) => {
        const delta = previous.current - current;
        if (delta < 0 && temp > 0 && onChange) {
          onChange({ ...data, vitals: { ...data.vitals, [vital]: previous.current } });
        } else if (previous.temp !== temp) {
          onVitals({ [vital]: delta, [TEMP_OF[vital]]: previous.temp });
        } else {
          onVitals({ [vital]: clampVital(previous.current, limit) - current });
        }
      }}
      onLimit={onChange && ((next) => onChange(setVitalMax(data, vital, next, limit)))}
      onEditTemps={onEditTemps}
    />
  );
}

function TemporaryForm({
  data,
  onVitals,
  onClose,
}: {
  data: CharacterData;
  onVitals: (diff: VitalsDiff) => void;
  onClose: () => void;
}) {
  const shown = shownVitals(data);
  const variants: CreateVariant[] = [
    {
      value: "temporarios",
      label: "Temporários",
      fields: shown.map((key) => ({
        name: key,
        label: `${VITALS.find((entry) => entry.key === key)?.label ?? key} temporários`,
        initial: String(data.tempVitals[key]),
        count: {
          min: 0,
          max: 99,
        },
      })),
    },
  ];
  return (
    <CreateForm
      title="Pontos temporários"
      variants={variants}
      onClose={onClose}
      onSave={(values) =>
        onVitals(
          Object.fromEntries(
            shown
              .map((key) => [key, Math.max(0, readCount(values[key], 0))] as const)
              .filter(([key, value]) => value !== data.tempVitals[key])
              .map(([key, value]) => [TEMP_OF[key], value]),
          ),
        )
      }
    />
  );
}

function clearedTemps(data: CharacterData): VitalsDiff {
  return Object.fromEntries(
    VITALS.filter(({ key }) => data.tempVitals[key] > 0).map(({ key }) => [TEMP_OF[key], 0]),
  );
}

export function VitalMeters({ data, catalog, max, onChange, onVitals }: VitalProps) {
  const [form, setForm] = useState<"temps" | "rest" | null>(null);
  const onEditTemps = () => setForm("temps");
  const closeForm = () => setForm(null);
  const sceneEndHint = useId();
  return (
    <>
      <div className="not-[[hidden]]:grid gap-4" hidden={form !== null || undefined}>
        {shownVitals(data).map((key) => (
          <VitalMeter
            key={key}
            vital={key}
            data={data}
            limit={max ? max[key] : null}
            onChange={onChange}
            onVitals={onVitals}
            onEditTemps={onEditTemps}
          />
        ))}
        <div className="grid grid-cols-2 gap-2">
          <Button tone="secondary" onClick={onEditTemps}>
            <IconPlus aria-hidden="true" />
            Temporários
          </Button>
          {max && (
            <Button tone="secondary" onClick={() => setForm("rest")}>
              <IconMoon aria-hidden="true" />
              Descanso
            </Button>
          )}
          {hasTempVitals(data) && (
            <Button
              tone="secondary"
              aria-describedby={sceneEndHint}
              onClick={() => onVitals(clearedTemps(data))}
              className="flex-col"
            >
              <IconEraser aria-hidden="true" />
              Fim da cena
              <small
                id={sceneEndHint}
                className="-mt-0.5 [font:400_var(--text-hint)/1.3_var(--font-sans)] text-center text-muted"
              >
                Zera os temporários
              </small>
            </Button>
          )}
        </div>
      </div>
      {form === "temps" && <TemporaryForm data={data} onVitals={onVitals} onClose={closeForm} />}
      {form === "rest" && max && (
        <RestForm data={data} catalog={catalog} max={max} onVitals={onVitals} onClose={closeForm} />
      )}
    </>
  );
}

export function VitalsCard({ picksResource, ...props }: VitalProps & { picksResource: boolean }) {
  const { data, onChange } = props;
  return (
    <Card label="Vitais" hideHead="always">
      <VitalMeters {...props} />
      {picksResource && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 [font:400_var(--text-sm)/1_var(--font-sans)] border-t border-line [&_[role=group]]:gap-1 [&_[role=group]]:p-0 [&_[role=group]]:bg-transparent [&_[role=group]]:border-none [&_[role=group]>[aria-pressed=false]]:border [&_[role=group]>[aria-pressed=false]]:border-line-strong">
          <span>Recursos</span>
          <Choice
            label="Recursos do agente"
            value={data.resource}
            options={RESOURCE_OPTIONS}
            onChange={(resource) =>
              onChange({
                ...data,
                resource,
              })
            }
          />
        </div>
      )}
    </Card>
  );
}
