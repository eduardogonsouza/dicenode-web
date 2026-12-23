import { IconAlertTriangle, IconArrowRight, IconFolders } from "@tabler/icons-react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useAssetUrl } from "@/components/ImageField";
import { TextButton } from "@/components/TextButton";
import { useSheetScale } from "@/utils/characters/sheetScale";
import { skills } from "@/utils/ordem/skills";
import type {
  CatalogEntry,
  ClassDef,
  ItemDef,
  ConditionDef,
  OrdemCatalog,
  OriginDef,
  PatenteDef,
  PowerDef,
  RitualDef,
  TrailDef,
  UpgradeDef,
  VitalFormula,
  WeaponDef,
} from "@/types/ordem";
import {
  categoryLabel,
  conditionGroupLabel,
  creditLabel,
  creditNote,
  grantingOrigin,
  gripLabel,
  humanize,
  itemKindLabel,
  parseRitualVersion,
  powerKindLabel,
  proficiencyLabel,
  purposeLabel,
  readDetails,
  sentence,
  sentencesOf,
  sourceLine,
  upgradeTargetLabel,
  upgradeTypeLabel,
  type EntryDetails,
} from "@/utils/catalog/details";
import { ElementName, EntryLine } from "./EntryLine";
import { costOf, type KindSpec } from "@/utils/catalog/kinds";
import { costLabel } from "@/utils/catalog/powerCost";
import { RulesReading } from "./RulesReading";
import {
  CATALOG_SECTION,
  CATALOG_SECTION_TITLE,
  CATALOG_PROSE,
  CATALOG_FOLD,
} from "@/components/readingClasses";

const CATALOG_STATS = [
  "grid [grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr))] gap-[14px_22px] m-0 [&>div]:min-w-0 [&>div]:pt-2",
  "[&>div]:[border-top:1px_solid_var(--line-strong)] [&_dt]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_dt]:text-muted",
  "[&_dd]:m-[4px_0_0] [&_dd]:[font:700_var(--text-display-sm)/1.3_var(--font-sans)] [&_dd]:wrap-anywhere",
].join(" ");

const CATALOG_BLOCK = [
  "grid gap-1.5 p-[12px_14px_14px] bg-bg border border-solid border-line rounded-md [&_h4]:flex [&_h4]:flex-wrap",
  "[&_h4]:items-baseline [&_h4]:gap-[4px_10px] [&_h4]:m-0 [&_h4]:[font:800_var(--text-display-sm)/1.3_var(--font-sans)]",
].join(" ");

const CATALOG_NEX = "[font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted";

const CATALOG_TRAILS_OPEN = "grid gap-3";

const CATALOG_TRAILS =
  "grid [grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-[26px_14px] m-0 p-[16px_0_0] list-none [&_li]:grid";

const CATALOG_TRAIL = [
  "relative grid [grid-template-rows:auto_auto_1fr_auto] content-start gap-1.5 p-[16px_16px_12px] no-underline text-on-brand",
  "bg-brand [border-radius:0_var(--radius-md)_var(--radius-md)_var(--radius-md)]",
  "[box-shadow:0_1px_0_rgba(0,0,0,0.1490196078),0_8px_16px_-10px_rgba(0,0,0,0.5019607843)]",
  "[transition:transform_var(--duration-state)_var(--ease-out),box-shadow_var(--duration-state)_var(--ease-out)]",
  "in-data-catalog-reading:no-underline motion-safe:hover:[transform:translateY(-3px)]",
  "hover:[box-shadow:0_1px_0_rgba(0,0,0,0.1490196078),0_14px_22px_-12px_rgba(0,0,0,0.6)]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:3px] motion-reduce:[transition:none]",
].join(" ");

const CATALOG_TRAIL_TAB = [
  "absolute bottom-full left-0 p-[4px_16px_2px_12px] [font:400_var(--text-lg)/1_var(--font-stencil)] bg-brand",
  "[border-radius:var(--radius-md)_var(--radius-md)_0_0] [clip-path:polygon(0_0,calc(100%_-_8px)_0,100%_100%,0_100%)]",
].join(" ");

const CATALOG_TRAIL_NAME = "[font:800_var(--text-touch)/1.2_var(--font-sans)]";

const CATALOG_TRAIL_FIRST = "[font:600_var(--text-xs)/1.35_var(--font-sans)]";

const CATALOG_TRAIL_TEXT =
  "[display:-webkit-box] overflow-hidden [font:500_var(--text-md)/1.45_var(--font-sans)] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]";

