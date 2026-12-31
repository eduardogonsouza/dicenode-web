import { useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { NumberField } from "@/components/NumberField";
import { StepButton } from "@/screens/Players/components/StepButton";
import { isCritical } from "@/utils/systems/blockSheet";
import { clampVital } from "@/utils/characters/sheet";

function VitalStep({ step, label, onClick }: { step: number; label: string; onClick: () => void }) {
  return (
    <StepButton
      aria-label={`${step > 0 ? "Somar" : "Tirar"} ${Math.abs(step)} de ${label}`}
      onClick={onClick}
    >
      {step > 0 ? `+${step}` : `−${Math.abs(step)}`}
    </StepButton>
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

interface PointsMeterProps {
  id: string;
  label: string;
  name: string;
  current: number;
  temp: number;
  limit: number | null;
  menu?: ReactNode;
  aside?: ReactNode;
  onDelta: (delta: number) => void;
  onRestore: (previous: { current: number; temp: number }) => void;
  onLimit?: (limit: number) => void;
  onEditTemps?: () => void;
}

export function PointsMeter({
  id,
  label,
  name,
  current,
  temp,
  limit,
  menu,
  aside,
  onDelta,
  onRestore,
  onLimit,
  onEditTemps,
}: PointsMeterProps) {
  const [previous, remember] = useState<{
    value: number;
    target: number;
    temp: number;
    targetTemp: number;
  } | null>(null);
  const maxId = useId();
  const scale = limit ? Math.max(limit, current + temp) : 0;
  const share = (value: number) => `${scale ? Math.min(100, (value / scale) * 100) : 0}%`;
  const undoable = previous !== null && previous.target === current && previous.targetTemp === temp;
  const step = (delta: number) => () => {
    const absorbed = Math.min(temp, Math.max(0, -delta));
    const target = clampVital(current + delta + absorbed, limit);
    if (absorbed || target !== current)
      remember({ value: current, target, temp, targetTemp: temp - absorbed });
    onDelta(delta);
  };
  const setCurrent = (value: number) => onDelta(clampVital(value, limit) - current);
  return (
    <div
      className="grid gap-2 [font-family:var(--font-sans)] text-[length:var(--text-md)] font-medium"
      data-vital={id}
      data-low={isCritical(id, current, limit) ? "" : undefined}
    >
      <span className="flex flex-wrap items-center gap-y-0.5 gap-x-2">
        <span className="min-w-0 leading-[1.35] wrap-anywhere">
          <b className="font-bold">{label}</b>{" "}
          {!undoable && name !== label && (
            <small className="text-[length:var(--text-sm)] text-muted">{name}</small>
          )}
        </span>
        {aside}
        {undoable && (
          <button
            type="button"
            className="min-h-6.5 pointer-coarse:min-h-11 pointer-coarse:-my-[9px] p-0 [font:600_var(--text-sm)/1_var(--font-sans)] text-text bg-transparent border-0 underline underline-offset-4 cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
            onClick={() => {
              onRestore({ current: previous.value, temp: previous.temp });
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
            {onLimit ? (
              <VitalNumber
                id={maxId}
                maximum
                aria-label={`${name} máximo`}
                value={limit}
                placeholder="—"
                onCommit={onLimit}
              />
            ) : (
              <span className="text-[length:var(--text-control)] text-left text-muted">
                {limit ?? "—"}
              </span>
            )}
          </span>
          {temp > 0 && <TempBadge temp={temp} label={label} onEdit={onEditTemps} />}
          {menu}
        </span>
      </span>
      <span className="flex items-center gap-2">
        <VitalStep step={-5} label={label} onClick={step(-5)} />
        <VitalStep step={-1} label={label} onClick={step(-1)} />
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
            <UnknownMeter onDefine={onLimit && (() => document.getElementById(maxId)?.focus())} />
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
        <VitalStep step={1} label={label} onClick={step(1)} />
        <VitalStep step={5} label={label} onClick={step(5)} />
      </span>
    </div>
  );
}
