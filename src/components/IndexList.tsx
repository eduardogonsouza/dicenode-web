import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useSheetScale } from "@/utils/characters/sheetScale";
import { nextListIndex } from "@/utils/keys";

const INDEX_LIST_ENTRY_ICON = [
  "grid row-span-3 place-items-center self-start size-[34px] text-brand-ink bg-brand-soft rounded-sm [&_svg]:size-[18px]",
  "[[aria-current=page]>&]:[background:var(--active-icon,#b026ff40)]",
  "@max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--active-icon:var(--brand-soft)]",
].join(" ");

const INDEX_LIST_ENTRY_NAME = "min-w-0 [font:600_var(--text-lg)/1.3_var(--font-sans)] text-text";

const INDEX_LIST_INDEX = [
  "flex flex-col h-full min-h-0 text-text data-paper:bg-surface data-paper:border data-paper:border-solid data-paper:border-line",
  "data-paper:rounded-lg [&[data-icons]_[data-index-item]>:not([data-index-list-entry-icon])]:[grid-column:2]",
].join(" ");

const INDEX_LIST_LIST = [
  "flex flex-1 flex-col gap-0.5 min-h-0 m-0 p-[var(--space-1)] overflow-y-auto [scrollbar-gutter:stable] overscroll-contain",
  "list-none [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent] in-data-cards:gap-[var(--space-2)]",
  "in-data-cards:p-0",
].join(" ");

const ENTRY_BASE = [
  "grid gap-[3px] w-full py-2.5 px-3 [font:500_var(--text-md)/1.4_var(--font-sans)] text-left no-underline text-muted",
  "bg-transparent border-0 rounded-sm cursor-pointer",
  "[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:-2px]",
  "in-data-icons:grid-cols-[34px_minmax(0,1fr)] in-data-icons:gap-x-3",
].join(" ");
const ENTRY_CARD = [
  "in-data-cards:py-3 in-data-cards:px-3.5 in-data-cards:border in-data-cards:border-solid in-data-cards:rounded-md",
  "in-data-cards:[--rest-bg:var(--surface)] in-data-cards:not-data-selected:not-hover:border-line",
  "in-data-cards:not-data-selected:hover:border-muted",
  "in-data-cards:data-selected:border-[color:var(--active-border,transparent)]",
].join(" ");
const ENTRY_STATE = [
  "not-data-selected:not-hover:bg-[var(--rest-bg,transparent)] not-data-selected:hover:bg-hover",
  "data-selected:text-[color:var(--active-text,var(--text))]",
  "data-selected:shadow-[var(--active-shadow,inset_0_0_0_1px_var(--brand))]",
  "data-selected:not-hover:bg-[var(--active-bg,var(--brand-soft))] data-selected:hover:bg-[var(--active-bg,#b026ff40)]",
].join(" ");
const ENTRY_COLLAPSED = [
  "@max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--active-text:var(--muted)]",
  "@max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--active-bg:var(--rest-bg,transparent)]",
  "@max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--active-shadow:none]",
  "@max-[862px]/split:in-[[data-swaps]:not([data-open])]:[--active-border:var(--line)]",
].join(" ");
const INDEX_LIST_ENTRY = `${ENTRY_BASE} ${ENTRY_CARD} ${ENTRY_STATE} ${ENTRY_COLLAPSED}`;

interface IndexListBase<T> {
  label: string;
  items: readonly T[];
  getKey: (item: T) => string;
  getName: (item: T) => string;
  getDetail?: (item: T) => ReactNode;
  getIcon?: (item: T) => ReactNode;
  selectedKey: string | null;
  paper?: boolean;
  cards?: boolean;
}

interface LinkMode<T> extends IndexListBase<T> {
  getHref: (item: T) => string;
  onSelect?: never;
}

interface ChoiceMode<T> extends IndexListBase<T> {
  onSelect: (item: T) => void;
  getHref?: never;
}

type IndexListProps<T> = LinkMode<T> | ChoiceMode<T>;

const SELECTED = '[aria-current="page"], [aria-checked="true"]';

export function IndexList<T>(props: IndexListProps<T>) {
  const { label, items, getKey, getName, getDetail, getIcon, selectedKey, paper, cards } = props;
  const scale = useSheetScale();
  const listRef = useRef<HTMLElement>(null);
  const checkedIndex = items.findIndex((item) => getKey(item) === selectedKey);

  useEffect(() => {
    listRef.current?.querySelector(SELECTED)?.scrollIntoView({ block: "nearest" });
  }, [selectedKey]);

  const entryContent = (item: T) => (
    <>
      {getIcon && (
        <span data-index-list-entry-icon="" className={INDEX_LIST_ENTRY_ICON}>
          {getIcon(item)}
        </span>
      )}
      <span className={INDEX_LIST_ENTRY_NAME}>{getName(item)}</span>
      {getDetail?.(item)}
    </>
  );

  const moveFocus = (event: KeyboardEvent<HTMLElement>) => {
    const entries = [
      ...(listRef.current?.querySelectorAll<HTMLElement>("[data-index-item]") ?? []),
    ];
    const focused = entries.indexOf(event.currentTarget);
    const next = nextListIndex(event.key, focused, entries.length);
    const target = next === null ? undefined : entries[next];
    const item = next === null ? undefined : items[next];
    if (!target || item === undefined) {
      return;
    }
    event.preventDefault();
    target.focus();
    props.onSelect?.(item);
  };

  return (
    <div
      className={INDEX_LIST_INDEX}
      data-paper={paper || undefined}
      data-cards={cards || undefined}
      data-icons={getIcon ? true : undefined}
    >
      {props.getHref ? (
        <ul
          ref={(node) => {
            listRef.current = node;
          }}
          className={INDEX_LIST_LIST}
          style={{ zoom: scale }}
          aria-label={label}
        >
          <AnimatePresence initial={false}>
            {items.map((item, index) => (
              <motion.li
                key={getKey(item)}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, delay: Math.min(index, 12) * 0.018 }}
              >
                <Link
                  to={props.getHref(item)}
                  className={INDEX_LIST_ENTRY}
                  data-index-item
                  data-selected={getKey(item) === selectedKey || undefined}
                  onKeyDown={moveFocus}
                  aria-current={getKey(item) === selectedKey ? "page" : undefined}
                >
                  {entryContent(item)}
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div
          ref={(node) => {
            listRef.current = node;
          }}
          role="radiogroup"
          aria-label={label}
          className={INDEX_LIST_LIST}
        >
          {items.map((item, index) => (
            <button
              key={getKey(item)}
              type="button"
              role="radio"
              className={INDEX_LIST_ENTRY}
              data-index-item
              data-selected={getKey(item) === selectedKey || undefined}
              onKeyDown={moveFocus}
              aria-checked={index === checkedIndex}
              tabIndex={index === Math.max(checkedIndex, 0) ? 0 : -1}
              onClick={() => props.onSelect(item)}
            >
              {entryContent(item)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
