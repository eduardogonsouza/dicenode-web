import { IconChevronDown } from "@tabler/icons-react";
import type { CSSProperties } from "react";
import { Tag } from "@/components/Tags";
import type { CrisAgent } from "@/hooks/characters/useCrisImport";
import type { OrdemCatalog } from "@/types/ordem";
import { importPreview, type PreviewEntry } from "@/utils/characters/crisImport";
import { maxVitals, shownVitals, VITALS, type VitalKey } from "@/utils/characters/sheet";
import { firstLetter, plural } from "@/utils/format";
import { attributes } from "@/utils/ordem/skills";
import { PanelNote } from "@/components/PanelText";

const ORIGIN_LABEL: Record<PreviewEntry["from"], string> = { livro: "Livro", jogador: "Jogador" };

function VitalPreview({
  vital,
  current,
  limit,
}: {
  vital: VitalKey;
  current: number;
  limit: number | null;
}) {
  const spec = VITALS.find((entry) => entry.key === vital);
  const fill = limit ? Math.min(1, current / limit) : 0;
  return (
    <div className="grid gap-[5px] max-md:gap-2" data-vital={vital}>
      <span className="flex flex-wrap items-center gap-y-0.5 gap-x-2 min-h-7 [&_b]:[font:700_var(--text-sm)/1_var(--font-sans)] [&_b]:tracking-[0.08em] [&>small]:[font:400_var(--text-micro)/1_var(--font-sans)] [&>small]:text-muted">
        <b>{spec?.label}</b>
        <small>{spec?.name}</small>
        <span className="inline-flex items-center gap-1.5 ml-auto">
          <span className="inline-flex items-baseline gap-px [font:400_var(--text-vital)/1_var(--font-stencil)] text-text [&>small]:[font:400_var(--text-md)/1_var(--font-sans)] [&>small]:text-muted in-data-low:pt-0.5 in-data-low:px-1.5 in-data-low:pb-px in-data-low:text-danger">
            {current}
            {limit !== null && <small> / {limit}</small>}
          </span>
        </span>
      </span>
      <span
        className="relative grid place-items-center min-w-0 bg-bg border border-line-strong rounded-sm isolate overflow-hidden before:absolute before:inset-[3px] before:rounded-[var(--radius-xs)] before:bg-text before:[clip-path:inset(0_calc(100%-var(--fill)*100%)_0_0)] before:[transition:clip-path_var(--duration-state)_var(--ease-out)] before:pointer-events-none after:absolute after:inset-[3px] after:rounded-[var(--radius-xs)] after:bg-[color-mix(in_srgb,var(--text)_65%,var(--muted))] after:shadow-[inset_1px_0_0_var(--bg)] after:[clip-path:inset(0_calc(100%-(var(--fill)+var(--temp,0))*100%)_0_calc(var(--fill)*100%))] after:[transition:clip-path_var(--duration-state)_var(--ease-out)] after:pointer-events-none data-unknown:border-line data-unknown:border-dashed data-unknown:cursor-default focus-within:[outline:2px_solid_var(--brand)] focus-within:outline-offset-[-1px] md:in-data-[vital=pe]:before:bg-muted md:in-data-[vital=san]:before:bg-[color-mix(in_srgb,var(--text)_55%,var(--raised))] md:in-data-[vital=pd]:before:bg-[color-mix(in_srgb,var(--text)_35%,var(--raised))] h-[34px] cursor-default data-unknown:bg-transparent"
        data-unknown={limit === null || undefined}
        style={{ "--fill": fill } as CSSProperties}
      />
    </div>
  );
}

