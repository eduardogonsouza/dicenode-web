import { IconMinus, IconPlus, IconTrash } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Card } from "@/components/Card";
import { ClockFace } from "@/components/ClockFace";
import { IconButton } from "@/components/IconButton";
import { Choice, SwitchRow, TextInput, PaperInput, PaperNumber } from "@/components/PaperControls";
import { addClock, patchClock, removeClock } from "@/utils/tabletop/model/clocks";
import { addResource, patchResource, removeResource } from "@/utils/tabletop/model/resources";
import { setWorldHour } from "@/utils/tabletop/model/worldHour";
import { MAX_CLOCKS, MAX_RESOURCES } from "@/utils/tabletop/model/limits";
import { createId } from "@/utils/id";
import type { PartyResource, ProgressClock } from "@/types/tabletop";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import { PANEL_INK, PANEL_INK_SIZE } from "@/components/panelClasses";
import { PanelTitle, PanelNote } from "@/components/PanelText";

interface ClocksPanelProps {
  clocks: ProgressClock[];
  resources: PartyResource[];
  worldHour: number;
  edit: EditDocument;
}

const CLOCKS_LIST = `m-0 p-0 list-none grid gap-3.5`;

const CLOCK_ITEM = "flex items-start gap-3";

const CLOCKS_BODY = "grid flex-1 gap-1.5 min-w-0";

const CLOCKS_COUNT = "[font:700_var(--text-md)/1_var(--font-stencil)]";

const SUBMIT = [
  PANEL_INK,
  PANEL_INK_SIZE,
  "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']",
].join(" ");

const SEGMENTS = [
  { value: "4", label: "4" },
  { value: "6", label: "6" },
  { value: "8", label: "8" },
] as const;

type Segments = (typeof SEGMENTS)[number]["value"];

function ClockRow({ clock, edit }: { clock: ProgressClock; edit: EditDocument }) {
  const patch = (values: Partial<ProgressClock>) =>
    edit((current) => patchClock(current, clock.id, values));
  return (
    <li className={CLOCK_ITEM}>
      <ClockFace segments={clock.segments} filled={clock.filled} />
      <div className={CLOCKS_BODY}>
        <TextInput label="Nome" value={clock.name} onCommit={(name) => patch({ name })} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
          <IconButton
            label={`Esvaziar uma fatia de ${clock.name}`}
            disabled={clock.filled === 0}
            onClick={() => patch({ filled: clock.filled - 1 })}
          >
            <IconMinus aria-hidden="true" />
          </IconButton>
          <span className={CLOCKS_COUNT}>
            {clock.filled}/{clock.segments}
          </span>
          <IconButton
            label={`Encher uma fatia de ${clock.name}`}
            disabled={clock.filled === clock.segments}
            onClick={() => patch({ filled: clock.filled + 1 })}
          >
            <IconPlus aria-hidden="true" />
          </IconButton>
          <IconButton
            label={`Apagar ${clock.name}`}
            onClick={() =>
              edit((current) => removeClock(current, clock.id), `${clock.name} apagado.`)
            }
          >
            <IconTrash aria-hidden="true" />
          </IconButton>
        </div>
        <SwitchRow
          label="Mostrar aos jogadores"
          checked={clock.visible}
          onChange={(visible) => patch({ visible })}
        />
      </div>
    </li>
  );
}

function ResourceRow({ resource, edit }: { resource: PartyResource; edit: EditDocument }) {
  const patch = (values: Partial<PartyResource>) =>
    edit((current) => patchResource(current, resource.id, values));
  return (
    <li className={CLOCKS_BODY}>
      <TextInput label="Nome" value={resource.name} onCommit={(name) => patch({ name })} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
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
        <IconButton
          label={`Apagar ${resource.name}`}
          onClick={() =>
            edit((current) => removeResource(current, resource.id), `${resource.name} apagado.`)
          }
        >
          <IconTrash aria-hidden="true" />
        </IconButton>
      </div>
      <SwitchRow
        label="Mostrar aos jogadores"
        checked={resource.visible}
        onChange={(visible) => patch({ visible })}
      />
    </li>
  );
}

