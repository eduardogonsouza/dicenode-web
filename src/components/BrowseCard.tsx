import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { initials } from "@/utils/format";
import type { BrowseView } from "@/types/browse";
import styles from "@/styles/browse.module.scss";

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
  view: BrowseView;
  name: string;
  openLabel?: string;
  actions?: ReactNode;
  facts: readonly BrowseFact[];
  gridFacts: readonly BrowseFact[];
  seal?: string;
  stats?: readonly BrowseStat[];
  note?: string;
  imageUrl?: string;
  tint?: string | null;
  badge?: string;
  current?: boolean;
  wide?: boolean;
  description?: string | null;
}

const LIST_CARD = "@max-[561px]/browse:grid-cols-[72px_minmax(0,1fr)] @max-[561px]/browse:gap-3";
const WIDE_LIST_CARD = "@max-[561px]/browse:grid-cols-1 @max-[561px]/browse:gap-3";
const LIST_PHOTO = "@max-[561px]/browse:w-[72px] @max-[561px]/browse:h-[88px]";
const WIDE_LIST_PHOTO = "@max-[561px]/browse:w-full @max-[561px]/browse:h-auto";
const NARROW_GRID = "max-[421px]:grid-cols-2 max-[421px]:gap-3";

function cardClasses(view: BrowseView, wide: boolean | undefined) {
  if (view !== "list") return { card: "", photo: "" };
  return wide
    ? { card: WIDE_LIST_CARD, photo: WIDE_LIST_PHOTO }
    : { card: LIST_CARD, photo: LIST_PHOTO };
}

function Photo({
  name,
  imageUrl,
  className,
}: {
  name: string;
  imageUrl: string | undefined;
  className: string;
}) {
  return (
    <span className={`${styles.browsePhoto} ${className}`}>
      {imageUrl ? (
        <img src={imageUrl} alt="" loading="lazy" draggable={false} />
      ) : (
        <span className={styles.browseInitials}>{initials(name)}</span>
      )}
    </span>
  );
}

function Fact({ fact, className }: { fact: BrowseFact; className: string | undefined }) {
  return (
    <span className={className}>
      <span className={styles.browseLabel}>{fact.label}</span>
      <span className={styles.browseValue} data-dim={fact.dim || undefined}>
        {fact.value}
      </span>
    </span>
  );
}

function Stat({ stat }: { stat: BrowseStat }) {
  const share = stat.max ? Math.min(100, Math.max(0, (stat.value / stat.max) * 100)) : null;
  return (
    <span
      className={`${styles.browseStat} @max-[561px]/browse:flex-[1_1_96px] @max-[561px]/browse:w-auto`}
    >
      <span className={styles.browseStatHead}>
        <span className={styles.browseLabel}>{stat.label}</span>
        <span className={styles.browseValue}>
          {stat.max === null ? stat.value : `${stat.value}/${stat.max}`}
        </span>
      </span>
      {share !== null && (
        <span className={styles.browseBar}>
          <span style={{ "--share": `${share}%` } as CSSProperties} />
        </span>
      )}
    </span>
  );
}

function ListBody({
  name,
  openLabel,
  facts,
  stats = [],
  note,
  badge,
  actions,
  description,
}: BrowseCardProps) {
  return (
    <span className={styles.browseBody}>
      <span
        className={`${styles.browseTop} @max-[561px]/browse:[&>:not([data-fixed])]:basis-full @max-[561px]/browse:[&>:not([data-fixed])]:justify-start @max-[561px]/browse:[&>:not([data-fixed])]:ml-0`}
      >
        <span className={styles.browseName} data-fixed="">
          {name}
        </span>
        {badge && (
          <span className={styles.browseTag} data-fixed="">
            {badge}
          </span>
        )}
        {actions ? (
          <span className="contents @max-[561px]/browse:hidden" data-fixed="">
            {actions}
          </span>
        ) : (
          openLabel && (
            <span
              className={`${styles.browseOpen} @max-[561px]/browse:hidden`}
              data-fixed=""
              aria-hidden="true"
            >
              {openLabel}
            </span>
          )
        )}
      </span>
      {description && <span className={styles.browseDescription}>{description}</span>}
      <span
        className={`${styles.browseFacts} @max-[561px]/browse:gap-x-[18px] @max-[561px]/browse:gap-y-2.5`}
      >
        {facts.map((fact) => (
          <Fact key={fact.label} fact={fact} className={styles.browseFact} />
        ))}
      </span>
      {(stats.length > 0 || note) && (
        <span className={styles.browseFoot}>
          <span className={styles.browseStats}>
            {stats.map((stat) => (
              <Stat key={stat.label} stat={stat} />
            ))}
          </span>
          {note && <span className={styles.browseNote}>{note}</span>}
        </span>
      )}
      {actions && <span className="hidden @max-[561px]/browse:block">{actions}</span>}
    </span>
  );
}

function GridBody({ name, gridFacts, seal, badge }: BrowseCardProps) {
  return (
    <>
      {seal && (
        <span className={styles.browseSeal} data-numeric={/\d/.test(seal) || undefined}>
          {seal}
        </span>
      )}
      {badge && <span className={styles.browseBadge}>{badge}</span>}
      <span className={styles.browseCaption}>
        <span className={styles.browseName}>{name}</span>
        {gridFacts.map((fact) => (
          <Fact key={fact.label} fact={fact} className={styles.browseRow} />
        ))}
      </span>
    </>
  );
}

export function BrowseCard(props: BrowseCardProps) {
  const { to, view, name, imageUrl, tint, current, wide } = props;
  const narrow = cardClasses(view, wide);
  const shared = {
    className: `${styles.browseCard} ${narrow.card}`,
    "data-view": view,
    "data-wide": wide ? "" : undefined,
    "data-tinted": tint ? "" : undefined,
    style: tint ? ({ "--tint": tint } as CSSProperties) : undefined,
  };
  const body = (
    <>
      <Photo name={name} imageUrl={imageUrl} className={narrow.photo} />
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
    <ul
      className={`${styles.browseCards} ${view === "grid" && !wide ? NARROW_GRID : ""}`}
      data-view={view}
      data-wide={wide || undefined}
    >
      {children}
    </ul>
  );
}

export function BrowseDot({ color }: { color: string }) {
  return <span className={styles.browseDot} style={{ background: color }} aria-hidden="true" />;
}