const CATALOG_TRAIL_OPEN =
  "inline-flex items-center gap-1.5 mt-1 pt-2 [font:700_var(--text-md)/1_var(--font-sans)] [border-top:1px_solid_color-mix(in_oklab,var(--line-strong)_35%,transparent)] [&_svg]:w-4 [&_svg]:h-4";

const CATALOG_TRAILS_CLOSE = "justify-self-start";

const CATALOG_TRAIL_STACK = [
  "relative grid [justify-items:start] gap-0.5 w-[min(100%_-_24px,340px)] m-[34px_0_0] p-[18px_18px_14px] [font:inherit]",
  "text-left text-on-brand bg-brand border-0 [border-radius:0_var(--radius-md)_var(--radius-md)_var(--radius-md)] cursor-pointer",
  "[box-shadow:8px_-8px_0_color-mix(in_oklab,var(--brand)_84%,var(--line-strong)),16px_-16px_0_color-mix(in_oklab,var(--brand)_70%,var(--line-strong)),0_10px_18px_-10px_rgba(0,0,0,0.5019607843)]",
  "[transition:box-shadow_var(--duration-moment)_var(--ease-out)]",
  "hover:[box-shadow:10px_-12px_0_color-mix(in_oklab,var(--brand)_84%,var(--line-strong)),20px_-24px_0_color-mix(in_oklab,var(--brand)_70%,var(--line-strong)),0_14px_22px_-12px_rgba(0,0,0,0.6)]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:4px] motion-reduce:[transition:none]",
].join(" ");

const CATALOG_TRAIL_STACK_TAB = [
  "absolute bottom-full left-0 p-[7px_22px_4px_12px] [font:600_var(--text-xs)/1_var(--font-sans)] bg-brand",
  "[border-radius:var(--radius-md)_var(--radius-md)_0_0] [clip-path:polygon(0_0,calc(100%_-_10px)_0,100%_100%,0_100%)]",
].join(" ");

const CATALOG_TRAIL_STACK_COUNT = "[font:400_var(--text-empty)/1_var(--font-stencil)]";

const CATALOG_TRAIL_STACK_LABEL = "[font:600_var(--text-control)/1.3_var(--font-sans)]";

const CATALOG_MEMO =
  "grid gap-2.5 p-[14px_16px_16px_18px] bg-bg border border-solid border-line-strong rounded-md [border-left-width:6px]";

const CATALOG_MEMO_TITLE =
  "flex items-center gap-2 m-0 [font:600_var(--text-xs)/1.2_var(--font-sans)] [&_svg]:w-4.5 [&_svg]:h-4.5";

const CATALOG_MEMO_ICON = "inline-flex [transform-origin:50%_90%]";

const CATALOG_MEMO_LIST = [
  "grid gap-2 m-0 p-0 list-none [counter-reset:memo] [&_li]:grid [&_li]:[grid-template-columns:30px_minmax(0,1fr)]",
  "[&_li]:gap-2.5 [&_li]:[font:500_var(--text-control)/1.5_var(--font-sans)] [&_li]:[counter-increment:memo]",
  "[&_li::before]:[content:counter(memo,decimal-leading-zero)]",
  "[&_li::before]:[font:400_var(--text-control)/1.5_var(--font-stencil)] [&_li::before]:text-muted [&_li+li]:pt-2",
  "[&_li+li]:[border-top:1px_solid_var(--line)]",
].join(" ");

const CATALOG_VITALS = [
  "grid [grid-template-columns:repeat(auto-fill,minmax(min(100%,130px),1fr))] gap-2.5 m-0 [&>div]:grid [&>div]:content-start",
  "[&>div]:gap-1 [&>div]:p-[10px_12px_12px] [&>div]:bg-raised [&>div]:rounded-md",
  "[&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-0",
  "[&_dd]:[font:700_var(--text-control)/1.2_var(--font-sans)] [&_b]:[font:400_var(--text-nav-title)/1_var(--font-stencil)]",
  "[&_small]:block [&_small]:mt-1 [&_small]:[font:500_var(--text-md)/1.3_var(--font-sans)] [&_small]:text-muted",
].join(" ");

const CATALOG_LEDE = "m-0 [font:700_var(--text-display-sm)/1.45_var(--font-sans)]";

const CATALOG_TABLE_SCROLL = "overflow-x-auto";

