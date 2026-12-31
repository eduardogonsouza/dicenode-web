import { IconDice5, IconMinus, IconPlus } from "@tabler/icons-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { ClockFace } from "@/components/ClockFace";
import { IconButton } from "@/components/IconButton";
import { OptionsMenu } from "@/components/OptionsMenu";
import { Choice, PaperInput, PaperNumber } from "@/components/PaperControls";
import { SceneNameField } from "@/components/SceneTabs";
import { DANGER_CLOCK, isDangerClock } from "@/utils/systems/survival/rules";
import { addClock, patchClock, removeClock } from "@/utils/tabletop/model/clocks";
import { addResource, patchResource, removeResource } from "@/utils/tabletop/model/resources";
import { setWorldHour } from "@/utils/tabletop/model/worldHour";
import { MAX_CLOCKS, MAX_RESOURCES } from "@/utils/tabletop/model/limits";
import { createId } from "@/utils/id";
import type { PartyResource, ProgressClock } from "@/types/tabletop";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { PanelNote } from "@/components/PanelText";

interface ClocksPanelProps {
  clocks: ProgressClock[];
  resources: PartyResource[];
  worldHour: number;
  edit: EditDocument;
  onTestDanger?: (clock: ProgressClock) => void;
}

const SEGMENTS = [
  { value: "4", label: "4" },
  { value: "6", label: "6" },
  { value: "8", label: "8" },
] as const;

type Segments = (typeof SEGMENTS)[number]["value"];

function GroupTitle({ children }: { children: ReactNode }) {
  return <h3 className="m-0 [font:700_var(--text-lg)/1.2_var(--font-sans)]">{children}</h3>;
}

interface CounterProps {
  name: string;
  detail?: string;
  visible: boolean;
  onPatch: (values: { name?: string; visible?: boolean }) => void;
  onDelete: () => void;
  children: ReactNode;
}

function Counter({ name, detail, visible, onPatch, onDelete, children }: CounterProps) {
  const [renaming, setRenaming] = useState(false);
  const facts = [detail, visible && "Jogadores veem"].filter(Boolean).join(" · ");
  return (
    <>
      <div className="flex-1 min-w-0">
        {renaming ? (
          <SceneNameField
            label={`Nome de ${name}`}
            name={name}
            onCommit={(next) => onPatch({ name: next })}
            onClose={() => setRenaming(false)}
          />
        ) : (
          <strong className="block [font:600_var(--text-md)/1.35_var(--font-sans)]">{name}</strong>
        )}
        {facts && (
          <p className="m-0 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">{facts}</p>
        )}
      </div>
      {children}
      <OptionsMenu
        label={`Opções de ${name}`}
        triggerClassName="grid flex-none place-items-center size-8 pointer-coarse:size-11 p-0 text-muted bg-transparent border-0 rounded-sm cursor-pointer hover:text-text hover:bg-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-[-2px] [&_svg]:size-[18px]"
        options={[
          {
            label: visible ? "Esconder dos jogadores" : "Mostrar aos jogadores",
            onSelect: () => onPatch({ visible: !visible }),
          },
          { label: "Renomear", onSelect: () => setRenaming(true) },
          { label: `Apagar ${name}`, onSelect: onDelete, danger: true },
        ]}
      />
    </>
  );
}

function ClockRow({
  clock,
  edit,
  onTest,
}: {
  clock: ProgressClock;
  edit: EditDocument;
  onTest?: () => void;
}) {
  const patch = (values: Partial<ProgressClock>) =>
    edit((current) => patchClock(current, clock.id, values));
  const complete = clock.filled === clock.segments;
  return (
    <li
      className="flex items-center gap-1 data-tested:flex-wrap"
      data-tested={onTest ? "" : undefined}
    >
      <button
        type="button"
        className="flex-none mr-2 p-0 bg-transparent border-0 rounded-(--radius-pill) cursor-pointer not-disabled:hover:[&_path:not([data-filled])]:fill-hover-raised disabled:cursor-default focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2"
        aria-label={`Avançar ${clock.name}`}
        disabled={complete}
        onClick={() => patch({ filled: clock.filled + 1 })}
      >
        <ClockFace segments={clock.segments} filled={clock.filled} />
      </button>
      <Counter
        name={clock.name}
        detail={complete ? "Completou" : `${clock.filled} de ${clock.segments}`}
        visible={clock.visible}
        onPatch={patch}
        onDelete={() =>
          edit((current) => removeClock(current, clock.id), `Você apagou ${clock.name}.`)
        }
      >
        <IconButton
          className="bg-transparent border-transparent"
          label={`Voltar ${clock.name}`}
          disabled={clock.filled === 0}
          onClick={() => patch({ filled: clock.filled - 1 })}
        >
          <IconMinus aria-hidden="true" />
        </IconButton>
      </Counter>
      {onTest && (
        <Button className="basis-full mt-1.5" disabled={clock.filled === 0} onClick={onTest}>
          <IconDice5 aria-hidden="true" />
          Testar {clock.name === DANGER_CLOCK.name ? "o Perigo" : clock.name}
        </Button>
      )}
    </li>
  );
}

