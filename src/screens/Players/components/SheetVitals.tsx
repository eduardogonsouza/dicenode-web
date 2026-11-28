import { IconEraser, IconPlus } from "@tabler/icons-react";
import { useId, useState, type CSSProperties, type FocusEvent } from "react";
import { PaperCard } from "@/components/PaperCard";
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
      className={styles.charactersVital}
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
              className={styles.charactersVitalInput}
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
                className={`${styles.charactersVitalInput} ${styles.charactersVitalMax}`}
                aria-label={`${name} máximo`}
                value={limit}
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
      <span className={styles.charactersVitalRow}>
        <StepButton step={-5} label={label} onClick={step(-5)} />
        <StepButton step={-1} label={label} onClick={step(-1)} />
        <span
          className={styles.charactersMeter}
          data-unknown={limit === null || undefined}
          style={{ "--fill": share(current), "--temp": share(temp) } as CSSProperties}
        >
          {limit !== null && limit > 0 && (
            <input
              type="range"
              className={styles.charactersMeterRange}
              aria-label={`${name} pela barra`}
              min={0}
              max={scale}
              step={1}
              value={current}
              onChange={(event) => setCurrent(Number(event.currentTarget.value))}
            />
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
      <div className={styles.charactersVitals} hidden={editingTemps || undefined}>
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
    <PaperCard label="Vitais">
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
    </PaperCard>
  );
}