const CATALOG_PROGRESS = [
  "w-full [border-collapse:collapse] font-medium text-[length:var(--text-lg)] leading-[1.4] [font-family:var(--font-sans)]",
  "tabular-nums [&_th]:p-[6px_12px_6px_0] [&_th]:text-left [&_th]:align-top [&_th]:[border-bottom:1px_solid_var(--line)]",
  "[&_td]:p-[6px_12px_6px_0] [&_td]:text-left [&_td]:align-top [&_td]:[border-bottom:1px_solid_var(--line)]",
  "[&_thead_th]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_thead_th]:whitespace-nowrap [&_thead_th]:text-muted",
  "[&_thead_th]:[border-bottom:2px_solid_var(--line-strong)] [&_tbody_th]:w-16",
  "[&_tbody_th]:[font:400_var(--text-control)/1.4_var(--font-stencil)] [&_td:last-child]:w-[110px] [&_td:last-child]:pr-0",
  "[&_td:last-child]:text-right [&_thead_th:last-child]:w-[110px] [&_thead_th:last-child]:pr-0",
  "[&_thead_th:last-child]:text-right",
].join(" ");

const CATALOG_TRACK = "grid m-0 p-0 list-none";

const CATALOG_STEP =
  "grid [grid-template-columns:76px_minmax(0,1fr)] @max-[561px]/reading:grid-cols-[62px_minmax(0,1fr)]";

const CATALOG_MARK = [
  "relative grid content-start [justify-items:end] p-[4px_14px_0_0] [border-right:2px_solid_var(--line-strong)]",
  "after:[content:''] after:absolute after:top-3 after:right-[-2px] after:w-[9px] after:h-0.5 after:bg-brand",
  "[&_small]:[font:600_var(--text-xs)/1_var(--font-sans)] [&_small]:text-muted",
  "[&_span]:[font:400_var(--text-nav-title-sm)/1.1_var(--font-stencil)] @max-[561px]/reading:pr-2.5",
  "@max-[561px]/reading:[&_span]:text-[length:var(--text-touch)]",
].join(" ");

const CATALOG_STEP_BODY =
  "grid gap-1 p-[0_0_22px_18px] [&_h4]:m-0 [&_h4]:[font:800_var(--text-display-sm)/1.3_var(--font-sans)] [[data-catalog-step]:last-child_&]:pb-0";

const CATALOG_RANKS =
  "grid [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))] gap-2 m-0 p-0 list-none";

const CATALOG_RANK = [
  "grid gap-1.5 h-full py-2.5 px-3 no-underline bg-raised border border-solid border-line rounded-md",
  "[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "[&:hover:not([aria-current=true])]:bg-hover [[data-catalog-reading]_&[aria-current=true]]:text-on-brand",
  "[[data-catalog-reading]_&[aria-current=true]]:bg-brand [[data-catalog-reading]_&[aria-current=true]]:border-line-strong",
].join(" ");

const CATALOG_BARS = "flex gap-[3px] h-3.5 [&_i]:w-[5px] [&_i]:[background:currentColor]";

const CATALOG_RANK_NAME = "[font:800_var(--text-lg)/1.2_var(--font-sans)]";

const CATALOG_RANK_PRESTIGE =
  "[font:500_var(--text-md)/1_var(--font-sans)] [opacity:0.85] [&_b]:[font:400_var(--text-control)/1_var(--font-stencil)]";

const CATALOG_HOMEBREW =
  "justify-self-start inline-block mr-2 py-0.5 px-1.5 bg-brand text-on-brand [font:700_var(--text-micro)/1.2_var(--font-sans)]";

const CATALOG_VERSIONS =
  "grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-2.5";

const CATALOG_VERSION = [
  "grid content-start gap-2 p-[12px_14px_14px] bg-bg border border-solid border-line-strong rounded-md [&_h4]:flex",
  "[&_h4]:items-center [&_h4]:justify-between [&_h4]:gap-2.5 [&_h4]:m-0",
  "[&_h4]:[font:800_var(--text-control)/1.3_var(--font-sans)]",
].join(" ");

const CATALOG_VERSION_COST =
  "flex-none p-[3px_7px_2px] [font:400_var(--text-lg)/1_var(--font-stencil)] text-on-brand bg-brand";

const CATALOG_VERSION_NEED = "m-0 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted";

const CATALOG_READING = [
  "rounded-lg [container:reading/inline-size] grid [flex:1_0_auto] content-start gap-5.5 p-[24px_28px_20px] text-text bg-surface",
  "[box-shadow:var(--shadow-md)] [&_a]:text-text [&_a]:[text-decoration-thickness:1px] [&_a]:[text-underline-offset:3px]",
  "[&_a:focus-visible]:[outline:2px_solid_var(--brand)] [&_a:focus-visible]:[outline-offset:2px]",
  "[&_summary:focus-visible]:[outline:2px_solid_var(--brand)] [&_summary:focus-visible]:[outline-offset:2px]",
  "[@media(hover:hover)]:[&_a:hover]:[text-decoration-thickness:2px] max-[801px]:p-[20px_16px_16px]",
].join(" ");

