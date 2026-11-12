import { useState } from "react";
import { Button } from "@/components/Button";
import { TextButton } from "@/components/TextButton";
import { createId } from "@/lib/id";
import type { CharacterData, ContentRef } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { CreateDialog, type CreateVariant } from "./CreateDialog";
import { EntryCard } from "./EntryCard";
import { progression, trailNex, type Gain } from "./progression";
import { AddBar, Card, useAdding } from "./SheetCards";
import { Locked, PowerPicker, TrailPicker } from "./SheetPickers";
import styles from "./characters.module.scss";

interface AbilitiesProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: (data: CharacterData) => void;
}

const POWER_VARIANTS: CreateVariant[] = [
  {
    value: "poder",
    label: "Poder",
    fields: [
      { name: "name", label: "Nome", required: true },
      { name: "description", label: "O que o poder faz", long: true },
    ],
  },
];

function stepLabel(gain: Gain) {
  if (gain.nex === null) {
    return gain.kind === "origem" ? "Origem" : "Extras";
  }
  return gain.nex === 0 ? "Início" : `${gain.nex}%`;
}

function byStep(gains: Gain[]) {
  return gains.reduce<Array<{ label: string; gains: Gain[] }>>((steps, gain) => {
    const label = stepLabel(gain);
    const last = steps.at(-1);
    if (last?.label === label) {
      last.gains.push(gain);
      return steps;
    }
    return [...steps, { label, gains: [gain] }];
  }, []);
}

function GainRow({
  gain,
  onChoose,
  onRemove,
}: {
  gain: Gain;
  onChoose: (what: "trilha" | "poder") => void;
  onRemove: (index: number) => void;
}) {
  const { choose, powerIndex } = gain;
  return (
    <li>
      <EntryCard
        kind={gain.kind}
        name={gain.name}
        pending={Boolean(choose)}
        quick={
          choose && (
            <Button
              tone="ink"
              aria-label={`Escolher ${choose} do NEX ${gain.nex}%`}
              onClick={() => onChoose(choose)}
            >
              Escolher {choose}
            </Button>
          )
        }
        actions={
          powerIndex !== undefined && (
            <Button
              tone="outline"
              aria-label={`Tirar ${gain.name}`}
              onClick={() => onRemove(powerIndex)}
            >
              Tirar
            </Button>
          )
        }
      >
        {choose ? null : gain.detail || "Sem descrição."}
      </EntryCard>
    </li>
  );
}

export function AbilitiesCard({ data, catalog, onChange }: AbilitiesProps) {
  const adding = useAdding();
  const [choosingTrail, setChoosingTrail] = useState(false);
  const klass = catalog.findClass(data.klass?.id);
  const trail = catalog.findTrail(data.trail?.id);
  const opensTrail = trailNex(catalog, klass?.id);
  const { gains, next } = progression(data, catalog);
  const owned = gains.filter((gain) => !gain.choose).length;

  const addPower = (power: ContentRef) => {
    onChange({ ...data, powers: [...data.powers, power] });
    adding.stop();
  };
  const choose = (what: "trilha" | "poder") =>
    what === "trilha" ? setChoosingTrail(true) : adding.start("catalog");

  return (
    <Card title="Habilidades" meta={`${owned} em uso`}>
      <AddBar catalogLabel="Poder do catálogo" createLabel="Criar poder" onAdd={adding.start} />
      {klass ? (
        <p className={styles.traitsTrailLine}>
          {trail ? (
            <>
              Trilha <b>{trail.name}</b>
              <TextButton onClick={() => setChoosingTrail(true)}>Trocar trilha</TextButton>
            </>
          ) : data.progression.nex < opensTrail ? (
            <Locked>A trilha abre no NEX {opensTrail}%</Locked>
          ) : (
            "Sem trilha ainda."
          )}
        </p>
      ) : (
        <p className={styles.traitsNote}>Escolha uma classe para ver as habilidades.</p>
      )}
      {gains.length > 0 && (
        <ol className={styles.traitsTimeline} aria-label="Habilidades por NEX">
          {byStep(gains).map((step) => (
            <li key={step.label} className={styles.traitsStep}>
              <span
                className={styles.traitsStepLabel}
                data-word={!step.label.endsWith("%") || undefined}
              >
                {step.label}
              </span>
              <ul className={styles.traitsGains}>
                {step.gains.map((gain) => (
                  <GainRow
                    key={gain.key}
                    gain={gain}
                    onChoose={choose}
                    onRemove={(index) =>
                      onChange({ ...data, powers: data.powers.filter((_, at) => at !== index) })
                    }
                  />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
      {next && (
        <p className={styles.traitsNote}>
          Próximo, no NEX {next.nex}%: {next.names.join(", ")}.
        </p>
      )}
      <PowerPicker
        {...adding.control("catalog")}
        data={data}
        catalog={catalog}
        onPick={(power) => addPower({ id: power.id, label: power.name })}
      />
      <CreateDialog
        {...adding.control("create")}
        title="Criar poder"
        variants={POWER_VARIANTS}
        onCreate={(values) =>
          addPower({
            id: createId("poder"),
            label: values.name ?? "",
            ...(values.description ? { description: values.description } : {}),
          })
        }
      />
      <TrailPicker
        open={choosingTrail}
        onOpenChange={setChoosingTrail}
        data={data}
        catalog={catalog}
        onPick={(picked) => {
          onChange({ ...data, trail: picked ? { id: picked.id, label: picked.name } : null });
          setChoosingTrail(false);
        }}
      />
    </Card>
  );
}
