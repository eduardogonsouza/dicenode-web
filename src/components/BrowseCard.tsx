import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { firstLetter, initials } from "@/utils/format";
import type { BrowseView } from "@/types/browse";

const CARDS =
  "@container/browse grid gap-3 m-0 p-0 list-none data-[view=grid]:not-data-browse-wide:max-[421px]:grid-cols-2 data-[view=grid]:not-data-browse-wide:min-[421px]:grid-cols-[repeat(auto-fill,minmax(min(100%,150px),1fr))] data-[view=grid]:not-data-browse-wide:min-[421px]:gap-4 data-[view=grid]:data-browse-wide:grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] data-[view=grid]:data-browse-wide:gap-5";
const CARD_LAYOUT =
  "relative grid overflow-hidden data-[view=list]:p-3.5 data-[view=list]:@min-[561px]/browse:gap-[18px] data-[view=list]:@max-[561px]/browse:gap-3 data-[view=list]:not-data-browse-wide:@min-[561px]/browse:grid-cols-[112px_minmax(0,1fr)] data-[view=list]:not-data-browse-wide:@max-[561px]/browse:grid-cols-[72px_minmax(0,1fr)] data-[view=list]:data-browse-wide:@min-[561px]/browse:grid-cols-[220px_minmax(0,1fr)] data-[view=list]:data-browse-wide:@max-[561px]/browse:grid-cols-1";
const CARD_STATE =
  "text-text no-underline bg-surface border border-solid border-line rounded-lg [transition:border-color_var(--duration-state)_var(--ease-out)] not-aria-[current=page]:[&:is([href],:has([data-browse-surface]:hover))]:hover:border-line-strong not-aria-[current=page]:[&:is(:focus-visible,:has([data-browse-surface]:focus-visible))]:[outline:2px_solid_var(--brand)] not-aria-[current=page]:outline-offset-2 aria-[current=page]:bg-[var(--current-bg,var(--brand-soft))] aria-[current=page]:border-[color:var(--current-border,var(--brand))] aria-[current=page]:[outline:var(--current-outline,1px_solid_var(--brand))]";
const COLLAPSED_SELECTION =
  "@max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--current-bg:var(--surface)] @max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--current-border:var(--line)] @max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--current-outline:none]";
const CARD = `${CARD_LAYOUT} ${CARD_STATE} ${COLLAPSED_SELECTION}`;
const PHOTO_SIZE =
  "in-data-[view=list]:rounded-md in-[[data-view=list]:not([data-browse-wide])]:@min-[561px]/browse:w-28 in-[[data-view=list]:not([data-browse-wide])]:@min-[561px]/browse:h-[124px] in-[[data-view=list]:not([data-browse-wide])]:@max-[561px]/browse:w-[72px] in-[[data-view=list]:not([data-browse-wide])]:@max-[561px]/browse:h-[88px] in-[[data-view=grid]:not([data-browse-wide])]:aspect-square in-data-browse-wide:aspect-[16/7] in-[[data-view=list][data-browse-wide]]:self-start in-[[data-view=list][data-browse-wide]]:@min-[561px]/browse:w-[220px] in-[[data-view=list][data-browse-wide]]:@max-[561px]/browse:w-full";
const PHOTO_COLOR =
  "bg-raised in-[[data-tinted]:not([data-browse-wide])]:[background:radial-gradient(circle_at_50%_40%,color-mix(in_oklab,var(--tint)_55%,var(--bg))_0%,var(--bg)_72%)] in-[[data-view=list][data-tinted]]:shadow-[inset_0_0_0_4px_var(--tint)] in-[[data-view=grid][data-tinted]]:shadow-[inset_0_-5px_0_var(--tint)] in-data-browse-wide:bg-bg in-data-browse-wide:[background-image:linear-gradient(#6f879326_1px,transparent_1px),linear-gradient(90deg,#6f879326_1px,transparent_1px)] in-data-browse-wide:bg-size-[22px_22px]";
const PHOTO = `grid place-items-center overflow-hidden ${PHOTO_SIZE} ${PHOTO_COLOR}`;
const IMAGE = "[grid-area:1/1] size-full object-cover";
const INITIALS =
  "[font:400_var(--text-roll-result)/1_var(--font-stencil)] tracking-[0.04em] text-text in-data-browse-wide:text-muted";