function PreviewColumn({ title, entries }: { title: string; entries: PreviewEntry[] }) {
  return (
    <section className="min-w-0" aria-label={title}>
      <h3 className="m-0 mb-1 [font:600_var(--text-md)/1.3_var(--font-sans)] text-muted">
        {title}
      </h3>
      {entries.length === 0 ? (
        <PanelNote>Nada aqui.</PanelNote>
      ) : (
        <ul className="m-0 p-0 list-none">
          {entries.map((entry) => (
            <li
              className="flex items-center justify-between gap-2.5 py-[7px] [font:600_var(--text-import-entry)/1.3_var(--font-sans)] border-b border-line last:border-b-0"
              key={`${entry.from}:${entry.name}`}
            >
              <span>
                {entry.name}
                {entry.count > 1 && ` ×${entry.count}`}
              </span>
              <span
                className="flex-none py-1 px-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted border border-line rounded-md data-[from=jogador]:text-text data-[from=jogador]:bg-raised data-[from=jogador]:border-line-strong"
                data-from={entry.from}
              >
                {ORIGIN_LABEL[entry.from]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AgentIdentity({ agent: { result, photoUrl } }: { agent: CrisAgent }) {
  const { klass, trail, origin, progression } = result.data;
  const lineage = [klass?.label, trail?.label, origin?.label].filter(Boolean);
  return (
    <>
      {photoUrl ? (
        <img
          className="flex-none size-[52px] object-cover bg-surface rounded-sm"
          src={photoUrl}
          alt={`Foto de ${result.name}`}
        />
      ) : (
        <span
          className="grid place-items-center flex-none size-[52px] [font:400_var(--text-xl)/1_var(--font-stencil)] text-text bg-surface rounded-sm"
          aria-hidden="true"
        >
          {firstLetter(result.name)}
        </span>
      )}
      <span className="flex-1 min-w-0 grid gap-0.5 wrap-break-word [&_b]:[font:700_var(--text-lg)/1.3_var(--font-sans)] [&_span]:[font:500_var(--text-sm)/1.35_var(--font-sans)] [&_span]:text-muted">
        <b>{result.name}</b>
        {lineage.length > 0 && <span>{lineage.join(" · ")}</span>}
      </span>
      <span className="grid flex-none justify-items-end gap-1 [font:400_var(--text-import-name)/1_var(--font-stencil)] [&_small]:[font:500_var(--text-xs)/1.2_var(--font-sans)] [&_small]:text-muted">
        {progression.nex}%<small>NEX</small>
      </span>
    </>
  );
}

function AgentDetails({ agent, catalog }: { agent: CrisAgent; catalog: OrdemCatalog }) {
  const { result } = agent;
  const { data } = result;
  const limits = maxVitals(data, catalog);
  const preview = importPreview(result, catalog);
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-y-3 gap-x-4">
        {shownVitals(data).map((vital) => (
          <VitalPreview
            key={vital}
            vital={vital}
            current={data.vitals[vital]}
            limit={limits ? limits[vital] : null}
          />
        ))}
      </div>
      <dl className="grid grid-cols-5 gap-2 m-0 text-center [&_div]:py-2 [&_div]:bg-bg [&_div]:border [&_div]:border-line [&_div]:rounded-sm [&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dt]:text-muted [&_dd]:[margin:4px_0_0] [&_dd]:[font:400_var(--text-xl)/1_var(--font-stencil)]">
        {attributes.map((attribute) => (
          <div key={attribute.key}>
            <dt>{attribute.short}</dt>
            <dd>{data.attributes[attribute.key]}</dd>
          </div>
        ))}
      </dl>
      <dl className="grid gap-2 m-0 [&_div]:grid [&_div]:grid-cols-[140px_minmax(0,1fr)] [&_div]:gap-3 max-sm:[&_div]:grid-cols-1 max-sm:[&_div]:gap-0.5 [&_dt]:[font:600_var(--text-md)/1.4_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:[font:600_var(--text-md)/1.4_var(--font-sans)]">
        {preview.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
        <PreviewColumn
          title={preview.hasRituals ? "Poderes, rituais e ataques" : "Poderes e ataques"}
          entries={preview.abilities}
        />
        <PreviewColumn
          title={`Inventário · ${plural(preview.itemCount, "item", "itens")}`}
          entries={preview.items}
        />
      </div>
      {result.extras.length > 0 && (
        <details className="border-y border-line">
          <summary className="py-3.5 cursor-pointer [font:600_var(--text-md)/1.3_var(--font-sans)]">
            Vai para as Anotações da ficha · {result.extras.length}
          </summary>
          <ul className="grid gap-1.5 m-0 pb-3 pl-5 [font:400_var(--text-md)/1.4_var(--font-sans)] whitespace-pre-line">
            {result.extras.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </details>
      )}
      <PanelNote>
        <b>Livro</b>: texto do DiceNode, mais o que você escreveu por cima. <b>Jogador</b>: vem com
        o texto do C.R.I.S.
      </PanelNote>
    </>
  );
}

export function AgentRow({
  agent,
  catalog,
  isSaved,
  startsOpen,
}: {
  agent: CrisAgent;
  catalog: OrdemCatalog;
  isSaved: boolean;
  startsOpen: boolean;
}) {
  return (
    <li>
      <details
        className="group/agent overflow-hidden bg-raised border border-line rounded-md"
        open={startsOpen}
      >
        <summary className="flex items-center gap-3.5 min-h-[74px] py-2.5 pr-3.5 pl-2.5 cursor-pointer list-none hover:bg-hover-raised focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] [&::-webkit-details-marker]:hidden">
          <AgentIdentity agent={agent} />
          {isSaved && <Tag>Criado</Tag>}
          <IconChevronDown
            className="flex-none size-5 text-muted [transition:rotate_var(--duration-state)_var(--ease-out)] group-open/agent:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="grid gap-4 p-4 bg-surface border-t border-line">
          <AgentDetails agent={agent} catalog={catalog} />
        </div>
      </details>
    </li>
  );
}