const CATALOG_HEAD =
  "grid gap-1.5 pb-3.5 [border-bottom:1px_solid_var(--line)] [&:has(+[data-catalog-source])]:pb-0 [&:has(+[data-catalog-source])]:[border-bottom:none]";

const CATALOG_READING_IMAGE =
  "w-24 h-24 mb-2 object-cover border border-solid border-line-strong rounded-md";

const CATALOG_READING_NAME =
  "m-0 [font:800_var(--text-display-lg)/1.15_var(--font-sans)] [letter-spacing:-0.015em] @max-[561px]/reading:text-[length:var(--text-vital)]";

const CATALOG_KIND =
  "flex flex-wrap items-baseline gap-[4px_12px] m-0 [font:500_var(--text-lg)/1.4_var(--font-sans)] text-muted [&_b]:[font:600_var(--text-xs)/1.4_var(--font-sans)] [&_b]:text-text";

const CATALOG_READING_ACTIONS = "flex flex-wrap gap-2.5";

const CATALOG_SOURCE =
  "m-0 pt-2.5 [font:400_var(--text-xs)/1.4_var(--font-sans)] text-muted [border-top:1px_solid_var(--line)]";

interface ReadingProps {
  entry: CatalogEntry;
  kind: KindSpec;
  catalog: OrdemCatalog;
  entries: readonly CatalogEntry[];
  campaignName?: string;
  actions?: ReactNode;
}

type Stat = readonly [label: string, value: ReactNode];

const CATEGORIES = ["I", "II", "III", "IV"];
const GAIN_LABELS = { nex: "por NEX", stage: "por estágio", none: null } as const;

const skillLabel = (key: string) => skills.find((skill) => skill.key === key)?.label ?? key;

const isShown = (value: ReactNode) =>
  value !== null && value !== undefined && value !== "" && value !== false;