function ResourceRow({ resource, edit }: { resource: PartyResource; edit: EditDocument }) {
  const patch = (values: Partial<PartyResource>) =>
    edit((current) => patchResource(current, resource.id, values));
  return (
    <li className="flex items-center gap-1 [&_input[data-number]]:w-12 [&_input[data-number]]:text-center">
      <Counter
        name={resource.name}
        visible={resource.visible}
        onPatch={patch}
        onDelete={() =>
          edit((current) => removeResource(current, resource.id), `Você apagou ${resource.name}.`)
        }
      >
        <IconButton
          label={`Tirar 1 de ${resource.name}`}
          onClick={() => patch({ value: resource.value - 1 })}
        >
          <IconMinus aria-hidden="true" />
        </IconButton>
        <PaperNumber
          aria-label={`Quantidade de ${resource.name}`}
          data-number
          value={resource.value}
          onCommit={(value) => patch({ value })}
        />
        <IconButton
          label={`Somar 1 a ${resource.name}`}
          onClick={() => patch({ value: resource.value + 1 })}
        >
          <IconPlus aria-hidden="true" />
        </IconButton>
      </Counter>
    </li>
  );
}

interface CreateCounterProps {
  action: string;
  field: string;
  placeholder: string;
  limit: string | null;
  onCreate: (name: string) => void;
  children?: ReactNode;
}

function CreateCounter({
  action,
  field,
  placeholder,
  limit,
  onCreate,
  children,
}: CreateCounterProps) {
  const [open, setOpen] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) nameRef.current?.focus();
  }, [open]);
  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("name");
    onCreate(input instanceof HTMLInputElement ? input.value.trim().slice(0, 80) : "");
    setOpen(false);
  };

  if (limit) {
    return <PanelNote role="status">{limit}</PanelNote>;
  }
  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <IconPlus aria-hidden="true" />
        {action}
      </Button>
    );
  }
  return (
    <form className="grid gap-2" onSubmit={create}>
      <PaperInput
        ref={nameRef}
        name="name"
        aria-label={field}
        placeholder={placeholder}
        maxLength={80}
      />
      {children}
      <div className="grid grid-cols-2 gap-2">
        <Button tone="ghost" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
        <Button type="submit" tone="primary">
          Criar
        </Button>
      </div>
    </form>
  );
}

function WorldHour({ hour, edit }: { hour: number; edit: EditDocument }) {
  return (
    <section className="grid gap-2 pt-3.5 border-t border-line" aria-label="Hora na história">
      <div className="flex items-center gap-1">
        <span className="flex-1 min-w-0">
          <GroupTitle>Hora na história</GroupTitle>
        </span>
        <IconButton
          label="Voltar uma hora"
          onClick={() => edit((current) => setWorldHour(current, hour - 1))}
        >
          <IconMinus aria-hidden="true" />
        </IconButton>
        <span
          className="min-w-14 text-center [font:400_var(--text-lg)/1_var(--font-stencil)]"
          aria-live="polite"
        >
          {String(hour).padStart(2, "0")}:00
        </span>
        <IconButton
          label="Avançar uma hora"
          onClick={() => edit((current) => setWorldHour(current, hour + 1))}
        >
          <IconPlus aria-hidden="true" />
        </IconButton>
      </div>
      <PanelNote>
        À noite, escurecem sozinhas as cenas com “Escurecer conforme a hora da história” ligado no
        painel Cena.
      </PanelNote>
    </section>
  );
}

export function ClocksPanel({
  clocks,
  resources,
  worldHour,
  edit,
  onTestDanger,
}: ClocksPanelProps) {
  const [segments, setSegments] = useState<Segments>("4");
  return (
    <Card label="Relógios e recursos" title="Relógios">
      <div className="grid gap-3.5">
        {clocks.length === 0 ? (
          <PanelNote>
            Use um relógio para contar até algo acontecer, como a polícia chegar, enchendo uma fatia
            por vez.
          </PanelNote>
        ) : (
          <ul className="m-0 p-0 list-none grid gap-3">
            {clocks.map((clock) => (
              <ClockRow
                key={clock.id}
                clock={clock}
                edit={edit}
                onTest={
                  onTestDanger && isDangerClock(clock) ? () => onTestDanger(clock) : undefined
                }
              />
            ))}
          </ul>
        )}
        <CreateCounter
          action="Criar relógio"
          field="Nome do relógio"
          placeholder="Nome do relógio"
          limit={
            clocks.length >= MAX_CLOCKS
              ? `Limite de ${MAX_CLOCKS} relógios. Apague um para criar outro.`
              : null
          }
          onCreate={(name) =>
            edit((current) =>
              addClock(current, {
                id: createId("clock"),
                name: name || "Relógio",
                segments: Number(segments),
              }),
            )
          }
        >
          <div className="flex items-center justify-between gap-2 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
            Quantas fatias
            <Choice
              label="Quantas fatias"
              value={segments}
              options={SEGMENTS}
              onChange={setSegments}
            />
          </div>
        </CreateCounter>
        <section className="grid gap-3 pt-3.5 border-t border-line" aria-label="Recursos do grupo">
          <GroupTitle>Recursos do grupo</GroupTitle>
          {resources.length === 0 ? (
            <PanelNote>
              Anote o que o grupo gasta, como “Balas 4”, e os jogadores veem num canto da tela
              deles.
            </PanelNote>
          ) : (
            <ul className="m-0 p-0 list-none grid gap-2">
              {resources.map((resource) => (
                <ResourceRow key={resource.id} resource={resource} edit={edit} />
              ))}
            </ul>
          )}
          <CreateCounter
            action="Criar recurso"
            field="Nome do recurso"
            placeholder="Balas, bateria, dinheiro…"
            limit={
              resources.length >= MAX_RESOURCES
                ? `Limite de ${MAX_RESOURCES} recursos. Apague um para criar outro.`
                : null
            }
            onCreate={(name) =>
              edit((current) =>
                addResource(current, { id: createId("resource"), name: name || "Recurso" }),
              )
            }
          />
        </section>
        <WorldHour hour={worldHour} edit={edit} />
      </div>
    </Card>
  );
}