function PartyResources({ resources, edit }: { resources: PartyResource[]; edit: EditDocument }) {
  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("resource");
    if (!(field instanceof HTMLInputElement)) {
      return;
    }
    const name = field.value.trim().slice(0, 80) || "Recurso";
    field.value = "";
    edit((current) => addResource(current, { id: createId("resource"), name }));
  };
  return (
    <section className="grid gap-1 mt-2.5" aria-label="Recursos do grupo">
      <PanelTitle>Recursos do grupo</PanelTitle>
      <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={create}>
        <PaperInput
          name="resource"
          aria-label="Nome do recurso"
          placeholder="Balas, bateria, dinheiro…"
          maxLength={80}
        />
        <button type="submit" className={SUBMIT} disabled={resources.length >= MAX_RESOURCES}>
          Criar
        </button>
      </form>
      {resources.length >= MAX_RESOURCES && (
        <PanelNote role="status">
          Limite de {MAX_RESOURCES} recursos. Apague um para criar outro.
        </PanelNote>
      )}
      {resources.length === 0 ? (
        <PanelNote>
          Anote o que o grupo gasta, como “Balas 4”, e os jogadores veem num canto da tela deles.
        </PanelNote>
      ) : (
        <ul className={CLOCKS_LIST}>
          {resources.map((resource) => (
            <ResourceRow key={resource.id} resource={resource} edit={edit} />
          ))}
        </ul>
      )}
    </section>
  );
}

function WorldHour({ hour, edit }: { hour: number; edit: EditDocument }) {
  const label = `${String(hour).padStart(2, "0")}:00`;
  return (
    <section className="grid gap-1 mt-2.5" aria-label="Hora na história">
      <PanelTitle>Hora na história</PanelTitle>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
        <IconButton
          label="Voltar uma hora"
          onClick={() => edit((current) => setWorldHour(current, hour - 1))}
        >
          <IconMinus aria-hidden="true" />
        </IconButton>
        <span className={CLOCKS_COUNT} aria-live="polite">
          {label}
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

export function ClocksPanel({ clocks, resources, worldHour, edit }: ClocksPanelProps) {
  const [segments, setSegments] = useState<Segments>("4");
  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("clock");
    if (!(field instanceof HTMLInputElement)) {
      return;
    }
    const name = field.value.trim().slice(0, 80) || "Relógio";
    field.value = "";
    edit((current) =>
      addClock(current, { id: createId("clock"), name, segments: Number(segments) }),
    );
  };
  return (
    <Card label="Relógios e recursos">
      <div className="grid gap-1">
        <WorldHour hour={worldHour} edit={edit} />
        <PartyResources resources={resources} edit={edit} />
        <section className="grid gap-1 mt-2.5" aria-label="Relógios">
          <PanelTitle>Relógios</PanelTitle>
          <form className="flex items-center gap-2 [&>input]:flex-1" onSubmit={create}>
            <PaperInput
              name="clock"
              aria-label="Nome do relógio"
              placeholder="Nome do relógio"
              maxLength={80}
            />
            <button type="submit" className={SUBMIT} disabled={clocks.length >= MAX_CLOCKS}>
              Criar
            </button>
          </form>
          {clocks.length >= MAX_CLOCKS && (
            <PanelNote role="status">
              Limite de {MAX_CLOCKS} relógios. Apague um para criar outro.
            </PanelNote>
          )}
          <Choice
            label="Quantas fatias"
            value={segments}
            options={SEGMENTS}
            onChange={setSegments}
          />
          {clocks.length === 0 ? (
            <PanelNote>
              Use um relógio para contar até algo acontecer, como a polícia chegar, enchendo uma
              fatia por vez.
            </PanelNote>
          ) : (
            <ul className={CLOCKS_LIST}>
              {clocks.map((clock) => (
                <ClockRow key={clock.id} clock={clock} edit={edit} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </Card>
  );
}