function Stats({ items }: { items: readonly Stat[] }) {
  const shown = items.filter(([, value]) => isShown(value));
  if (shown.length === 0) {
    return null;
  }
  return (
    <dl className={CATALOG_STATS}>
      {shown.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={CATALOG_SECTION} aria-label={title}>
      <h3 className={CATALOG_SECTION_TITLE}>{title}</h3>
      {children}
    </section>
  );
}

function Prose({ children }: { children: ReactNode }) {
  if (children === null || children === undefined || children === "" || children === false) {
    return null;
  }
  return <p className={CATALOG_PROSE}>{children}</p>;
}

function Block({ title, tag, children }: { title: string; tag?: ReactNode; children: ReactNode }) {
  return (
    <div className={CATALOG_BLOCK}>
      <h4>
        {tag && <span className={CATALOG_NEX}>{tag}</span>}
        {title}
      </h4>
      <Prose>{children}</Prose>
    </div>
  );
}

function Links({ items }: { items: ReadonlyArray<{ to: string; label: string }> }) {
  return items.map((item, index) => (
    <span key={item.to}>
      {index > 0 && ", "}
      <Link to={item.to}>{item.label}</Link>
    </span>
  ));
}

function Vital({
  label,
  vital,
  gain,
}: {
  label: string;
  vital: VitalFormula;
  gain: string | null;
}) {
  return (
    <div>
      <dt>{label}</dt>{" "}
      <dd>
        <b>{vital.base}</b>
        {vital.attribute && <span> + {vital.attribute.toUpperCase()}</span>}
        {gain && (
          <small>
            +{vital.perNex} {gain}
          </small>
        )}
      </dd>
    </div>
  );
}

const FOLDER_SPRING = { type: "spring", stiffness: 260, damping: 22 } as const;

const FAN: Variants = {
  open: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
  closed: { transition: { staggerChildren: 0.035, staggerDirection: -1 } },
};

const FOLDER: Variants = {
  closed: (index: number) => ({
    opacity: 0,
    x: -36 - (index % 4) * 46,
    y: -26,
    rotate: -9 + (index % 4) * 2,
    scale: 0.9,
    transition: { duration: 0.18, ease: "easeIn" },
  }),
  open: { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, transition: FOLDER_SPRING },
};

function TrailFolders({ trails, owner }: { trails: readonly TrailDef[]; owner: string }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const toggled = useRef(false);
  const listRef = useRef<HTMLUListElement>(null);
  const stackRef = useRef<HTMLButtonElement>(null);
  const toggle = (next: boolean) => {
    toggled.current = true;
    setOpen(next);
  };
  const focusFirst = (definition: unknown) => {
    if (definition === "open" && toggled.current) {
      listRef.current?.querySelector("a")?.focus({ preventScroll: true });
    }
  };
  const focusStack = () => {
    if (toggled.current) {
      stackRef.current?.focus({ preventScroll: true });
    }
  };
  return (
    <Section title={`Trilhas · ${trails.length}`}>
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.div
            key="open"
            className={CATALOG_TRAILS_OPEN}
            initial="closed"
            animate="open"
            exit="closed"
          >
            <motion.ul
              ref={listRef}
              id={listId}
              className={CATALOG_TRAILS}
              variants={FAN}
              onAnimationComplete={focusFirst}
            >
              {trails.map((trail, index) => {
                const first = trail.abilities[0];
                return (
                  <motion.li key={trail.id} custom={index} variants={FOLDER}>
                    <Link to={`/catalogo/trilhas/${trail.id}`} className={CATALOG_TRAIL}>
                      <span className={CATALOG_TRAIL_TAB} aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className={CATALOG_TRAIL_NAME}>{trail.name}</span>
                      {first && (
                        <span className={CATALOG_TRAIL_FIRST}>
                          {first.nex > 0 ? `NEX ${first.nex}%` : "Começa com"} · {first.name}
                        </span>
                      )}
                      <span className={CATALOG_TRAIL_TEXT}>{trail.description}</span>
                      <span className={CATALOG_TRAIL_OPEN}>
                        Abrir trilha <IconArrowRight aria-hidden="true" />
                      </span>
                    </Link>
                  </motion.li>
                );
              })}
            </motion.ul>
            <TextButton className={CATALOG_TRAILS_CLOSE} onClick={() => toggle(false)}>
              <IconFolders aria-hidden="true" />
              Fechar as trilhas
            </TextButton>
          </motion.div>
        ) : (
          <motion.button
            key="stack"
            type="button"
            ref={stackRef}
            className={CATALOG_TRAIL_STACK}
            aria-expanded={false}
            aria-controls={listId}
            onClick={() => toggle(true)}
            initial={{ opacity: 0, y: -10, scale: 0.94, rotate: -2 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0, transition: FOLDER_SPRING }}
            exit={{ opacity: 0, y: -8, scale: 0.96, rotate: 2, transition: { duration: 0.14 } }}
            whileTap={{ scale: 0.97 }}
            onAnimationComplete={focusStack}
          >
            <span className={CATALOG_TRAIL_STACK_TAB}>Trilhas</span>
            <span className={CATALOG_TRAIL_STACK_COUNT}>{trails.length}</span>
            <span className={CATALOG_TRAIL_STACK_LABEL}>
              {trails.length === 1 ? "trilha" : "trilhas"} de {owner}
            </span>
            <span className={CATALOG_TRAIL_OPEN}>
              Ver as trilhas <IconArrowRight aria-hidden="true" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </Section>
  );
}

const MEMO: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
};

