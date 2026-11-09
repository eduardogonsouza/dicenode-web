import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { useCatalogEntries, useOrdemCatalog } from "@/features/characters/queries";
import { skills } from "@/features/ordem/skills";
import { describeError } from "@/lib/api/describeError";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import styles from "./Catalog.module.css";

const KINDS = [
  { kind: "origin", path: "origens", label: "Origens" },
  { kind: "class", path: "classes", label: "Classes" },
  { kind: "trail", path: "trilhas", label: "Trilhas" },
  { kind: "power", path: "poderes", label: "Poderes" },
  { kind: "patente", path: "patentes", label: "Patentes" },
  { kind: "rules", path: "regras", label: "Regras" },
] as const;

const HIDDEN_KEYS = new Set(["extra", "sources", "fonte", "grants", "classId", "referencePowerId"]);

const skillLabel = (key: string) => skills.find((skill) => skill.key === key)?.label ?? key;

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");
}

function humanize(key: string) {
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ");
}

function Value({ value, depth }: { value: unknown; depth: number }): ReactNode {
  if (typeof value === "string") {
    return value ? <p className={styles.prose}>{value}</p> : null;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return (
      <p className={styles.prose}>{typeof value === "boolean" ? (value ? "sim" : "não") : value}</p>
    );
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? null : (
      <ul className={styles.list}>
        {value.map((item, index) => (
          <li key={index}>
            <Value value={item} depth={depth + 1} />
          </li>
        ))}
      </ul>
    );
  }
  if (value && typeof value === "object" && depth < 3) {
    return (
      <dl className={styles.fields}>
        {Object.entries(value)
          .filter(([key]) => !HIDDEN_KEYS.has(key))
          .map(([key, item]) => (
            <div key={key}>
              <dt>{humanize(key)}</dt>
              <dd>
                <Value value={item} depth={depth + 1} />
              </dd>
            </div>
          ))}
      </dl>
    );
  }
  return null;
}

function Reading({ entry, catalog }: { entry: CatalogEntry; catalog: OrdemCatalog }) {
  const origin = entry.kind === "origin" ? catalog.findOrigin(entry.slug) : null;
  const klass = entry.kind === "class" ? catalog.findClass(entry.slug) : null;
  const trail = entry.kind === "trail" ? catalog.findTrail(entry.slug) : null;
  const power = entry.kind === "power" ? catalog.findPower(entry.slug) : null;

  return (
    <article className={styles.reading} aria-label={entry.name}>
      <h2 className={styles.readingName}>{entry.name}</h2>
      <p className={styles.source}>livro: {entry.source}</p>
      {origin && (
        <>
          <p className={styles.prose}>{origin.description}</p>
          <h3 className={styles.sectionTitle}>Recebe</h3>
          <ul className={styles.list}>
            {origin.grants.map((grant, index) => (
              <li key={index}>
                {grant.kind === "skill-trained" && `Treino em ${skillLabel(grant.skill)}`}
                {grant.kind === "skill-choice" &&
                  `Escolha ${grant.count} entre ${grant.from.map(skillLabel).join(", ") || "qualquer perícia"}`}
                {grant.kind === "power" && (
                  <Link to={`/catalogo/poderes/${grant.powerId}`}>
                    Poder: {catalog.findPower(grant.powerId)?.name ?? grant.powerId}
                  </Link>
                )}
                {grant.kind === "item" && `Item: ${grant.itemId}`}
              </li>
            ))}
          </ul>
        </>
      )}
      {klass && (
        <>
          <p className={styles.lede}>{klass.tagline}</p>
          {klass.paragraphs.map((paragraph) => (
            <p key={paragraph} className={styles.prose}>
              {paragraph}
            </p>
          ))}
          <h3 className={styles.sectionTitle}>Vitais</h3>
          <p className={styles.prose}>
            PV {klass.pv.base} + VIG (+{klass.pv.perNex} por NEX) · PE {klass.pe.base} + PRE (+
            {klass.pe.perNex} por NEX) · SAN {klass.san.base} (+{klass.san.perNex} por NEX)
          </p>
          <h3 className={styles.sectionTitle}>Habilidades</h3>
          {klass.abilities.map((ability) => (
            <div key={ability.name} className={styles.ability}>
              <b>{ability.name}</b>
              <p className={styles.prose}>{ability.description}</p>
            </div>
          ))}
        </>
      )}
      {trail && (
        <>
          <p className={styles.prose}>{trail.description}</p>
          {trail.abilities.map((ability) => (
            <div key={ability.name} className={styles.ability}>
              <b>
                <span className={styles.nex}>NEX {ability.nex}%</span> {ability.name}
              </b>
              <p className={styles.prose}>{ability.description}</p>
            </div>
          ))}
        </>
      )}
      {power && (
        <>
          <p className={styles.prose}>{power.description}</p>
          {power.prerequisites && (
            <p className={styles.source}>Pré-requisito: {power.prerequisites}</p>
          )}
          {power.classId && (
            <p className={styles.source}>
              Classe: {catalog.findClass(power.classId)?.name ?? power.classId}
            </p>
          )}
        </>
      )}
      {!origin && !klass && !trail && !power && <Value value={entry.data} depth={0} />}
    </article>
  );
}

export function CatalogPage() {
  const { kindPath = "origens", slug } = useParams();
  const entries = useCatalogEntries();
  const { catalog } = useOrdemCatalog();
  const [query, setQuery] = useState("");
  const kind = KINDS.find((entry) => entry.path === kindPath) ?? KINDS[0];
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const ofKind = (entries.data ?? [])
    .filter((entry) => entry.kind === kind.kind)
    .filter((entry) => terms.every((term) => normalize(entry.name).includes(term)))
    .toSorted((left, right) => left.name.localeCompare(right.name, "pt-BR"));
  const selected = ofKind.find((entry) => entry.slug === slug) ?? (slug ? undefined : ofKind[0]);

  return (
    <div className={styles.catalog}>
      <header className={styles.head}>
        <h1 className={styles.title}>Catálogo</h1>
        <nav className={styles.kinds} aria-label="Partes do catálogo">
          {KINDS.map((entry) => (
            <Link
              key={entry.kind}
              to={`/catalogo/${entry.path}`}
              className={styles.kind}
              aria-current={entry.kind === kind.kind ? "page" : undefined}
            >
              {entry.label}
            </Link>
          ))}
        </nav>
      </header>
      {entries.isPending && <p className={styles.notice}>Abrindo o catálogo…</p>}
      {entries.isError && (
        <p className={styles.notice} role="alert">
          {describeError(entries.error)}
        </p>
      )}
      {entries.data && (
        <div className={styles.layout}>
          <aside className={styles.index}>
            <input
              type="search"
              className={styles.search}
              aria-label={`Procurar em ${kind.label.toLowerCase()}`}
              placeholder="Procurar…"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
            <p className={styles.count}>
              {ofKind.length} {ofKind.length === 1 ? "item" : "itens"}
            </p>
            <ul className={styles.entries}>
              {ofKind.map((entry) => (
                <li key={entry.id}>
                  <Link
                    to={`/catalogo/${kind.path}/${entry.slug}`}
                    aria-current={entry === selected ? "page" : undefined}
                  >
                    {entry.name}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
          {selected ? (
            <Reading entry={selected} catalog={catalog} />
          ) : (
            <p className={styles.notice}>Nada com esse nome nesta parte do catálogo.</p>
          )}
        </div>
      )}
    </div>
  );
}
