import { parseRitualVersion } from "@/utils/catalog/details";
import {
  richBlocks,
  type Inline,
  type ListItem,
  type RichBlock,
} from "@/utils/characters/richText";
import { RICH_LIST, ENTRIES } from "@/components/sheetClasses";

const RICH_DICE = [
  "py-0 px-[5px] whitespace-nowrap [font:400_var(--text-md)/1.45_var(--font-stencil)] bg-surface border",
  "border-line-strong rounded-sm",
].join(" ");

const RICH_COST = [
  "py-0 px-1.5 whitespace-nowrap [font:700_var(--text-sm)/1.5_var(--font-sans)] text-text bg-raised",
  "border border-line-strong",
].join(" ");

const RICH_DT = [
  "py-0 px-[5px] whitespace-nowrap [font:700_var(--text-sm)/1.5_var(--font-sans)] border",
  "border-line-strong rounded-sm",
].join(" ");

const VERSION = [
  "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-y-1 gap-x-2.5 py-2 px-2.5 text-text bg-bg border",
  "border-line rounded-md max-sm:grid-cols-1 data-[version=verdadeiro]:border-line-strong [&_p]:m-0",
  "[&_p]:[font:400_var(--text-version)/1.5_var(--font-sans)]",
].join(" ");

const VERSION_TAG = [
  "grid gap-0.5 min-w-[82px] pt-1 px-1.5 pb-[3px] [font:600_var(--text-xs)/1.2_var(--font-sans)]",
  "text-text bg-raised border border-line-strong in-data-[version=verdadeiro]:border-muted",
  "max-sm:justify-self-start [&_b]:[font:400_var(--text-sm)/1_var(--font-stencil)]",
  "[&_b]:tracking-[0.02em] [&_b]:normal-case",
].join(" ");

const VERSIONS = `${ENTRIES} whitespace-normal`;

const RICH_HEADING =
  "pb-1 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted border-b border-line";

const RICH_EFFECT = "grid gap-1 py-2.5 px-3 bg-raised border border-line rounded-sm";

const RICH_EFFECT_HEAD = [
  "flex flex-wrap items-center gap-y-1 gap-x-2 text-muted",
  "[&_b]:[font:800_var(--text-lg)/1.3_var(--font-sans)] [&_b]:text-text",
].join(" ");

const INLINE_CLASS: Record<Inline["kind"], string | undefined> = {
  text: undefined,
  dice: RICH_DICE,
  cost: RICH_COST,
  dt: RICH_DT,
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const capitalized = (inlines: Inline[]): Inline[] => {
  const [first, ...rest] = inlines;
  return first?.kind === "text" ? [{ ...first, text: capitalize(first.text) }, ...rest] : inlines;
};

export function Inlines({ inlines }: { inlines: Inline[] }) {
  return inlines.map((inline, index) =>
    inline.kind === "text" ? (
      inline.text
    ) : (
      <span key={index} className={INLINE_CLASS[inline.kind]}>
        {inline.text}
      </span>
    ),
  );
}

function Items({ items }: { items: ListItem[] }) {
  return (
    <ul className={RICH_LIST}>
      {items.map((item, index) => (
        <li key={index}>
          {item.label && <b>{item.label}:</b>} <Inlines inlines={item.inlines} />
        </li>
      ))}
    </ul>
  );
}

export function RitualVersion({ text }: { text: string }) {
  const version = parseRitualVersion(text);
  if (!version) {
    return (
      <li className={VERSION}>
        <p>{text}</p>
      </li>
    );
  }
  const { name, cost, effect, requirement } = version;
  return (
    <li className={VERSION} data-version={name.toLowerCase()}>
      <span className={VERSION_TAG}>
        {name}
        <b>{cost}</b>
      </span>
      <p>
        {capitalize(effect)}
        {requirement && ` ${requirement}.`}
      </p>
    </li>
  );
}

export function RitualVersions({ lines }: { lines: readonly string[] }) {
  return (
    <ul className={VERSIONS} aria-label="Versões do ritual">
      {lines.map((line) => (
        <RitualVersion key={line} text={line} />
      ))}
    </ul>
  );
}

function Block({ block }: { block: RichBlock }) {
  switch (block.kind) {
    case "paragraph":
      return (
        <p>
          <Inlines inlines={block.inlines} />
        </p>
      );
    case "heading":
      return <p className={RICH_HEADING}>{block.text}</p>;
    case "list":
      return <Items items={block.items} />;
    case "versions":
      return <RitualVersions lines={block.lines} />;
    case "effect":
      return (
        <div className={RICH_EFFECT}>
          <span className={RICH_EFFECT_HEAD}>
            <b>{block.name}</b>
            {block.extra && (
              <span className={block.extraIsCost ? RICH_COST : undefined}>{block.extra}</span>
            )}
          </span>
          <span>
            <Inlines inlines={capitalized(block.inlines)} />
          </span>
          {block.items.length > 0 && <Items items={block.items} />}
        </div>
      );
  }
}

export function RichText({ text }: { text: string }) {
  return richBlocks(text).map((block, index) => <Block key={index} block={block} />);
}
