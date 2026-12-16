import type { ReactNode } from "react";
import { elementLabel } from "@/utils/ordem/skills";
import { plural } from "@/utils/format";
import { humanize } from "@/utils/catalog/details";
import { ElementName } from "./EntryLine";
import {
  CATALOG_PROSE,
  CATALOG_SECTION,
  CATALOG_SECTION_TITLE,
  CATALOG_FOLD,
} from "@/components/readingClasses";

const CATALOG_ROWS = "grid gap-2 m-0";

const CATALOG_ROW = [
  "grid [grid-template-columns:minmax(120px,210px)_minmax(0,1fr)] gap-[4px_18px] data-stacked:grid-cols-1",
  "[&_dt]:[font:600_var(--text-xs)/1.5_var(--font-sans)] [&_dt]:wrap-anywhere [&_dt]:text-muted [&_dd]:m-0 [&_dd]:min-w-0",
  "[&_dd]:[font:500_var(--text-control)/1.5_var(--font-sans)] [&_dd]:whitespace-pre-line [&[data-stacked]>dd]:pl-3.5",
  "[&[data-stacked]>dd]:[border-left:1px_solid_var(--line)] @max-[561px]/reading:grid-cols-1",
].join(" ");

const CATALOG_RECORDS = "grid gap-4.5";

const CATALOG_RECORD = "grid gap-1.5";

const CATALOG_RECORD_TITLE = "[font:800_var(--text-display-sm)/1.3_var(--font-sans)]";

const CATALOG_LIST = "grid gap-1 m-0 pl-5 [font:500_var(--text-control)/1.5_var(--font-sans)]";

const CATALOG_SECTION_META =
  "[font:500_var(--text-md)/1_var(--font-sans)] [letter-spacing:0] normal-case text-muted";

const HIDDEN_KEYS = new Set([
  "extra",
  "sources",
  "fonte",
  "grants",
  "classId",
  "referencePowerId",
  "id",
  "paginas_pdf",
  "pagina_fonte_id",
]);
const TITLE_KEYS = ["nome", "name", "tema", "evento"];
const COLLAPSE_FROM = 12;
const MAX_DEPTH = 4;

type Scalar = string | number | boolean;
type Fields = Record<string, unknown>;

const isScalar = (value: unknown): value is Scalar =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean";

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function scalarText(value: Scalar) {
  if (typeof value === "boolean") {
    return value ? "sim" : "não";
  }
  return String(value);
}

function recordTitle(record: Fields) {
  const key = TITLE_KEYS.find((candidate) => typeof record[candidate] === "string");
  if (key) {
    return { key, title: String(record[key]) };
  }
  return typeof record.id === "string" ? { key: "id", title: humanize(record.id) } : null;
}

function ScalarValue({ name, value }: { name: string; value: Scalar }) {
  if (name === "elemento" && elementLabel(value)) {
    return <ElementName value={String(value)} />;
  }
  return scalarText(value);
}

function FieldRows({ fields, skip, depth }: { fields: Fields; skip?: string; depth: number }) {
  const visible = Object.entries(fields).filter(
    ([key, value]) =>
      key !== skip &&
      !HIDDEN_KEYS.has(key) &&
      value !== null &&
      value !== "" &&
      value !== undefined,
  );
  if (visible.length === 0) {
    return null;
  }
  return (
    <dl className={CATALOG_ROWS}>
      {visible.map(([key, value]) => (
        <div key={key} className={CATALOG_ROW} data-stacked={!isScalar(value) || undefined}>
          <dt>{humanize(key)}</dt>
          <dd>
            {isScalar(value) ? (
              <ScalarValue name={key} value={value} />
            ) : (
              <Value value={value} depth={depth + 1} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Records({ records, depth }: { records: Fields[]; depth: number }) {
  return (
    <div className={CATALOG_RECORDS}>
      {records.map((record, index) => {
        const heading = recordTitle(record);
        return (
          <div key={index} className={CATALOG_RECORD}>
            {heading && <b className={CATALOG_RECORD_TITLE}>{heading.title}</b>}
            <FieldRows fields={record} skip={heading?.key} depth={depth} />
          </div>
        );
      })}
    </div>
  );
}

function Value({ value, depth }: { value: unknown; depth: number }): ReactNode {
  if (isScalar(value)) {
    return <p className={CATALOG_PROSE}>{scalarText(value)}</p>;
  }
  if (depth >= MAX_DEPTH) {
    return null;
  }
  if (Array.isArray(value)) {
    if (value.every(isFields)) {
      return <Records records={value} depth={depth} />;
    }
    return (
      <ul className={CATALOG_LIST}>
        {value.filter(isScalar).map((item, index) => (
          <li key={index}>{scalarText(item)}</li>
        ))}
      </ul>
    );
  }
  return isFields(value) ? <FieldRows fields={value} depth={depth} /> : null;
}

function RuleSection({ name, value }: { name: string; value: unknown }) {
  const long = Array.isArray(value) && value.length > COLLAPSE_FROM;
  return (
    <section className={CATALOG_SECTION} aria-label={humanize(name)}>
      <h3 className={CATALOG_SECTION_TITLE}>
        {humanize(name)}
        {Array.isArray(value) && (
          <span className={CATALOG_SECTION_META}>{plural(value.length, "item", "itens")}</span>
        )}
      </h3>
      {long ? (
        <details className={CATALOG_FOLD}>
          <summary>Abrir a lista</summary>
          <Value value={value} depth={0} />
        </details>
      ) : (
        <Value value={value} depth={0} />
      )}
    </section>
  );
}

export function RulesReading({ data }: { data: Fields }) {
  return Object.entries(data)
    .filter(([key]) => !HIDDEN_KEYS.has(key))
    .map(([key, value]) => <RuleSection key={key} name={key} value={value} />);
}
