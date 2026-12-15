import { IconEraser, IconPlus } from "@tabler/icons-react";
import { useId, useState, type CSSProperties, type FocusEvent } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
import { Choice } from "@/components/PaperControls";
import type { CharacterData, CharacterVitals } from "@/types/character";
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

import styles from "@/styles/characters.module.scss";

interface VitalProps {
  data: CharacterData;
  max: CharacterVitals | null;
  onChange: (data: CharacterData) => void;
  onVitals: (diff: VitalsDiff) => void;
}

const RESOURCES = [
  { value: "pe-san", label: "PE e SAN" },
  { value: "pd", label: "PD" },
] as const;

const selectAll = (event: FocusEvent<HTMLInputElement>) => event.currentTarget.select();

function StepButton({
  step,
  label,
  onClick,
}: {
  step: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${step > 0 ? "Somar" : "Tirar"} ${Math.abs(step)} de ${label}`}
      onClick={onClick}
    >
      {step > 0 ? `+${step}` : `−${Math.abs(step)}`}
    </button>
  );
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
  const maxId = useId();
  const spec = VITALS.find((entry) => entry.key === vital);
  const label = spec?.label ?? vital;
  const name = spec?.name ?? vital;
  const current = data.vitals[vital];
  const temp = data.tempVitals[vital];
  const scale = limit ? Math.max(limit, current + temp) : 0;
  const share = (value: number) => (scale ? Math.min(1, value / scale) : 0);
  const step = (delta: number) => () => onVitals({ [vital]: delta });
  const setCurrent = (value: number) => onVitals({ [vital]: clampVital(value, limit) - current });
  return (
    <div
      className={`${styles.charactersVital} max-md:gap-2`}
      data-vital={vital}
      data-low={limit && current <= limit / 4 ? "" : undefined}
    >
      <span className={styles.charactersVitalLabel}>
        <b>{label}</b>
        <small>{name}</small>
        <span className={styles.charactersVitalReading}>
          <span
            className={styles.charactersVitalValue}
            aria-label={`${name}: ${current}${limit !== null ? ` de ${limit}` : ""}`}
          >
            <NumberField
              className={`${styles.charactersVitalInput} pointer-coarse:text-[24px]`}
              aria-label={`${name} atual`}
              value={current}
              min={0}
              max={limit ?? undefined}
              onFocus={selectAll}
              onCommit={setCurrent}
            />
            <span aria-hidden="true">/</span>
            {onChange ? (
              <NumberField
                id={maxId}
                className={`${styles.charactersVitalInput} ${styles.charactersVitalMax}`}
                aria-label={`${name} máximo`}
                value={limit}
                placeholder="—"
                min={0}
                onFocus={selectAll}
                onCommit={(next) => onChange(setVitalMax(data, vital, next, limit))}
              />
            ) : (
              <span className={styles.charactersVitalMax}>{limit ?? "—"}</span>
            )}
          </span>
          {temp > 0 && !onEditTemps && <span className={styles.charactersTempBadge}>+{temp}</span>}
          {temp > 0 && onEditTemps && (
            <button
              type="button"
              className={styles.charactersTempBadge}
              aria-label={`+${temp} ${label} temporários: mudar`}
              title="Pontos temporários: tocar para mudar"
              onClick={onEditTemps}
            >
              +{temp}
            </button>
          )}
        </span>
      </span>
      <span
        className={`${styles.charactersVitalRow} max-md:grid-cols-4 max-md:gap-2 max-md:[&_button]:h-11 max-md:[&_button]:rounded-sm max-md:[&_button:not(:hover,:active)]:bg-raised max-md:[&_button:active]:bg-bg`}
      >
        <StepButton step={-5} label={label} onClick={step(-5)} />
        <StepButton step={-1} label={label} onClick={step(-1)} />
        <span
          className={`${styles.charactersMeter} max-md:before:bg-text max-md:col-span-full max-md:-order-1 max-md:h-8 max-md:bg-raised`}
          data-unknown={limit === null || undefined}
          style={{ "--fill": share(current), "--temp": share(temp) } as CSSProperties}
        >
          {limit === null ? (
            onChange ? (
              <button
                type="button"
                className={styles.charactersMeterUnknown}
                onClick={() => document.getElementById(maxId)?.focus()}
              >
                Definir máximo
              </button>
            ) : (
              <span className={styles.charactersMeterUnknown}>Sem máximo</span>
            )
          ) : (
            limit > 0 && (
              <input
                type="range"
                className={`${styles.charactersMeterRange} pointer-coarse:pointer-events-none`}
                aria-label={`${name} pela barra`}
                min={0}
                max={scale}
                step={1}
                value={current}
                onChange={(event) => setCurrent(Number(event.currentTarget.value))}
              />
            )
          )}
        </span>
        <StepButton step={1} label={label} onClick={step(1)} />
        <StepButton step={5} label={label} onClick={step(5)} />
      </span>
    </div>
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
        count: { min: 0, max: 99 },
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

export function VitalMeters({ data, max, onChange, onVitals }: VitalProps) {
  const [editingTemps, setEditingTemps] = useState(false);
  const onEditTemps = () => setEditingTemps(true);
  const sceneEndHint = useId();
  return (
    <>
      <div className={`${styles.charactersVitals} max-md:gap-6`} hidden={editingTemps || undefined}>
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
        <div className={styles.charactersTempActions}>
          <Button tone="secondary" onClick={onEditTemps}>
            <IconPlus aria-hidden="true" />
            Temporários
          </Button>
          {hasTempVitals(data) && (
            <>
              <Button
                tone="secondary"
                aria-describedby={sceneEndHint}
                onClick={() => onVitals(clearedTemps(data))}
                style={{ flexDirection: "column" }}
              >
                <IconEraser aria-hidden="true" />
                Fim da cena
                <small id={sceneEndHint} className={styles.charactersTempHint}>
                  Zera os temporários
                </small>
              </Button>
            </>
          )}
        </div>
      </div>
      {editingTemps && (
        <TemporaryForm data={data} onVitals={onVitals} onClose={() => setEditingTemps(false)} />
      )}
    </>
  );
}

export function VitalsCard({ data, max, onChange, onVitals }: VitalProps) {
  return (
    <Card label="Vitais">
      <VitalMeters data={data} max={max} onChange={onChange} onVitals={onVitals} />
      <div className={styles.charactersCardFoot}>
        <span>Recursos</span>
        <Choice
          label="Recursos do agente"
          value={data.resource}
          options={RESOURCES}
          onChange={(resource) => onChange({ ...data, resource })}
        />
      </div>
    </Card>
  );
}
