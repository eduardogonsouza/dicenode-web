import { IconEraser, IconMoon, IconPlus } from "@tabler/icons-react";
import { useId, useState, type ComponentProps, type CSSProperties } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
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
      className="flex-none size-8.5 max-md:size-11 pointer-coarse:size-11 p-0 text-center [font:400_var(--text-lg)/1_var(--font-stencil)] text-text border rounded-sm not-hover:bg-raised hover:bg-hover-raised not-hover:border-line-strong hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      type="button"
      aria-label={`${step > 0 ? "Somar" : "Tirar"} ${Math.abs(step)} de ${label}`}
      onClick={onClick}
    >
      {step > 0 ? `+${step}` : `−${Math.abs(step)}`}
    </button>
  );
}

function VitalNumber({
  maximum,
  ...props
}: Omit<ComponentProps<typeof NumberField>, "className"> & { maximum?: boolean }) {
  return (
    <NumberField
      {...props}
      className="w-[3ch] min-w-4 h-6.5 pointer-coarse:h-11 pointer-coarse:-my-[9px] p-0 [font:inherit] not-data-maximum:text-right data-maximum:text-left [letter-spacing:inherit] not-data-maximum:text-inherit data-maximum:text-muted data-maximum:text-[length:var(--text-control)] pointer-coarse:not-data-maximum:text-[26px]! bg-transparent border-x-0 border-t-0 border-b-2 border-transparent focus:border-b-current supports-[field-sizing:content]:w-auto supports-[field-sizing:content]:field-sizing-content focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 focus-visible:rounded-[var(--radius-xs)]"
      data-maximum={maximum || undefined}
      min={0}
      onFocus={(event) => event.currentTarget.select()}
    />
  );
}

function TempBadge({ temp, label, onEdit }: { temp: number; label: string; onEdit?: () => void }) {
  const badge = (
    <span className="pt-[3px] px-1.5 pb-0.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text not-in-[button:hover]:bg-raised in-[button:hover]:bg-hover-raised border not-in-[button:hover]:border-dashed not-in-[button:hover]:border-line-strong in-[button:hover]:border-solid in-[button:hover]:border-muted rounded-sm">
      +{temp}
    </span>
  );
  if (!onEdit) return badge;
  return (
    <button
      type="button"
      className="grid place-items-center pointer-coarse:min-w-11 pointer-coarse:min-h-11 pointer-coarse:-my-[9px] p-0 bg-transparent border-0 rounded-sm cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      aria-label={`+${temp} ${label} temporários: mudar`}
      title="Pontos temporários: tocar para mudar"
      onClick={onEdit}
    >
      {badge}
    </button>
  );
}

function UnknownMeter({ onDefine }: { onDefine?: () => void }) {
  const note = (
    <span className="grid place-items-center size-full [font:500_var(--text-xs)/1.2_var(--font-sans)] text-center not-in-[button:hover]:text-muted in-[button:hover]:text-text in-[button:hover]:bg-hover border border-dashed border-line rounded-sm">
      {onDefine ? "Definir máximo" : "Sem máximo"}
    </span>
  );
  if (!onDefine) return note;
  return (
    <button
      type="button"
      className="size-full p-0 bg-transparent border-0 rounded-sm cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      onClick={onDefine}
    >
      {note}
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
  const share = (value: number) => `${scale ? Math.min(100, (value / scale) * 100) : 0}%`;
  const undoable = previous !== null && previous.target === current && previous.targetTemp === temp;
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
      className="grid gap-2 [font-family:var(--font-sans)] text-[length:var(--text-md)] font-medium"
      data-vital={vital}
      data-low={limit && current <= limit / 4 ? "" : undefined}
    >
      <span className="flex flex-wrap items-center gap-y-0.5 gap-x-2">
        <span className="leading-[1.35]">
          <b className="font-bold">{label}</b>{" "}
          {!undoable && <small className="text-[length:var(--text-sm)] text-muted">{name}</small>}
        </span>
        {undoable && (
          <button
            type="button"
            className="min-h-6.5 pointer-coarse:min-h-11 pointer-coarse:-my-[9px] p-0 [font:600_var(--text-sm)/1_var(--font-sans)] text-text bg-transparent border-0 underline underline-offset-4 cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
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
        <span className="inline-flex items-center gap-1.5 ml-auto">
          <span
            className="inline-flex items-baseline h-6.5 [font:400_26px/1_var(--font-stencil)] in-data-low:text-danger"
            aria-label={`${name}: ${current}${limit !== null ? ` de ${limit}` : ""}`}
          >
            <VitalNumber
              aria-label={`${name} atual`}
              value={current}
              max={limit ?? undefined}
              onCommit={setCurrent}
            />
            <span
              className="text-[length:var(--text-control)] text-left text-muted"
              aria-hidden="true"
            >
              /
            </span>
            {onChange ? (
              <VitalNumber
                id={maxId}
                maximum
                aria-label={`${name} máximo`}
                value={limit}
                placeholder="—"
                onCommit={(next) => onChange(setVitalMax(data, vital, next, limit))}
              />
            ) : (
              <span className="text-[length:var(--text-control)] text-left text-muted">
                {limit ?? "—"}
              </span>
            )}
          </span>
          {temp > 0 && <TempBadge temp={temp} label={label} onEdit={onEditTemps} />}
        </span>
      </span>
      <span className="flex items-center gap-2">
        <StepButton step={-5} label={label} onClick={step(-5)} />
        <StepButton step={-1} label={label} onClick={step(-1)} />
        <span className="relative flex flex-1 items-center self-stretch min-w-0 rounded-full has-[[type=range]:focus-visible]:[outline:2px_solid_var(--brand)]">
          {limit !== null && (
            <span
              className="flex flex-1 h-3 p-0.5 bg-bg border border-line-strong rounded-full overflow-hidden"
              style={{ "--fill": share(current), "--temp": share(temp) } as CSSProperties}
            >
              <i className="flex-none w-(--fill) h-full rounded-full in-data-low:bg-danger not-in-data-low:bg-text [transition:width_var(--duration-state)_var(--ease-out)]" />
              {temp > 0 && (
                <i className="flex-none w-(--temp) h-full rounded-full bg-muted shadow-[inset_1px_0_0_var(--bg)] [transition:width_var(--duration-state)_var(--ease-out)]" />
              )}
            </span>
          )}
          {limit === null && (
            <UnknownMeter onDefine={onChange && (() => document.getElementById(maxId)?.focus())} />
          )}
          {limit !== null && limit > 0 && (
            <input
              type="range"
              className="absolute inset-0 size-full m-0 opacity-0 cursor-pointer appearance-none [&::-webkit-slider-thumb]:w-0.5 [&::-webkit-slider-thumb]:h-[34px] [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:w-0.5 [&::-moz-range-thumb]:h-[34px] [&::-moz-range-thumb]:border-none pointer-coarse:pointer-events-none"
              aria-label={`Mudar ${name} arrastando a barra`}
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
