import {
  IconAlertTriangle,
  IconBackpack,
  IconBolt,
  IconChevronDown,
  IconCircleDot,
  IconFingerprint,
  IconPentagram,
  IconRoute,
  IconShield,
  IconShieldHalfFilled,
  IconSkull,
  IconSword,
  IconTool,
  type Icon,
} from "@tabler/icons-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { elementColor } from "@/features/ordem/skills";
import styles from "./characters.module.scss";

export type EntryKind =
  | "classe"
  | "trilha"
  | "origem"
  | "poder"
  | "ritual"
  | "ataque"
  | "arma"
  | "geral"
  | "protecao"
  | "municao"
  | "amaldicoado"
  | "modificacao"
  | "maldicao"
  | "condicao";

const KINDS: Record<EntryKind, { label: string; icon: Icon }> = {
  classe: { label: "Classe", icon: IconShieldHalfFilled },
  trilha: { label: "Trilha", icon: IconRoute },
  origem: { label: "Origem", icon: IconFingerprint },
  poder: { label: "Poder", icon: IconBolt },
  ritual: { label: "Ritual", icon: IconPentagram },
  ataque: { label: "Ataque", icon: IconSword },
  arma: { label: "Arma", icon: IconSword },
  geral: { label: "Item", icon: IconBackpack },
  protecao: { label: "Proteção", icon: IconShield },
  municao: { label: "Munição", icon: IconCircleDot },
  amaldicoado: { label: "Amaldiçoado", icon: IconSkull },
  modificacao: { label: "Modificação", icon: IconTool },
  maldicao: { label: "Maldição", icon: IconSkull },
  condicao: { label: "Condição", icon: IconAlertTriangle },
};

export type Facts = ReadonlyArray<readonly [string, ReactNode]>;

interface EntryCardProps {
  kind: EntryKind;
  name: string;
  tag?: string;
  summary?: ReactNode;
  quick?: ReactNode;
  facts?: Facts;
  children?: ReactNode;
  actions?: ReactNode;
  element?: string | null;
  defaultOpen?: boolean;
  pending?: boolean;
}

export function EntryCard({
  kind,
  name,
  tag,
  summary,
  quick,
  facts = [],
  children,
  actions,
  element,
  defaultOpen = false,
  pending = false,
}: EntryCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const { label, icon: Glyph } = KINDS[kind];
  const shownFacts = facts.filter(
    ([, value]) => value !== "" && value !== null && value !== undefined,
  );
  const hasBody = shownFacts.length > 0 || Boolean(children) || Boolean(actions);
  const head = (
    <>
      <span className={styles.traitsEntryChip}>
        <Glyph aria-hidden="true" />
        {tag ?? label}
      </span>
      <span className={styles.traitsEntryName}>
        {name}
        {summary && <small>{summary}</small>}
      </span>
    </>
  );

  return (
    <article
      className={styles.traitsEntry}
      data-kind={kind}
      data-pending={pending || undefined}
      aria-label={name}
      style={element ? ({ "--element": elementColor(element) } as CSSProperties) : undefined}
    >
      <div className={styles.traitsEntryHead}>
        {hasBody ? (
          <button
            type="button"
            className={styles.traitsEntryToggle}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {head}
            <IconChevronDown className={styles.traitsChevron} aria-hidden="true" />
          </button>
        ) : (
          <div className={styles.traitsEntryToggle}>{head}</div>
        )}
        {quick && <div className={styles.traitsEntryQuick}>{quick}</div>}
      </div>
      {hasBody && open && (
        <div className={styles.traitsEntryBody}>
          {shownFacts.length > 0 && (
            <dl className={styles.traitsEntryFacts}>
              {shownFacts.map(([factLabel, value]) => (
                <div key={factLabel}>
                  <dt>{factLabel}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {children && <div className={styles.traitsEntryText}>{children}</div>}
          {actions && <div className={styles.traitsEntryActions}>{actions}</div>}
        </div>
      )}
    </article>
  );
}

export function EntryList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className={styles.traitsEntries} aria-label={label}>
      {children}
    </ul>
  );
}
