import { IconEraser, IconMoon, IconPlus } from "@tabler/icons-react";
import { useId, useState, type CSSProperties, type FocusEvent } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
import { Choice } from "@/components/PaperControls";
import { RestForm } from "@/components/RestForm";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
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
import {
  CHARACTERS_VITAL,
  CHARACTERS_VITAL_LABEL,
  CHARACTERS_VITAL_READING,
  CHARACTERS_VITAL_VALUE,
  VITAL_METER_BASE,
} from "@/components/vitalClasses";
const VITAL_STEP =
  "h-[var(--control-height,34px)] p-0 [font:400_var(--text-md)/1_var(--font-stencil)] text-text bg-bg border border-line-strong hover:not-active:bg-[#000] hover:border-muted max-md:h-11.5 max-md:rounded-sm max-md:not-hover:not-active:bg-raised focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const CHARACTERS_VITAL_INPUT =
  "w-[3ch] min-w-6 min-h-6 p-0 [font:inherit] text-right [text-shadow:inherit] [letter-spacing:inherit] text-inherit bg-transparent border-x-0 border-t-0 border-b-2 border-transparent supports-[field-sizing:content]:w-auto supports-[field-sizing:content]:field-sizing-content focus:border-b-current focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 focus-visible:rounded-[var(--radius-xs)] data-maximum:text-[length:var(--text-md)] data-maximum:text-left data-maximum:text-muted pointer-coarse:not-data-maximum:text-[length:var(--text-vital)]!";
const CHARACTERS_VITAL_MAX = "text-[length:var(--text-md)] text-left text-muted";
const CHARACTERS_TEMP_BADGE =
  "pt-[3px] px-1.5 pb-0.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-raised border border-dashed border-line-strong rounded-sm hover:bg-hover-raised hover:border-muted hover:border-solid focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const CHARACTERS_VITAL_ROW =
  "grid grid-cols-[var(--control-height,34px)_var(--control-height,34px)_minmax(0,1fr)_var(--control-height,34px)_var(--control-height,34px)] gap-1 max-md:grid-cols-[44px_44px_minmax(0,1fr)_44px_44px]";
const CHARACTERS_METER = `${VITAL_METER_BASE} cursor-pointer md:data-unknown:bg-transparent max-md:h-11.5 max-md:bg-raised`;
const CHARACTERS_METER_UNKNOWN =
  "inline-flex items-center justify-center size-full py-0 px-1.5 [font:500_var(--text-xs)/1.2_var(--font-sans)] text-muted bg-transparent border-none whitespace-nowrap [button&]:cursor-pointer [button&]:rounded-[var(--radius-xs)] [button&]:transition-colors [button&]:duration-(--duration-state) [button&]:ease-(--ease-out) [button&]:hover:text-text [button&]:hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const CHARACTERS_METER_RANGE =
  "absolute inset-0 size-full m-0 opacity-0 cursor-pointer appearance-none [&::-webkit-slider-thumb]:w-0.5 [&::-webkit-slider-thumb]:h-[34px] [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:w-0.5 [&::-moz-range-thumb]:h-[34px] [&::-moz-range-thumb]:border-none pointer-coarse:pointer-events-none";
const CHARACTERS_VITALS = "not-[[hidden]]:grid gap-2.5 max-md:gap-4";
const CHARACTERS_TEMP_ACTIONS = "grid grid-cols-2 gap-2 [&_[data-text-button]]:px-2";
const CHARACTERS_TEMP_HINT =
  "col-start-2 -mt-0.5 [font:400_var(--text-hint)/1.3_var(--font-sans)] text-center text-muted";
const CHARACTERS_CARD_FOOT =
  "flex flex-wrap items-center justify-between gap-2 pt-2 [font:400_var(--text-sm)/1_var(--font-sans)] border-t border-line [&_[role=group]]:gap-1 [&_[role=group]]:p-0 [&_[role=group]]:bg-transparent [&_[role=group]]:border-none [&_[role=group]>[aria-pressed=false]]:border [&_[role=group]>[aria-pressed=false]]:border-line-strong";