const BODY = "grid content-start gap-3 min-w-0";
const TOP = "flex flex-wrap items-center gap-y-2 gap-x-3";
const NAME = "[font:800_var(--text-browse-name)/1.2_var(--font-sans)] wrap-anywhere";
const NAME_LINK =
  "relative z-[1] underline [text-decoration-color:var(--line-strong)] [text-underline-offset:4px] hover:[text-decoration-color:var(--brand-ink)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 rounded-[var(--radius-xs)]";
const TAG =
  "py-[3px] px-2 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-raised rounded-sm";
const ACTIONS = "contents @max-[561px]/browse:hidden";
const MOBILE_ACTIONS = "hidden @max-[561px]/browse:block";
const OPEN =
  "flex-none ml-auto py-[9px] px-3.5 [font:600_var(--text-md)/1_var(--font-sans)] text-text bg-raised border border-solid border-line-strong rounded-md @max-[561px]/browse:hidden";
const DESCRIPTION = "m-0 [font:400_var(--text-lg)/1.45_var(--font-sans)] text-muted wrap-anywhere";
const FACTS = "flex flex-wrap gap-y-2.5 gap-x-7 @max-[561px]/browse:gap-x-[18px]";
const FACT = "grid gap-0.5 min-w-0 [overflow-wrap:break-word]";
const LABEL = "[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";
const VALUE =
  "inline-flex items-center gap-1.5 [font-family:var(--font-sans)] text-[length:var(--text-control)] font-semibold leading-[1.3] tabular-nums data-dim:font-normal data-dim:text-muted in-data-[view=grid]:block in-data-[view=grid]:truncate in-data-[view=grid]:text-[length:var(--text-md)]";
const DOT =
  "inline-block size-[9px] flex-none rounded-full in-data-[view=grid]:mr-1.5 in-data-[view=grid]:align-[1px]";
const FOOT =
  "flex flex-wrap items-end justify-between gap-y-2.5 gap-x-5 pt-2.5 [border-top:1px_solid_var(--line)]";
const STATS = "flex flex-wrap gap-y-2.5 gap-x-[22px]";
const STAT =
  "grid gap-[5px] w-[110px] @max-[561px]/browse:flex-[1_1_96px] @max-[561px]/browse:w-auto";
const STAT_HEAD = "flex items-baseline justify-between gap-2";
const BAR = "h-1.5 overflow-hidden bg-raised rounded-[var(--radius-pill)]";
const FILL = "block w-[var(--share)] h-full bg-text rounded-[inherit]";
const NOTE = "[font:400_var(--text-sm)/1.3_var(--font-sans)] text-muted";
const PIN =
  "absolute top-2 px-[7px] text-text bg-raised border border-solid border-line-strong rounded-sm";
const SEAL = `${PIN} right-2 py-1 [font:700_var(--text-sm)/1_var(--font-sans)] shadow-[var(--shadow-sm)] data-numeric:[font:400_var(--text-control)/1_var(--font-stencil)]`;
const BADGE = `${PIN} left-2 max-w-[calc(100%-80px)] py-[3px] [font:600_var(--text-xs)/1.2_var(--font-sans)] wrap-anywhere`;
const CAPTION = "grid gap-1.5 min-w-0 pt-[9px] px-2.5 pb-[11px]";
const CAPTION_NAME = "truncate [font:800_var(--text-control)/1.25_var(--font-sans)]";
const ROW = "grid min-w-0";

export interface BrowseFact {
  label: string;
  value: ReactNode;
  dim?: boolean;
}

export interface BrowseStat {
  label: string;
  value: number;
  max: number | null;
}

interface BrowseCardProps {
  to?: string;
  nameTo?: string;
  view: BrowseView;
  name: string;
  openLabel?: string;
  actions?: ReactNode;
  facts: readonly BrowseFact[];
  gridFacts: readonly BrowseFact[];
  seal?: string;
  stats?: readonly BrowseStat[];
  note?: ReactNode;
  imageUrl?: string;
  tint?: string | null;
  badge?: string;
  current?: boolean;
  wide?: boolean;
  description?: string | null;
}

function Photo({ name, imageUrl, wide }: Pick<BrowseCardProps, "name" | "imageUrl" | "wide">) {
  return (
    <span className={PHOTO}>
      {imageUrl ? (
        <img className={IMAGE} src={imageUrl} alt="" loading="lazy" draggable={false} />
      ) : (
        <span className={INITIALS}>{wide ? initials(name) : firstLetter(name)}</span>
      )}
    </span>
  );
}