const MEMO_LINE: Variants = {
  hidden: { opacity: 0, x: -10 },
  shown: { opacity: 1, x: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
};

function Requirements({ text }: { text: string }) {
  const sentences = sentencesOf(text);
  return (
    <section className={CATALOG_MEMO} aria-label="Antes de escolher">
      <h3 className={CATALOG_MEMO_TITLE}>
        <motion.span
          className={CATALOG_MEMO_ICON}
          animate={{ rotate: [0, -14, 11, -7, 4, 0] }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <IconAlertTriangle aria-hidden="true" />
        </motion.span>
        Antes de escolher
      </h3>
      <motion.ol className={CATALOG_MEMO_LIST} variants={MEMO} initial="hidden" animate="shown">
        {sentences.map((line) => (
          <motion.li key={line} variants={MEMO_LINE}>
            {line}
          </motion.li>
        ))}
      </motion.ol>
    </section>
  );
}

function OriginReading({ origin, catalog }: { origin: OriginDef; catalog: OrdemCatalog }) {
  const powers = origin.grants.flatMap((grant) =>
    grant.kind === "power" ? (catalog.findPower(grant.powerId) ?? []) : [],
  );
  const trained = origin.grants.flatMap((grant) =>
    grant.kind === "skill-trained" ? [skillLabel(grant.skill)] : [],
  );
  const choices = origin.grants.flatMap((grant) =>
    grant.kind === "skill-choice"
      ? [`${grant.count} entre ${grant.from.map(skillLabel).join(", ") || "qualquer perícia"}`]
      : [],
  );
  const items = origin.grants.flatMap((grant) => (grant.kind === "item" ? [grant.itemId] : []));
  return (
    <>
      <Stats
        items={[
          ["Perícias treinadas", trained.join(", ")],
          ["Escolha", choices.join("; ")],
          [
            "Poder",
            powers.length > 0 && (
              <Links
                items={powers.map((power) => ({
                  to: `/catalogo/poderes/${power.id}`,
                  label: `Poder: ${power.name}`,
                }))}
              />
            ),
          ],
          ["Itens", items.join(", ")],
        ]}
      />
      <Prose>{origin.description}</Prose>
      {powers.length > 0 && (
        <Section title="Poder de origem">
          {powers.map((power) => (
            <Block key={power.id} title={power.name}>
              {power.description}
            </Block>
          ))}
        </Section>
      )}
    </>
  );
}

function ClassReading({
  klass,
  details,
  catalog,
}: {
  klass: ClassDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
}) {
  const gain = GAIN_LABELS[klass.progression];
  const trails = catalog.trailsForClass(klass.id);
  const { trained, choices, freeBase, freeUsesIntellect } = klass.skills;
  return (
    <>
      <dl className={CATALOG_VITALS}>
        <Vital label="PV" vital={klass.pv} gain={gain} />
        <Vital label="PE" vital={klass.pe} gain={gain} />
        <Vital label="SAN" vital={klass.san} gain={gain} />
        {klass.pd && <Vital label="PD" vital={klass.pd} gain={gain} />}
      </dl>
      <Stats
        items={[
          ["Perícias treinadas", trained.map(skillLabel).join(", ")],
          ...choices.map((choice, index): Stat => [
            choices.length > 1 ? `Escolha ${index + 1}` : "Escolha",
            `${choice.count} entre ${choice.from.map(skillLabel).join(", ")}`,
          ]),
          ["Perícias livres", `${freeBase}${freeUsesIntellect ? " + INT" : ""} à escolha`],
          ["Proficiências", klass.proficiencies.map(proficiencyLabel).join(", ")],
        ]}
      />
      {klass.tagline && <p className={CATALOG_LEDE}>{klass.tagline}</p>}
      {klass.paragraphs.map((paragraph) => (
        <Prose key={paragraph}>{paragraph}</Prose>
      ))}
      <Section title="Habilidades">
        {klass.abilities.map((ability) => (
          <Block
            key={ability.name}
            title={ability.name}
            tag={ability.stage > 0 && `Estágio ${ability.stage}`}
          >
            {ability.description}
          </Block>
        ))}
      </Section>
      {trails.length > 0 && <TrailFolders trails={trails} owner={klass.name} />}
      {details.nexTable.length > 0 && (
        <details className={CATALOG_FOLD}>
          <summary>Progressão por NEX</summary>
          <div className={CATALOG_TABLE_SCROLL}>
            <table className={CATALOG_PROGRESS}>
              <thead>
                <tr>
                  <th scope="col">NEX</th>
                  <th scope="col">Habilidades</th>
                  <th scope="col">Limite de PE</th>
                </tr>
              </thead>
              <tbody>
                {details.nexTable.map((row) => (
                  <tr key={row.nex_percentual}>
                    <th scope="row">{row.nex_percentual}%</th>
                    <td>{row.habilidades.join(", ")}</td>
                    <td>{row.limite_pe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {details.equipment && (
        <Section title="Equipamento">
          <Prose>{details.equipment}</Prose>
        </Section>
      )}
    </>
  );
}

function TrailReading({
  trail,
  details,
  catalog,
}: {
  trail: TrailDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
}) {
  const klass = catalog.findClass(trail.classId);
  return (
    <>
      <Stats
        items={[
          ["Classe", klass && <Link to={`/catalogo/classes/${klass.id}`}>{klass.name}</Link>],
        ]}
      />
      {details.requirements && <Requirements text={details.requirements} />}
      <Prose>{trail.description}</Prose>
      <Section title="Habilidades">
        <ol className={CATALOG_TRACK}>
          {trail.abilities.map((ability) => (
            <li key={ability.name} data-catalog-step="" className={CATALOG_STEP}>
              <span className={CATALOG_MARK}>
                {ability.nex > 0 && (
                  <>
                    <small>NEX</small> <span>{ability.nex}%</span>
                  </>
                )}
                {ability.nex === 0 && ability.stage > 0 && (
                  <>
                    <small>Estágio</small> <span>{ability.stage}</span>
                  </>
                )}
              </span>
              <div className={CATALOG_STEP_BODY}>
                <h4>{ability.name}</h4>
                <Prose>{ability.description}</Prose>
              </div>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

function PowerReading({
  entry,
  power,
  details,
  catalog,
}: {
  entry: CatalogEntry;
  power: PowerDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
}) {
  const klass = catalog.findClass(power.classId);
  const origin = grantingOrigin(catalog, power.id);
  const cost = costOf(entry, catalog);
  return (
    <>
      <Stats
        items={[
          ["Tipo", powerKindLabel(power.kind)],
          ["Classe", klass && <Link to={`/catalogo/classes/${klass.id}`}>{klass.name}</Link>],
          ["Origem", origin && <Link to={`/catalogo/origens/${origin.id}`}>{origin.name}</Link>],
          ["Custo", cost ? costLabel(cost) : "Sem custo"],
          ["Pré-requisito", power.prerequisites],
          ["Duração", details.extra.duracao],
          ["Frequência", details.extra.frequencia],
          ["Repetível", power.repeatable && "Sim"],
        ]}
      />
      <Prose>{power.description}</Prose>
    </>
  );
}

function PatenteReading({
  patente,
  details,
  catalog,
  entries,
}: {
  patente: PatenteDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
  entries: readonly CatalogEntry[];
}) {
  const note = creditNote(entries, patente.creditLimit);
  return (
    <>
      <ol className={CATALOG_RANKS} aria-label="Carreira na Ordem">
        {catalog.patentes.map((rank) => (
          <li key={rank.id}>
            <Link
              to={`/catalogo/patentes/${rank.id}`}
              className={CATALOG_RANK}
              aria-current={rank.id === patente.id ? "true" : undefined}
            >
              <span className={CATALOG_BARS} aria-hidden="true">
                {Array.from({ length: rank.order }, (_, bar) => (
                  <i key={bar} />
                ))}
              </span>
              <span className={CATALOG_RANK_NAME}>{rank.name}</span>
              <span className={CATALOG_RANK_PRESTIGE}>
                <b>{rank.minPrestige}</b> PP
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <Stats
        items={[
          ["Prestígio mínimo", `${patente.minPrestige} PP`],
          ["Limite de crédito", creditLabel(patente.creditLimit)],
        ]}
      />
      {note && <Prose>{note}</Prose>}
      <Section title="Itens por categoria">
        <Stats
          items={CATEGORIES.map((category): Stat => [
            category,
            patente.itemLimits[category] || "—",
          ])}
        />
        {details.extra.itens_categoria_0 && (
          <Prose>Categoria 0: {details.extra.itens_categoria_0}</Prose>
        )}
      </Section>
    </>
  );
}

function WeaponReading({ weapon }: { weapon: WeaponDef }) {
  return (
    <>
      <Stats
        items={[
          ["Dano", `${weapon.damage} ${humanize(weapon.damageType)}`],
          ["Crítico", weapon.critical],
          ["Alcance", weapon.range && sentence(humanize(weapon.range))],
          ["Proficiência", proficiencyLabel(weapon.proficiency)],
          ["Empunhadura", gripLabel(weapon.grip)],
          ["Uso", purposeLabel(weapon.purpose)],
          ["Categoria", categoryLabel(weapon.category)],
          ["Espaços", weapon.slots],
        ]}
      />
      <Prose>
        {weapon.note ||
          `${purposeLabel(weapon.purpose)} de ${gripLabel(weapon.grip).toLowerCase()}, ${proficiencyLabel(weapon.proficiency).toLowerCase()}.`}
      </Prose>
    </>
  );
}

export function HomebrewMark({ campaignName }: { campaignName: string | undefined }) {
  return <span className={CATALOG_HOMEBREW}>HB · {campaignName ?? "campanha"}</span>;
}

function ItemReading({ item }: { item: ItemDef }) {
  return (
    <>
      <Stats
        items={[
          ["Tipo", itemKindLabel(item.itemKind)],
          ["Categoria", categoryLabel(item.category)],
          ["Espaços", item.slots],
          ["Defesa", item.defense ? `+${item.defense}` : ""],
          ["Elemento", item.element ? humanize(item.element) : ""],
        ]}
      />
      {item.description && <Prose>{item.description}</Prose>}
    </>
  );
}

function RitualVersions({ versions }: { versions: readonly string[] }) {
  return (
    <Section title="Versões">
      <div className={CATALOG_VERSIONS}>
        {versions.map((text) => {
          const version = parseRitualVersion(text);
          if (!version) {
            return <Prose key={text}>{text}</Prose>;
          }
          return (
            <div key={text} data-catalog-version="" className={CATALOG_VERSION}>
              <h4>
                {version.name}
                <span className={CATALOG_VERSION_COST}>{version.cost}</span>
              </h4>
              <Prose>{sentence(version.effect)}</Prose>
              {version.requirement && <p className={CATALOG_VERSION_NEED}>{version.requirement}</p>}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function RitualReading({ ritual }: { ritual: RitualDef }) {
  return (
    <>
      <Stats
        items={[
          ["Execução", sentence(ritual.execution)],
          ["Alcance", sentence(ritual.range)],
          ["Alvo", sentence(ritual.target)],
          ["Duração", sentence(ritual.duration)],
          ["Resistência", sentence(ritual.resistance)],
        ]}
      />
      <Prose>{ritual.description}</Prose>
      {ritual.upgrades.length > 0 && <RitualVersions versions={ritual.upgrades} />}
    </>
  );
}

function UpgradeReading({ upgrade }: { upgrade: UpgradeDef }) {
  const curse = upgrade.type === "maldicao";
  return (
    <>
      <Stats
        items={[
          ["Tipo", upgradeTypeLabel(upgrade.type)],
          ["Para", upgradeTargetLabel(upgrade.target)],
          ["Elemento", curse && <ElementName value={upgrade.element || "varia"} />],
          ["Categoria", !curse && "+I no item"],
        ]}
      />
      <Prose>{upgrade.description}</Prose>
    </>
  );
}

function ConditionReading({ condition }: { condition: ConditionDef }) {
  const group = conditionGroupLabel(condition.group);
  return (
    <>
      <Stats items={[["Tipo", group && `Condição de ${group.toLowerCase()}`]]} />
      <Prose>{condition.description}</Prose>
    </>
  );
}

function ReadingBody({
  entry,
  details,
  catalog,
  entries,
}: Omit<ReadingProps, "kind" | "campaignName" | "actions"> & { details: EntryDetails }) {
  const slug = entry.slug;
  switch (entry.kind) {
    case "origin": {
      const origin = catalog.findOrigin(slug);
      return origin && <OriginReading origin={origin} catalog={catalog} />;
    }
    case "class": {
      const klass = catalog.findClass(slug);
      return klass && <ClassReading klass={klass} details={details} catalog={catalog} />;
    }
    case "trail": {
      const trail = catalog.findTrail(slug);
      return trail && <TrailReading trail={trail} details={details} catalog={catalog} />;
    }
    case "power": {
      const power = catalog.findPower(slug);
      return (
        power && <PowerReading entry={entry} power={power} details={details} catalog={catalog} />
      );
    }
    case "patente": {
      const patente = catalog.findPatente(slug);
      return (
        patente && (
          <PatenteReading patente={patente} details={details} catalog={catalog} entries={entries} />
        )
      );
    }
    case "weapon": {
      const weapon = catalog.findWeapon(slug);
      return weapon && <WeaponReading weapon={weapon} />;
    }
    case "ritual": {
      const ritual = catalog.findRitual(slug);
      return ritual && <RitualReading ritual={ritual} />;
    }
    case "item": {
      const item = catalog.items.find((candidate) => candidate.id === slug);
      return item && <ItemReading item={item} />;
    }
    case "upgrade": {
      const upgrade = catalog.findUpgrade(slug);
      return upgrade && <UpgradeReading upgrade={upgrade} />;
    }
    case "condition": {
      const condition = catalog.findCondition(slug);
      return condition && <ConditionReading condition={condition} />;
    }
    default:
      return <RulesReading data={entry.data} />;
  }
}

export function Reading({ entry, kind, catalog, entries, campaignName, actions }: ReadingProps) {
  const scale = useSheetScale();
  const line = kind.line?.(entry, catalog);
  const details = readDetails(entry);
  const source = sourceLine(entry, details);
  const imageId = (entry.data as { imageAssetId?: unknown } | null)?.imageAssetId;
  const imageUrl = useAssetUrl(typeof imageId === "string" ? imageId : null);
  return (
    <motion.article
      data-catalog-reading=""
      className={CATALOG_READING}
      style={{ zoom: scale }}
      aria-label={entry.name}
      initial={{ opacity: 0, y: 14, rotate: -0.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
    >
      <header className={CATALOG_HEAD}>
        {imageUrl && <img className={CATALOG_READING_IMAGE} src={imageUrl} alt="" />}
        <h2 className={CATALOG_READING_NAME}>{entry.name}</h2>
        <p className={CATALOG_KIND}>
          <b>{kind.singular}</b>
          {line && <EntryLine line={line} />}
        </p>
        {entry.campaignId && <HomebrewMark campaignName={campaignName} />}
      </header>
      <ReadingBody entry={entry} details={details} catalog={catalog} entries={entries} />
      {actions && <div className={CATALOG_READING_ACTIONS}>{actions}</div>}
      {source && (
        <p data-catalog-source="" className={CATALOG_SOURCE}>
          {source}
        </p>
      )}
    </motion.article>
  );
}
