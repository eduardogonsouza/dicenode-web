import type { FormEvent, ReactNode } from "react";
import { PanelButton } from "@/components/PanelButton";
import { PaperInput } from "@/components/PaperControls";
import { PointsMeter } from "@/components/PointsMeter";
import { Tags } from "@/components/Tags";
import type { BlockSheet, SheetRoll } from "@/types/blockSheet";
import type { RollRequest } from "@/types/dice";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import { barValues, rollRequest } from "@/utils/systems/blockSheet";

const MAX_CONDITION_NAME = 40;

export function RollPill({
  label,
  detail,
  disabled,
  onClick,
}: {
  label: string;
  detail: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 min-h-8 pointer-coarse:min-h-11 px-3 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-raised border border-line-strong rounded-(--radius-pill) cursor-pointer hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      disabled={disabled}
      onClick={onClick}
    >
      <span className="min-w-0 text-left wrap-anywhere">{label}</span>
      <span className="flex-none [font-family:var(--font-stencil)] text-[length:var(--text-md)] font-normal text-muted">
        {detail}
      </span>
    </button>
  );
}

export function RollPills({
  rolls,
  disabled,
  onRoll,
}: {
  rolls: readonly SheetRoll[];
  disabled?: boolean;
  onRoll: (request: RollRequest) => void;
}) {
  const ready = rolls.flatMap((roll) => {
    const request = rollRequest(roll);
    return request ? [{ ...roll, request }] : [];
  });
  return (
    ready.length > 0 && (
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Rolagens">
        {ready.map(({ id, name, dice, request }) => (
          <RollPill
            key={id}
            label={name}
            detail={dice}
            disabled={disabled}
            onClick={() => onRoll(request)}
          />
        ))}
      </div>
    )
  );
}

export function BarMeters({
  data,
  asides,
  onBars,
}: {
  data: BlockSheet;
  asides?: Partial<Record<string, ReactNode>>;
  onBars: (diff: VitalsDiff) => void;
}) {
  return barValues(data).map(({ id, name, max, current, temp }) => (
    <PointsMeter
      key={id}
      id={id}
      label={name}
      name={name}
      current={current}
      temp={temp}
      limit={max}
      aside={asides?.[id]}
      onDelta={(delta) => onBars({ bars: { [id]: delta } })}
      onRestore={(previous) =>
        onBars({
          bars: { [id]: previous.current - current },
          ...(previous.temp !== temp ? { tempBars: { [id]: previous.temp } } : {}),
        })
      }
    />
  ));
}

export function TypedConditions({
  conditions,
  onAdd,
  onRemove,
}: {
  conditions: readonly string[];
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
}) {
  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("condition");
    if (!(field instanceof HTMLInputElement)) return;
    const name = field.value.trim().slice(0, MAX_CONDITION_NAME);
    field.value = "";
    if (name && !conditions.includes(name)) onAdd(name);
  };
  return (
    <>
      {conditions.length > 0 && (
        <Tags
          label="Condições em efeito"
          items={conditions.map((name) => ({ label: name, onRemove: () => onRemove(name) }))}
        />
      )}
      <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={add}>
        <PaperInput
          name="condition"
          aria-label="Nova condição"
          placeholder="Envenenado, no chão…"
          maxLength={MAX_CONDITION_NAME}
        />
        <PanelButton type="submit">Pôr</PanelButton>
      </form>
    </>
  );
}
