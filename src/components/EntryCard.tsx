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
import { useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import { useAssetUrl } from "./ImageField";
import { ENTRIES } from "@/components/sheetClasses";

const ENTRY_SEAL = [
  "grid flex-none place-items-center size-(--seal) overflow-hidden text-text bg-(--kind) rounded-sm",
  "[&>svg]:size-6 [&>img]:size-full [&>img]:object-cover data-photo:not-in-data-pending:bg-raised",
  "data-photo:shadow-[0_0_0_1px_var(--line-strong)] in-data-pending:text-muted",
  "in-data-pending:bg-transparent in-data-pending:border in-data-pending:border-dashed",
  "in-data-pending:border-line",
].join(" ");

const ENTRY_CLIP = [
  "absolute z-1 -top-3.5 left-3.5 w-3.5 h-9 fill-none stroke-line stroke-[1.6] [stroke-linecap:round]",
  "pointer-events-none",
].join(" ");

const ENTRY_PHOTO = [
  "col-[2] row-[1/span_3] self-start mt-2 mr-1 @max-[441px]/entry:col-[1]",
  "@max-[441px]/entry:row-auto @max-[441px]/entry:-order-1 @max-[441px]/entry:justify-self-start",
  "@max-[441px]/entry:mt-2.5",
].join(" ");

const ENTRY_PHOTO_BUTTON = [
  "block p-1 bg-raised border border-line-strong rounded-md cursor-zoom-in",
  "[transition:border-color_var(--duration-state)_var(--ease-out)] [&_img]:block [&_img]:w-[132px]",
  "[&_img]:max-h-[170px] [&_img]:object-cover [&_img]:rounded-sm focus-visible:outline-solid",
  "focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2",
  "@max-[441px]/entry:[&_img]:w-[120px] @max-[441px]/entry:[&_img]:max-h-[150px]",
].join(" ");

const ENTRY_PHOTO_FULL =
  "block justify-self-center max-w-full max-h-[min(70dvh,640px)] object-contain border border-line";

const ENTRY_ACTIONS = [
  "flex flex-wrap items-center gap-2 py-3 px-4 bg-raised border-t border-line",
  "[&_small]:[font:600_var(--text-sm)/1.35_var(--font-sans)] [&_small]:text-muted",
].join(" ");

const ENTRY_MANAGE =
  "flex flex-wrap gap-2 ml-auto @max-[441px]/entry:flex-[1_1_100%] @max-[441px]/entry:*:flex-1";

const ENTRY_NAME = "grid flex-1 gap-1 min-w-0";

const ENTRY_TITLE = [
  "wrap-anywhere [font:700_var(--text-display-sm)/1.25_var(--font-sans)] tracking-[-0.01em]",
  "in-data-pending:text-muted",
].join(" ");

const ENTRY_META = [
  "flex flex-wrap items-baseline gap-y-0.5 gap-x-3 wrap-anywhere",
  "[font:500_var(--text-md)/1.35_var(--font-sans)] text-muted",
  "[&_b]:[font:600_var(--text-xs)/1.35_var(--font-sans)] [&_b]:text-text",
].join(" ");

const ENTRY_ELEMENT = [
  "inline-flex items-center gap-1.5 font-bold",
  "text-[color:color-mix(in_oklab,var(--element)_50%,var(--text))] before:size-2.5 before:rounded-full",
  "before:bg-(--element)",
].join(" ");

const ENTRY = [
  "@container/entry min-w-0 overflow-hidden bg-surface border border-line rounded-md",
  "[transition:border-color_var(--duration-state)_var(--ease-out)] [--kind:var(--raised)] [--seal:44px]",
  "data-[kind=origem]:[--kind:var(--line-strong)] data-[kind=poder]:[--kind:var(--color-carbon)]",
  "data-[kind=geral]:[--kind:var(--hover)] data-[kind=protecao]:[--kind:var(--hover)]",
  "data-[kind=municao]:[--kind:var(--hover)] data-[kind=modificacao]:[--kind:var(--hover)]",
  "data-[kind=condicao]:[--kind:var(--hover)] data-pending:bg-transparent data-pending:border-dashed",
  "[@media(hover:hover)]:has-[[data-entry-toggle]:hover]:border-line-strong",
].join(" ");

const ENTRY_HEAD = [
  "flex flex-wrap items-center gap-2 pr-2.5",
  "[transition:background-color_var(--duration-state)_var(--ease-out)]",
  "[@media(hover:hover)]:has-[[data-entry-toggle]:hover]:bg-hover @max-[441px]/entry:[--seal:38px]",
].join(" ");

const ENTRY_TOGGLE = [
  "flex flex-[1_1_240px] items-center gap-3.5 min-w-0 min-h-16 py-2.5 px-3 text-left text-text",
  "bg-transparent border-0 @max-[441px]/entry:gap-3 data-entry-toggle:cursor-pointer",
  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand",
  "focus-visible:outline-offset-[-3px]",
].join(" ");

const CHEVRON = [
  "flex-none size-5 [transition:transform_var(--duration-state)_var(--ease-out)]",
  "in-aria-expanded:transform-[rotate(180deg)]",
].join(" ");

const ENTRY_QUICK = [
  "flex flex-wrap gap-1.5 ml-3 py-2 empty:hidden @max-[441px]/entry:flex-[1_1_100%]",
  "@max-[441px]/entry:pt-0",
].join(" ");

const ENTRY_REVEAL = [
  "grid grid-rows-[0fr] opacity-0 invisible [transition:var(--entry-transition)]",
  "motion-reduce:transition-none in-data-entry-open:grid-rows-[1fr] in-data-entry-open:opacity-100",
  "in-data-entry-open:visible",
].join(" ");

const ENTRY_CONTENT = "min-h-0 overflow-hidden";

const ENTRY_BODY = "border-t border-line";

const ENTRY_DETAILS = [
  "grid grid-cols-1 gap-y-[18px] gap-x-6 pt-4 px-4 pb-[18px]",
  "@min-[441px]/entry:data-photo:grid-cols-[minmax(0,1fr)_auto] data-photo:[&>:not(figure)]:col-[1]",
].join(" ");

const ENTRY_FACTS = [
  "grid grid-cols-[repeat(auto-fill,minmax(min(100%,128px),1fr))] gap-y-3.5 gap-x-[22px] m-0",
  "[&>div]:min-w-0 [&>div]:pt-2 [&>div]:border-t [&>div]:border-line",
  "[&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-0 [&_dd]:mt-1",
  "[&_dd]:wrap-anywhere [&_dd]:[font:700_var(--text-control)/1.3_var(--font-sans)] [&_dd]:text-text",
].join(" ");

const ENTRY_TEXT = [
  "grid gap-2.5 max-w-[68ch] whitespace-pre-line wrap-anywhere",
  "[font:500_var(--text-lg)/1.55_var(--font-sans)] text-text [&_p]:m-0",
].join(" ");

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
    <span className={ENTRY_SEAL} data-photo={imageUrl ? "" : undefined} aria-hidden="true">
      {imageUrl ? <img src={imageUrl} alt="" /> : <Glyph aria-hidden="true" />}
    </span>
  );
}

