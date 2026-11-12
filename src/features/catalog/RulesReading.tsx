import type { ReactNode } from "react";
import { elementColor, elementLabel } from "@/features/ordem/skills";
import { plural } from "@/lib/plural";
import { humanize } from "./details";
import styles from "./catalog.module.scss";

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
  const element = name === "elemento" ? elementLabel(value) : null;
  if (element) {
    return (
      <span className={styles.catalogElement}>
        <span className={styles.catalogElementDot} style={{ background: elementColor(value) }} />
        {element}
      </span>
    );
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
    <dl className={styles.catalogRows}>
      {visible.map(([key, value]) => (
        <div key={key} className={styles.catalogRow} data-stacked={!isScalar(value) || undefined}>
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
    <div className={styles.catalogRecords}>
      {records.map((record, index) => {
        const heading = recordTitle(record);
        return (
          <div key={index} className={styles.catalogRecord}>
            {heading && <b className={styles.catalogRecordTitle}>{heading.title}</b>}
            <FieldRows fields={record} skip={heading?.key} depth={depth} />
          </div>
        );
      })}
    </div>
  );
}

function Value({ value, depth }: { value: unknown; depth: number }): ReactNode {
  if (isScalar(value)) {
    return <p className={styles.catalogProse}>{scalarText(value)}</p>;
  }
  if (depth >= MAX_DEPTH) {
    return null;
  }
  if (Array.isArray(value)) {
    if (value.every(isFields)) {
      return <Records records={value} depth={depth} />;
    }
    return (
      <ul className={styles.catalogList}>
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
    <section className={styles.catalogSection} aria-label={humanize(name)}>
      <h3 className={styles.catalogSectionTitle}>
        {humanize(name)}
        {Array.isArray(value) && (
          <span className={styles.catalogSectionMeta}>{plural(value.length, "item", "itens")}</span>
        )}
      </h3>
      {long ? (
        <details className={styles.catalogFold}>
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