function Fact({ fact, className }: { fact: BrowseFact; className: string | undefined }) {
  return (
    <span className={className}>
      <span className={LABEL}>{fact.label}</span>
      <span className={VALUE} data-dim={fact.dim || undefined}>
        {fact.value}
      </span>
    </span>
  );
}

function Stat({ stat }: { stat: BrowseStat }) {
  const share = stat.max ? Math.min(100, Math.max(0, (stat.value / stat.max) * 100)) : null;
  return (
    <span className={STAT}>
      <span className={STAT_HEAD}>
        <span className={LABEL}>{stat.label}</span>
        <span className={VALUE}>
          {stat.max === null ? stat.value : `${stat.value}/${stat.max}`}
        </span>
      </span>
      {share !== null && (
        <span className={BAR}>
          <span className={FILL} style={{ "--share": `${share}%` } as CSSProperties} />
        </span>
      )}
    </span>
  );
}

function CardName({
  name,
  nameTo,
  className,
}: Pick<BrowseCardProps, "name" | "nameTo"> & { className: string }) {
  return nameTo ? (
    <Link to={nameTo} className={`${className} ${NAME_LINK}`}>
      {name}
    </Link>
  ) : (
    <span className={className}>{name}</span>
  );
}

function ListBody({
  name,
  nameTo,
  openLabel,
  facts,
  stats = [],
  note,
  badge,
  actions,
  description,
}: BrowseCardProps) {
  return (
    <span className={BODY}>
      <span className={TOP}>
        <CardName name={name} nameTo={nameTo} className={NAME} />
        {badge && <span className={TAG}>{badge}</span>}
        {actions ? (
          <span className={ACTIONS}>{actions}</span>
        ) : (
          openLabel && (
            <span className={OPEN} aria-hidden="true">
              {openLabel}
            </span>
          )
        )}
      </span>
      {description && <span className={DESCRIPTION}>{description}</span>}
      <span className={FACTS}>
        {facts.map((fact) => (
          <Fact key={fact.label} fact={fact} className={FACT} />
        ))}
      </span>
      {(stats.length > 0 || note) && (
        <span className={FOOT}>
          <span className={STATS}>
            {stats.map((stat) => (
              <Stat key={stat.label} stat={stat} />
            ))}
          </span>
          {note && <span className={NOTE}>{note}</span>}
        </span>
      )}
      {actions && <span className={MOBILE_ACTIONS}>{actions}</span>}
    </span>
  );
}

function GridBody({ name, nameTo, gridFacts, seal, badge }: BrowseCardProps) {
  return (
    <>
      {seal && (
        <span className={SEAL} data-numeric={/\d/.test(seal) || undefined}>
          {seal}
        </span>
      )}
      {badge && <span className={BADGE}>{badge}</span>}
      <span className={CAPTION}>
        <CardName name={name} nameTo={nameTo} className={CAPTION_NAME} />
        {gridFacts.map((fact) => (
          <Fact key={fact.label} fact={fact} className={ROW} />
        ))}
      </span>
    </>
  );
}

export function BrowseCard(props: BrowseCardProps) {
  const { to, view, name, imageUrl, tint, current, wide } = props;
  const shared = {
    className: CARD,
    "data-view": view,
    "data-browse-wide": wide ? "" : undefined,
    "data-tinted": tint ? "" : undefined,
    style: tint ? ({ "--tint": tint } as CSSProperties) : undefined,
  };
  const body = (
    <>
      <Photo name={name} imageUrl={imageUrl} wide={wide} />
      {view === "list" ? (
        <ListBody {...props} />
      ) : (
        <>
          <GridBody {...props} />
          {props.actions}
        </>
      )}
    </>
  );
  return to ? (
    <Link to={to} aria-current={current ? "page" : undefined} {...shared}>
      {body}
    </Link>
  ) : (
    <div {...shared}>{body}</div>
  );
}

interface BrowseCardsProps {
  view: BrowseView;
  wide?: boolean;
  children: ReactNode;
}

export function BrowseCards({ view, wide, children }: BrowseCardsProps) {
  return (
    <ul className={CARDS} data-view={view} data-browse-wide={wide || undefined}>
      {children}
    </ul>
  );
}

export function BrowseDot({ color }: { color: string }) {
  return <span className={DOT} style={{ background: color }} aria-hidden="true" />;
}
