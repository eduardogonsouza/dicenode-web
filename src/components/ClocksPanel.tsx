import { IconMinus, IconPlus, IconTrash } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Card } from "@/components/Card";
import { ClockFace } from "@/components/ClockFace";
import { IconButton } from "@/components/IconButton";
import { Choice, SwitchRow, TextInput, inputClass } from "@/components/PaperControls";
import { NumberField } from "@/components/NumberField";
import { addClock, patchClock, removeClock } from "@/utils/tabletop/model/clocks";
import { addResource, patchResource, removeResource } from "@/utils/tabletop/model/resources";
import { setWorldHour } from "@/utils/tabletop/model/worldHour";
import { MAX_CLOCKS, MAX_RESOURCES } from "@/utils/tabletop/model/limits";
import { createId } from "@/utils/id";
import type { PartyResource, ProgressClock } from "@/types/tabletop";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import styles from "@/styles/tabletop.module.scss";
import sheet from "@/styles/components.module.scss";

interface ClocksPanelProps {
  clocks: ProgressClock[];
  resources: PartyResource[];
  worldHour: number;
  edit: EditDocument;
}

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
    <li className={styles.clocksItem}>
      <ClockFace segments={clock.segments} filled={clock.filled} />
      <div className={styles.clocksBody}>
        <TextInput label="Nome" value={clock.name} onCommit={(name) => patch({ name })} />
        <div className={styles.panelActions}>
          <IconButton
            label={`Esvaziar uma fatia de ${clock.name}`}
            disabled={clock.filled === 0}
            onClick={() => patch({ filled: clock.filled - 1 })}
          >
            <IconMinus aria-hidden="true" />
          </IconButton>
          <span className={styles.clocksCount}>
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
    <li className={styles.clocksBody}>
      <TextInput label="Nome" value={resource.name} onCommit={(name) => patch({ name })} />
      <div className={styles.panelActions}>
        <IconButton
          label={`Tirar 1 de ${resource.name}`}
          onClick={() => patch({ value: resource.value - 1 })}
        >
          <IconMinus aria-hidden="true" />
        </IconButton>
        <NumberField
          aria-label={`Quantidade de ${resource.name}`}
          className={`${inputClass} ${sheet.paperControlsNumberInput}`}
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
    <section className={styles.panelSection} aria-label="Recursos do grupo">
      <h3 className={styles.panelSectionTitle}>Recursos do grupo</h3>
      <form className={styles.panelInline} onSubmit={create}>
        <input
          name="resource"
          aria-label="Nome do recurso"
          placeholder="Balas, bateria, dinheiro…"
          className={inputClass}
          maxLength={80}
        />
        <button
          type="submit"
          className={`${styles.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
          disabled={resources.length >= MAX_RESOURCES}
        >
          Criar
        </button>
      </form>
      {resources.length === 0 ? (
        <p className={sheet.sheetMuted}>
          Fica num canto da tela dos jogadores, sempre à vista: “Balas 4 · Bateria 60”.
        </p>
      ) : (
        <ul className={styles.clocksList}>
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
    <section className={styles.panelSection} aria-label="Hora na história">
      <h3 className={styles.panelSectionTitle}>Hora na história</h3>
      <div className={styles.panelActions}>
        <IconButton
          label="Voltar uma hora"
          onClick={() => edit((current) => setWorldHour(current, hour - 1))}
        >
          <IconMinus aria-hidden="true" />
        </IconButton>
        <span className={styles.clocksCount} aria-live="polite">
          {label}
        </span>
        <IconButton
          label="Avançar uma hora"
          onClick={() => edit((current) => setWorldHour(current, hour + 1))}
        >
          <IconPlus aria-hidden="true" />
        </IconButton>
      </div>
      <p className={sheet.sheetMuted}>
        Cenas com “A escuridão segue a hora” (painel Cena) escurecem sozinhas à noite.
      </p>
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
      <div className={styles.panelBody}>
        <WorldHour hour={worldHour} edit={edit} />
        <PartyResources resources={resources} edit={edit} />
        <section className={styles.panelSection} aria-label="Relógios">
          <h3 className={styles.panelSectionTitle}>Relógios</h3>
          <form className={styles.panelInline} onSubmit={create}>
            <input
              name="clock"
              aria-label="Nome do relógio"
              placeholder="Nome do relógio"
              className={inputClass}
              maxLength={80}
            />
            <button
              type="submit"
              className={`${styles.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
              disabled={clocks.length >= MAX_CLOCKS}
            >
              Criar
            </button>
          </form>
          <Choice label="Fatias" value={segments} options={SEGMENTS} onChange={setSegments} />
          {clocks.length === 0 ? (
            <p className={sheet.sheetMuted}>
              Um relógio enche fatia a fatia: a polícia chega, o ritual termina.
            </p>
          ) : (
            <ul className={styles.clocksList}>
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
