import { useState } from "react";
import { useParams } from "react-router";
import { IndexList } from "@/components/IndexList";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { PageTabs } from "@/components/PageTabs";
import { SplitView } from "@/components/SplitView";
import { useCatalogEntries, useOrdemCatalog } from "@/features/characters/queries";
import { elementLabel } from "@/features/ordem/skills";
import { describeError } from "@/lib/api/describeError";
import type { CatalogEntry, OrdemCatalog } from "@/types/ordem";
import {
  bookLabel,
  conditionGroupLabel,
  powerGroup,
  ritualGroup,
  trailGroup,
  upgradeGroup,
  weaponGroup,
} from "./details";
import { Reading } from "./Reading";
import styles from "./catalog.module.scss";

interface KindSpec {
  kind: string;
  path: string;
  label: string;
  singular: string;
  group?: (entry: CatalogEntry, catalog: OrdemCatalog) => string | null;
  meta?: (entry: CatalogEntry, catalog: OrdemCatalog) => string | null;
  order?: (entry: CatalogEntry, catalog: OrdemCatalog) => number;
}

const KINDS: readonly KindSpec[] = [
  {
    kind: "origin",
    path: "origens",
    label: "Origens",
    singular: "Origem",
    group: (entry) => bookLabel(entry.source),
  },
  { kind: "class", path: "classes", label: "Classes", singular: "Classe" },
  {
    kind: "trail",
    path: "trilhas",
    label: "Trilhas",
    singular: "Trilha",
    group: trailGroup,
    meta: trailGroup,
  },
  {
    kind: "power",
    path: "poderes",
    label: "Poderes",
    singular: "Poder",
    group: powerGroup,
    meta: powerGroup,
  },
  {
    kind: "patente",
    path: "patentes",
    label: "Patentes",
    singular: "Patente",
    meta: (entry, catalog) => `${catalog.findPatente(entry.slug)?.minPrestige ?? 0} PP`,
    order: (entry, catalog) => catalog.findPatente(entry.slug)?.order ?? 0,
  },
  {
    kind: "weapon",
    path: "armas",
    label: "Armas",
    singular: "Arma",
    group: weaponGroup,
    meta: (entry, catalog) => catalog.findWeapon(entry.slug)?.damage ?? null,
  },
  {
    kind: "ritual",
    path: "rituais",
    label: "Rituais",
    singular: "Ritual",
    group: ritualGroup,
    meta: (entry, catalog) => elementLabel(catalog.findRitual(entry.slug)?.element),
    order: (entry, catalog) => catalog.findRitual(entry.slug)?.circle ?? 0,
  },
  {
    kind: "upgrade",
    path: "melhorias",
    label: "Melhorias",
    singular: "Melhoria",
    group: upgradeGroup,
    meta: (entry, catalog) => {
      const upgrade = catalog.findUpgrade(entry.slug);
      return upgrade?.type === "maldicao"
        ? (elementLabel(upgrade.element) ?? "Varia")
        : "Modificação";
    },
  },
  {
    kind: "condition",
    path: "condicoes",
    label: "Condições",
    singular: "Condição",
    meta: (entry, catalog) => conditionGroupLabel(catalog.findCondition(entry.slug)?.group ?? ""),
  },
  { kind: "rules", path: "regras", label: "Regras", singular: "Regra" },
];

const DEFAULT_KIND = KINDS[0] as KindSpec;

function sortEntries(entries: CatalogEntry[], kind: KindSpec, catalog: OrdemCatalog) {
  const order = kind.order;
  return entries.toSorted(
    (left, right) =>
      (order ? order(left, catalog) - order(right, catalog) : 0) ||
      left.name.localeCompare(right.name, "pt-BR"),
  );
}

interface CatalogIndexProps {
  kind: KindSpec;
  entries: CatalogEntry[];
  catalog: OrdemCatalog;
  selectedKey: string | null;
}

function CatalogIndex({ kind, entries, catalog, selectedKey }: CatalogIndexProps) {
  const [group, setGroup] = useState<string | null>(null);
  const groupOf = (entry: CatalogEntry) => kind.group?.(entry, catalog) ?? null;
  const groups = [...new Set(entries.flatMap((entry) => groupOf(entry) ?? []))].toSorted((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
  const visible = group ? entries.filter((entry) => groupOf(entry) === group) : entries;

  return (
    <>
      {groups.length > 1 && (
        <div className={styles.catalogGroups} role="group" aria-label={`Filtrar ${kind.label}`}>
          {[null, ...groups].map((option) => (
            <button
              key={option ?? ""}
              type="button"
              className={styles.catalogGroup}
              aria-pressed={option === group}
              onClick={() => setGroup(option)}
            >
              <span>{option ?? "Todos"}</span>
              <span className={styles.catalogGroupCount}>
                {option === null
                  ? entries.length
                  : entries.filter((entry) => groupOf(entry) === option).length}
              </span>
            </button>
          ))}
        </div>
      )}
      <IndexList
        paper
        label={kind.label}
        items={visible}
        getKey={(entry) => entry.slug}
        getName={(entry) => entry.name}
        getMeta={kind.meta && !group ? (entry) => kind.meta?.(entry, catalog) ?? null : undefined}
        getHref={(entry) => `/catalogo/${kind.path}/${entry.slug}`}
        selectedKey={selectedKey}
      />
    </>
  );
}

export function CatalogPage() {
  const { kindPath = "origens", slug } = useParams();
  const entries = useCatalogEntries();
  const { catalog } = useOrdemCatalog();
  const kind = KINDS.find((entry) => entry.path === kindPath) ?? DEFAULT_KIND;
  const all = entries.data ?? [];
  const ofKind = sortEntries(
    all.filter((entry) => entry.kind === kind.kind),
    kind,
    catalog,
  );
  const selected = slug ? ofKind.find((entry) => entry.slug === slug) : ofKind[0];

  return (
    <>
      <PageHeader title="Catálogo">
        <PageTabs
          label="Partes do catálogo"
          tabs={KINDS.map((entry) => ({
            to: `/catalogo/${entry.path}`,
            label: entry.label,
            current: entry.kind === kind.kind,
            count: entries.data?.filter((item) => item.kind === entry.kind).length,
          }))}
        />
      </PageHeader>
      {entries.isPending && <Notice tone="status">Abrindo o catálogo…</Notice>}
      {entries.isError && (
        <Notice tone="alert" onRetry={() => void entries.refetch()}>
          {describeError(entries.error)}
        </Notice>
      )}
      {entries.data && (
        <SplitView
          open={Boolean(slug)}
          back={{ to: `/catalogo/${kind.path}`, label: kind.label }}
          list={
            <CatalogIndex
              key={kind.kind}
              kind={kind}
              entries={ofKind}
              catalog={catalog}
              selectedKey={selected?.slug ?? null}
            />
          }
          detail={
            selected ? (
              <Reading entry={selected} kindLabel={kind.singular} catalog={catalog} entries={all} />
            ) : (
              <Notice>Nada com esse nome nesta parte do catálogo.</Notice>
            )
          }
        />
      )}
    </>
  );
}
