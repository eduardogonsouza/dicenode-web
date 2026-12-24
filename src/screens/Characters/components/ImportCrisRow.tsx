import { IconChevronDown } from "@tabler/icons-react";
import type { CSSProperties } from "react";
import { PANEL_MUTED } from "@/components/panelClasses";
import { Tag } from "@/components/Tags";
import {
  CHARACTERS_VITAL,
  CHARACTERS_VITAL_LABEL,
  CHARACTERS_VITAL_READING,
  CHARACTERS_VITAL_VALUE,
  VITAL_METER_BASE,
} from "@/components/vitalClasses";
import type { CrisAgent } from "@/hooks/characters/useCrisImport";
import type { OrdemCatalog } from "@/types/ordem";
import { importPreview, type PreviewEntry } from "@/utils/characters/crisImport";
import { maxVitals, shownVitals, VITALS, type VitalKey } from "@/utils/characters/sheet";
import { firstLetter, plural } from "@/utils/format";
import { attributes } from "@/utils/ordem/skills";

const ROW = "group/agent overflow-hidden bg-raised border border-line rounded-md";
const ROW_SUMMARY =
  "flex items-center gap-3.5 min-h-[74px] py-2.5 pr-3.5 pl-2.5 cursor-pointer list-none hover:bg-hover-raised focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] [&::-webkit-details-marker]:hidden";
const ROW_CHEVRON =
  "flex-none size-5 text-muted [transition:rotate_var(--duration-state)_var(--ease-out)] group-open/agent:rotate-180";
const ROW_BODY = "grid gap-4 p-4 bg-surface border-t border-line";
const PHOTO = "flex-none size-[52px] object-cover bg-surface rounded-sm";
const INITIALS =
  "grid place-items-center flex-none size-[52px] [font:400_var(--text-xl)/1_var(--font-stencil)] text-text bg-surface rounded-sm";
const WHO =
  "flex-1 min-w-0 grid gap-0.5 wrap-break-word [&_b]:[font:700_var(--text-lg)/1.3_var(--font-sans)] [&_span]:[font:500_var(--text-sm)/1.35_var(--font-sans)] [&_span]:text-muted";
const NEX =
  "grid flex-none justify-items-end gap-1 [font:400_var(--text-import-name)/1_var(--font-stencil)] [&_small]:[font:500_var(--text-xs)/1.2_var(--font-sans)] [&_small]:text-muted";
const VITALS_GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-y-3 gap-x-4";
const METER = `${VITAL_METER_BASE} h-[34px] cursor-default data-unknown:bg-transparent`;
const ATTRIBUTES =
  "grid grid-cols-5 gap-2 m-0 text-center [&_div]:py-2 [&_div]:bg-bg [&_div]:border [&_div]:border-line [&_div]:rounded-sm [&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dt]:text-muted [&_dd]:[margin:4px_0_0] [&_dd]:[font:400_var(--text-xl)/1_var(--font-stencil)]";
const FACTS =
  "grid gap-2 m-0 [&_div]:grid [&_div]:grid-cols-[140px_minmax(0,1fr)] [&_div]:gap-3 max-sm:[&_div]:grid-cols-1 max-sm:[&_div]:gap-0.5 [&_dt]:[font:600_var(--text-md)/1.4_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:[font:600_var(--text-md)/1.4_var(--font-sans)]";
const EXTRAS = "border-y border-line";
const EXTRAS_SUMMARY = "py-3.5 cursor-pointer [font:600_var(--text-md)/1.3_var(--font-sans)]";
const EXTRAS_LIST =
  "grid gap-1.5 m-0 pb-3 pl-5 [font:400_var(--text-md)/1.4_var(--font-sans)] whitespace-pre-line";
const COLUMNS = "grid grid-cols-2 gap-4 max-sm:grid-cols-1";
const COLUMN = "min-w-0";
const HEADING = "m-0 mb-1 [font:600_var(--text-md)/1.3_var(--font-sans)] text-muted";
const LIST = "m-0 p-0 list-none";
const ENTRY =
  "flex items-center justify-between gap-2.5 py-[7px] [font:600_var(--text-import-entry)/1.3_var(--font-sans)] border-b border-line last:border-b-0";
const ORIGIN =
  "flex-none py-1 px-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted border border-line rounded-md data-[from=jogador]:text-text data-[from=jogador]:bg-raised data-[from=jogador]:border-line-strong";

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
    <div className={CHARACTERS_VITAL} data-vital={vital}>
      <span className={CHARACTERS_VITAL_LABEL}>
        <b>{spec?.label}</b>
        <small>{spec?.name}</small>
        <span className={CHARACTERS_VITAL_READING}>
          <span className={CHARACTERS_VITAL_VALUE}>
            {current}
            {limit !== null && <small> / {limit}</small>}
          </span>
        </span>
      </span>
      <span
        className={METER}
        data-unknown={limit === null || undefined}
        style={{ "--fill": fill } as CSSProperties}
      />
    </div>
  );
}

function PreviewColumn({ title, entries }: { title: string; entries: PreviewEntry[] }) {
  return (
    <section className={COLUMN} aria-label={title}>
      <h3 className={HEADING}>{title}</h3>
      {entries.length === 0 ? (
        <p className={PANEL_MUTED}>Nada aqui.</p>
      ) : (
        <ul className={LIST}>
          {entries.map((entry) => (
            <li className={ENTRY} key={`${entry.from}:${entry.name}`}>
              <span>
                {entry.name}
                {entry.count > 1 && ` ×${entry.count}`}
              </span>
              <span className={ORIGIN} data-from={entry.from}>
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
        <img className={PHOTO} src={photoUrl} alt={`Foto de ${result.name}`} />
      ) : (
        <span className={INITIALS} aria-hidden="true">
          {firstLetter(result.name)}
        </span>
      )}
      <span className={WHO}>
        <b>{result.name}</b>
        {lineage.length > 0 && <span>{lineage.join(" · ")}</span>}
      </span>
      <span className={NEX}>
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
      <div className={VITALS_GRID}>
        {shownVitals(data).map((vital) => (
          <VitalPreview
            key={vital}
            vital={vital}
            current={data.vitals[vital]}
            limit={limits ? limits[vital] : null}
          />
        ))}
      </div>
      <dl className={ATTRIBUTES}>
        {attributes.map((attribute) => (
          <div key={attribute.key}>
            <dt>{attribute.short}</dt>
            <dd>{data.attributes[attribute.key]}</dd>
          </div>
        ))}
      </dl>
      <dl className={FACTS}>
        {preview.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className={COLUMNS}>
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
        <details className={EXTRAS}>
          <summary className={EXTRAS_SUMMARY}>
            Vai para as Anotações da ficha · {result.extras.length}
          </summary>
          <ul className={EXTRAS_LIST}>
            {result.extras.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </details>
      )}
      <p className={PANEL_MUTED}>
        <b>Livro</b>: texto do DiceNode, mais o que você escreveu por cima. <b>Jogador</b>: vem com
        o texto do C.R.I.S.
      </p>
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
      <details className={ROW} open={startsOpen}>
        <summary className={ROW_SUMMARY}>
          <AgentIdentity agent={agent} />
          {isSaved && <Tag>Criado</Tag>}
          <IconChevronDown className={ROW_CHEVRON} aria-hidden="true" />
        </summary>
        <div className={ROW_BODY}>
          <AgentDetails agent={agent} catalog={catalog} />
        </div>
      </details>
    </li>
  );
}