function PaperClip() {
  return (
    <svg className={ENTRY_CLIP} viewBox="0 0 16 40" aria-hidden="true">
      <path d="M5 12v17a3 3 0 0 0 6 0V8a4.5 4.5 0 0 0-9 0v22a6 6 0 0 0 12 0V14" />
    </svg>
  );
}

export function EntryPhoto({
  url,
  name,
  className,
}: {
  url: string;
  name: string;
  className: string;
}) {
  const [viewing, setViewing] = useState(false);
  return (
    <figure className={`relative m-0 ${className}`}>
      <PaperClip />
      <button
        type="button"
        className={ENTRY_PHOTO_BUTTON}
        aria-label={`Ver a imagem de ${name}`}
        onClick={() => setViewing(true)}
      >
        <img src={url} alt="" />
      </button>
      <Dialog open={viewing} onOpenChange={setViewing} title={name} wide>
        <img className={ENTRY_PHOTO_FULL} src={url} alt={name} />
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
    <div className={ENTRY_ACTIONS}>
      {actions}
      {(onEdit || onRemove) && (
        <span className={ENTRY_MANAGE}>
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

interface EntryBodyProps extends Pick<
  EntryCardProps,
  "name" | "facts" | "children" | "actions" | "imageAssetId" | "onEdit" | "onRemove"
> {
  open: boolean;
}

const filledFacts = (facts: Facts) =>
  facts.filter(([, value]) => value !== "" && value !== null && value !== undefined);

export function EntryBody({
  open,
  name,
  facts = [],
  children,
  actions,
  imageAssetId,
  onEdit,
  onRemove,
}: EntryBodyProps) {
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true);
  const imageUrl = useAssetUrl(imageAssetId);
  const shownFacts = filledFacts(facts);
  const hasDetails = shownFacts.length > 0 || Boolean(children) || Boolean(imageUrl);
  return (
    <div className={ENTRY_REVEAL} inert={!open}>
      <div className={ENTRY_CONTENT}>
        {seen && (
          <div className={ENTRY_BODY}>
            {hasDetails && (
              <div className={ENTRY_DETAILS} data-photo={imageUrl ? "" : undefined}>
                {shownFacts.length > 0 && (
                  <dl className={ENTRY_FACTS}>
                    {shownFacts.map(([factLabel, value]) => (
                      <div key={factLabel}>
                        <dt>{factLabel}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {children && <div className={ENTRY_TEXT}>{children}</div>}
                {imageUrl && <EntryPhoto url={imageUrl} name={name} className={ENTRY_PHOTO} />}
              </div>
            )}
            {(actions || onEdit || onRemove) && (
              <EntryFooter name={name} actions={actions} onEdit={onEdit} onRemove={onRemove} />
            )}
          </div>
        )}
      </div>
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
  const elementName = element ? elementLabel(element) : null;
  const hasBody = Boolean(
    filledFacts(facts).length > 0 || children || imageUrl || actions || onEdit || onRemove,
  );
  const head = (
    <>
      <EntrySeal icon={icon} imageUrl={imageUrl} />
      <span className={ENTRY_NAME}>
        <span className={ENTRY_TITLE}>{name}</span>
        <span className={ENTRY_META}>
          <b>{tag ?? label}</b>
          {elementName && <span className={ENTRY_ELEMENT}>{elementName}</span>}
          {summary && <span>{summary}</span>}
        </span>
      </span>
    </>
  );

  return (
    <article
      className={ENTRY}
      data-kind={kind}
      data-entry-open={(hasBody && open) || undefined}
      data-pending={pending || undefined}
      aria-label={name}
      style={element ? ({ "--element": elementColor(element) } as CSSProperties) : undefined}
    >
      <div className={ENTRY_HEAD}>
        {hasBody ? (
          <button
            type="button"
            className={ENTRY_TOGGLE}
            data-entry-toggle
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {head}
            <IconChevronDown className={CHEVRON} aria-hidden="true" />
          </button>
        ) : (
          <div className={ENTRY_TOGGLE}>{head}</div>
        )}
        {quick && <div className={ENTRY_QUICK}>{quick}</div>}
      </div>
      {hasBody && (
        <EntryBody
          open={open}
          name={name}
          facts={facts}
          actions={actions}
          imageAssetId={imageAssetId}
          onEdit={onEdit}
          onRemove={onRemove}
        >
          {children}
        </EntryBody>
      )}
    </article>
  );
}

export function EntryList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className={ENTRIES} aria-label={label}>
      {children}
    </ul>
  );
}
