import { parseRitualVersion } from "@/utils/catalog/details";
import {
  richBlocks,
  type Inline,
  type ListItem,
  type RichBlock,
} from "@/utils/characters/richText";
import styles from "@/styles/characters.module.scss";

const INLINE_CLASS: Record<Inline["kind"], string | undefined> = {
  text: undefined,
  dice: styles.richDice,
  cost: styles.richCost,
  dt: styles.richDt,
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
    <ul className={styles.richList}>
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
      <li className={`${styles.traitsVersion} max-sm:grid-cols-1`}>
        <p>{text}</p>
      </li>
    );
  }
  const { name, cost, effect, requirement } = version;
  return (
    <li className={`${styles.traitsVersion} max-sm:grid-cols-1`} data-version={name.toLowerCase()}>
      <span className={`${styles.traitsVersionTag} max-sm:justify-self-start`}>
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
    <ul className={styles.traitsVersions} aria-label="Versões do ritual">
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
      return <p className={styles.richHeading}>{block.text}</p>;
    case "list":
      return <Items items={block.items} />;
    case "versions":
      return <RitualVersions lines={block.lines} />;
    case "effect":
      return (
        <div className={styles.richEffect}>
          <span className={styles.richEffectHead}>
            <b>{block.name}</b>
            {block.extra && (
              <span className={block.extraIsCost ? styles.richCost : undefined}>{block.extra}</span>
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
