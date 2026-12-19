import { useState } from "react";
import { IconCheck } from "@tabler/icons-react";
export function StepHelp({ step }: { step: number }) {
  const text = [
    "Qual era a vida do agente antes do paranormal? A origem define as primeiras perícias.",
    "Compare os recursos e as perícias de cada classe.",
    "Intelecto influencia quantas perícias da classe você pode escolher.",
    "As perícias da origem já estão marcadas. Complete as escolhas da classe.",
    "Dê um nome ao agente. Para ajustar uma escolha, selecione a etapa.",
  ];
  return text[step] ? <p className="step-help">{text[step]}</p> : null;
}

export function WizardProgress({
  labels,
  current,
  reachable,
  go,
  values,
  restart,
}: {
  labels: readonly string[];
  current: number;
  reachable: (i: number) => boolean;
  go: (i: number) => void;
  values: (string | null | undefined)[];
  restart: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <aside className="ux steps">
      <button className="step-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          {current + 1} de {labels.length} · {labels[current]}
        </span>
        <span>{open ? "Recolher" : "Revisar"}</span>
      </button>
      <progress max={labels.length} value={current + 1} aria-label="Etapa da ficha" />
      <nav aria-label="Etapas da ficha">
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            disabled={!reachable(i)}
            aria-current={i === current ? "step" : undefined}
            onClick={() => {
              setOpen(false);
              go(i);
            }}
          >
            <b>
              {i + 1}. {label}
              {i < current && <IconCheck size={17} />}
            </b>
            {values[i] && <small>{values[i]}</small>}
          </button>
        ))}
      </nav>

      <button className="start-over" onClick={restart}>
        Começar do zero
      </button>
    </aside>
  );
}
