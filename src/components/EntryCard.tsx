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
  IconPencil,
  IconTrash,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import { useAssetUrl } from "./ImageField";
import styles from "@/styles/characters.module.scss";

type EntryKind =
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

type Facts = ReadonlyArray<readonly [string, ReactNode]>;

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
  imageAssetId?: string;
  onEdit?: () => void;
  onRemove?: () => void;
}

function EntrySeal({ icon: Glyph, imageUrl }: { icon: Icon; imageUrl: string | undefined }) {
  return (
    <span
      className={styles.traitsEntrySeal}
      data-photo={imageUrl ? "" : undefined}
      aria-hidden="true"
    >
      {imageUrl ? <img src={imageUrl} alt="" /> : <Glyph aria-hidden="true" />}
    </span>
  );
}

function PaperClip() {
  return (
    <svg className={styles.traitsEntryClip} viewBox="0 0 16 40" aria-hidden="true">
      <path d="M5 12v17a3 3 0 0 0 6 0V8a4.5 4.5 0 0 0-9 0v22a6 6 0 0 0 12 0V14" />
    </svg>
  );
}

function EntryPhoto({ url, name }: { url: string; name: string }) {
  const [viewing, setViewing] = useState(false);
  return (
    <figure
      className={`${styles.traitsEntryPhoto} @max-[441px]/entry:col-[1] @max-[441px]/entry:row-auto @max-[441px]/entry:-order-1 @max-[441px]/entry:justify-self-start @max-[441px]/entry:mt-2.5`}
    >
      <PaperClip />
      <button
        type="button"
        className={`${styles.traitsEntryPhotoButton} @max-[441px]/entry:[&_img]:w-[120px] @max-[441px]/entry:[&_img]:max-h-[150px]`}
        aria-label={`Ver a imagem de ${name}`}
        onClick={() => setViewing(true)}
      >
        <img src={url} alt="" />
      </button>
      <Dialog open={viewing} onOpenChange={setViewing} title={name} wide>
        <img className={styles.traitsEntryPhotoFull} src={url} alt={name} />
      </Dialog>
    </figure>
  );
}

function EntryFooter({
  name,
  actions,
  onEdit,
  onRemove,
}: Pick<EntryCardProps, "name" | "actions" | "onEdit" | "onRemove">) {
  return (
    <div className={styles.traitsEntryActions}>
      {actions}
      {(onEdit || onRemove) && (
        <span
          className={`${styles.traitsEntryManage} @max-[441px]/entry:flex-[1_1_100%] @max-[441px]/entry:*:flex-1`}
        >
          {onEdit && (
            <Button tone="secondary" aria-label={`Editar ${name}`} onClick={onEdit}>
              <IconPencil aria-hidden="true" />
              Editar
            </Button>
          )}
          {onRemove && (
            <Button tone="primary" aria-label={`Remover ${name}`} onClick={onRemove}>
              <IconTrash aria-hidden="true" />
              Remover
            </Button>
          )}
        </span>
      )}
    </div>
  );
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
  imageAssetId,
  onEdit,
  onRemove,
}: EntryCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const imageUrl = useAssetUrl(imageAssetId);
  const { label, icon } = KINDS[kind];
  const shownFacts = facts.filter(
    ([, value]) => value !== "" && value !== null && value !== undefined,
  );
  const elementName = element ? elementLabel(element) : null;
  const hasDetails = shownFacts.length > 0 || Boolean(children) || Boolean(imageUrl);
  const hasFooter = Boolean(actions) || Boolean(onEdit) || Boolean(onRemove);
  const hasBody = hasDetails || hasFooter;
  const head = (
    <>
      <EntrySeal icon={icon} imageUrl={imageUrl} />
      <span className={styles.traitsEntryName}>
        <span className={styles.traitsEntryTitle}>{name}</span>
        <span className={styles.traitsEntryMeta}>
          <b>{tag ?? label}</b>
          {elementName && <span className={styles.traitsEntryElement}>{elementName}</span>}
          {summary && <span>{summary}</span>}
        </span>
      </span>
    </>
  );

  return (
    <article
      className={styles.traitsEntry}
      data-kind={kind}
      data-open={(hasBody && open) || undefined}
      data-pending={pending || undefined}
      aria-label={name}
      style={element ? ({ "--element": elementColor(element) } as CSSProperties) : undefined}
    >
      <div className={`${styles.traitsEntryHead} @max-[441px]/entry:[--seal:38px]`}>
        {hasBody ? (
          <button
            type="button"
            className={`${styles.traitsEntryToggle} @max-[441px]/entry:gap-3`}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {head}
            <IconChevronDown className={styles.traitsChevron} aria-hidden="true" />
          </button>
        ) : (
          <div className={`${styles.traitsEntryToggle} @max-[441px]/entry:gap-3`}>{head}</div>
        )}
        {quick && (
          <div
            className={`${styles.traitsEntryQuick} @max-[441px]/entry:flex-[1_1_100%] @max-[441px]/entry:pt-0`}
          >
            {quick}
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {hasBody && open && (
          <motion.div
            key="body"
            className={styles.traitsEntryReveal}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.traitsEntryBody}>
              {hasDetails && (
                <div
                  className={`${styles.traitsEntryDetails} @max-[441px]/entry:data-photo:grid-cols-1`}
                  data-photo={imageUrl ? "" : undefined}
                >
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
                  {imageUrl && <EntryPhoto url={imageUrl} name={name} />}
                </div>
              )}
              {hasFooter && (
                <EntryFooter name={name} actions={actions} onEdit={onEdit} onRemove={onRemove} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