interface VitalProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  max: CharacterVitals | null;
  onChange: (data: CharacterData) => void;
  onVitals: (diff: VitalsDiff) => void;
}
const RESOURCES = [
  {
    value: "pe-san",
    label: "PE e SAN",
  },
  {
    value: "pd",
    label: "PD",
  },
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
      className={VITAL_STEP}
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
  const [previous, remember] = useState<{
    value: number;
    target: number;
    temp: number;
    targetTemp: number;
  } | null>(null);
  const maxId = useId();
  const spec = VITALS.find((entry) => entry.key === vital);
  const label = spec?.label ?? vital;
  const name = spec?.name ?? vital;
  const current = data.vitals[vital];
  const temp = data.tempVitals[vital];
  const scale = limit ? Math.max(limit, current + temp) : 0;
  const share = (value: number) => (scale ? Math.min(1, value / scale) : 0);
  const step = (delta: number) => () => {
    const absorbed = Math.min(temp, Math.max(0, -delta));
    const target = clampVital(current + delta + absorbed, limit);
    if (absorbed || target !== current)
      remember({ value: current, target, temp, targetTemp: temp - absorbed });
    onVitals({
      [vital]: delta,
    });
  };
  const setCurrent = (value: number) =>
    onVitals({
      [vital]: clampVital(value, limit) - current,
    });
  return (
    <div
      className={CHARACTERS_VITAL}
      data-vital={vital}
      data-low={limit && current <= limit / 4 ? "" : undefined}
    >
      <span className={CHARACTERS_VITAL_LABEL}>
        <b>{label}</b>
        <small>{name}</small>
        {previous && previous.target === current && previous.targetTemp === temp && (
          <button
            className="vital-undo"
            onClick={() => {
              const delta = previous.value - current;
              if (delta < 0 && temp > 0 && onChange) {
                onChange({ ...data, vitals: { ...data.vitals, [vital]: previous.value } });
              } else if (previous.temp !== temp)
                onVitals({ [vital]: delta, [TEMP_OF[vital]]: previous.temp });
              else setCurrent(previous.value);
              remember(null);
            }}
            aria-label={"Desfazer alteração de " + label}
          >
            Desfazer
          </button>
        )}
        <span className={CHARACTERS_VITAL_READING}>
          <span
            className={CHARACTERS_VITAL_VALUE}
            aria-label={`${name}: ${current}${limit !== null ? ` de ${limit}` : ""}`}
          >
            <NumberField
              className={CHARACTERS_VITAL_INPUT}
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
                data-maximum
                className={CHARACTERS_VITAL_INPUT}
                aria-label={`${name} máximo`}
                value={limit}
                placeholder="—"
                min={0}
                onFocus={selectAll}
                onCommit={(next) => onChange(setVitalMax(data, vital, next, limit))}
              />
            ) : (
              <span className={CHARACTERS_VITAL_MAX}>{limit ?? "—"}</span>
            )}
          </span>
          {temp > 0 && !onEditTemps && <span className={CHARACTERS_TEMP_BADGE}>+{temp}</span>}
          {temp > 0 && onEditTemps && (
            <button
              type="button"
              className={CHARACTERS_TEMP_BADGE}
              aria-label={`+${temp} ${label} temporários: mudar`}
              title="Pontos temporários: tocar para mudar"
              onClick={onEditTemps}
            >
              +{temp}
            </button>
          )}
        </span>
      </span>
      <span className={CHARACTERS_VITAL_ROW}>
        <StepButton step={-5} label={label} onClick={step(-5)} />
        <StepButton step={-1} label={label} onClick={step(-1)} />
        <span
          className={CHARACTERS_METER}
          data-unknown={limit === null || undefined}
          style={
            {
              "--fill": share(current),
              "--temp": share(temp),
            } as CSSProperties
          }
        >
          {limit === null ? (
            onChange ? (
              <button
                type="button"
                className={CHARACTERS_METER_UNKNOWN}
                onClick={() => document.getElementById(maxId)?.focus()}
              >
                Definir máximo
              </button>
            ) : (
              <span className={CHARACTERS_METER_UNKNOWN}>Sem máximo</span>
            )
          ) : (
            limit > 0 && (
              <input
                type="range"
                className={CHARACTERS_METER_RANGE}
                aria-label={`Mudar ${name} arrastando a barra`}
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
      <div className={CHARACTERS_VITALS} hidden={form !== null || undefined}>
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
        <div className={CHARACTERS_TEMP_ACTIONS}>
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
            <>
              <Button
                tone="secondary"
                aria-describedby={sceneEndHint}
                onClick={() => onVitals(clearedTemps(data))}
                className="flex-col"
              >
                <IconEraser aria-hidden="true" />
                Fim da cena
                <small id={sceneEndHint} className={CHARACTERS_TEMP_HINT}>
                  Zera os temporários
                </small>
              </Button>
            </>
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
export function VitalsCard(props: VitalProps) {
  const { data, onChange } = props;
  return (
    <Card label="Vitais">
      <VitalMeters {...props} />
      <div className={CHARACTERS_CARD_FOOT}>
        <span>Recursos</span>
        <Choice
          label="Recursos do agente"
          value={data.resource}
          options={RESOURCES}
          onChange={(resource) =>
            onChange({
              ...data,
              resource,
            })
          }
        />
      </div>
    </Card>
  );
}
