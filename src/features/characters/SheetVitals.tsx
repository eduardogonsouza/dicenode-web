import { IconEraser, IconPlus } from "@tabler/icons-react";
import { useId, useState, type CSSProperties, type FocusEvent } from "react";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
import { Choice } from "@/components/PaperControls";
import type { CharacterData, CharacterVitals } from "@/types/character";
import {
  adjustVital,
  clearTempVitals,
  hasTempVitals,
  setTempVital,
  setVital,
  setVitalMax,
  shownVitals,
  VITALS,
  type VitalKey,
} from "./sheet";
import { CreateDialog, readCount, type CreateVariant } from "./CreateDialog";
import { Card } from "./SheetCards";
import styles from "./characters.module.scss";

interface VitalProps {
  data: CharacterData;
  max: CharacterVitals | null;
  onChange: (data: CharacterData) => void;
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

function VitalMeter({
  vital,
  data,
  limit,
  onChange,
  onEditTemps,
}: {
  vital: VitalKey;
  data: CharacterData;
  limit: number | null;
  onChange: (data: CharacterData) => void;
  onEditTemps: () => void;
}) {
  const spec = VITALS.find((entry) => entry.key === vital);
  const label = spec?.label ?? vital;
  const name = spec?.name ?? vital;
  const current = data.vitals[vital];
  const temp = data.tempVitals[vital];
  const scale = limit ? Math.max(limit, current + temp) : 0;
  const share = (value: number) => (scale ? Math.min(1, value / scale) : 0);
  const step = (delta: number) => () => onChange(adjustVital(data, vital, delta, limit));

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
              onCommit={(next) => onChange(setVital(data, vital, next, limit))}
            />
            <span aria-hidden="true">/</span>
            <NumberField
              className={`${styles.charactersVitalInput} ${styles.charactersVitalMax}`}
              aria-label={`${name} máximo`}
              value={limit}
              min={0}
              onFocus={selectAll}
              onCommit={(next) => onChange(setVitalMax(data, vital, next, limit))}
            />
          </span>
          {temp > 0 && (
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
              onChange={(event) =>
                onChange(setVital(data, vital, Number(event.currentTarget.value), limit))
              }
            />
          )}
        </span>
        <StepButton step={1} label={label} onClick={step(1)} />
        <StepButton step={5} label={label} onClick={step(5)} />
      </span>
    </div>
  );
}

function TemporaryDialog({
  open,
  onOpenChange,
  data,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: CharacterData;
  onChange: (data: CharacterData) => void;
}) {
  const shown = shownVitals(data);
  const variants: CreateVariant[] = [
    {
      value: "temporarios",
      label: "Temporários",
      fields: shown.map((key) => ({
        name: key,
        label: `${VITALS.find((entry) => entry.key === key)?.label ?? key} temporários`,
        size: "short" as const,
        initial: String(data.tempVitals[key]),
      })),
    },
  ];
  return (
    <CreateDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Pontos temporários"
      submitLabel="Salvar"
      variants={variants}
      onCreate={(values) =>
        onChange(
          shown.reduce(
            (next, key) => setTempVital(next, key, Math.max(0, readCount(values[key], 0))),
            data,
          ),
        )
      }
    />
  );
}

export function VitalMeters({ data, max, onChange }: VitalProps) {
  const [editingTemps, setEditingTemps] = useState(false);
  const sceneEndHint = useId();
  return (
    <div className={styles.charactersVitals}>
      {shownVitals(data).map((key) => (
        <VitalMeter
          key={key}
          vital={key}
          data={data}
          limit={max ? max[key] : null}
          onChange={onChange}
          onEditTemps={() => setEditingTemps(true)}
        />
      ))}
      <div className={styles.charactersTempActions}>
        <Button tone="outline" onClick={() => setEditingTemps(true)}>
          <IconPlus aria-hidden="true" />
          Temporários
        </Button>
        {hasTempVitals(data) && (
          <>
            <Button
              tone="outline"
              aria-describedby={sceneEndHint}
              onClick={() => onChange(clearTempVitals(data))}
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
      <TemporaryDialog
        open={editingTemps}
        onOpenChange={setEditingTemps}
        data={data}
        onChange={onChange}
      />
    </div>
  );
}

export function VitalsCard({ data, max, onChange }: VitalProps) {
  return (
    <Card title="Vitais">
      <VitalMeters data={data} max={max} onChange={onChange} />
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
