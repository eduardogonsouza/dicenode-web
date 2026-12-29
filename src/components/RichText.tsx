import { parseRitualVersion } from "@/utils/catalog/details";
import {
  richBlocks,
  type Inline,
  type ListItem,
  type RichBlock,
} from "@/utils/characters/richText";
import type { ComponentProps } from "react";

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
      <span
        key={index}
        className={[
          inline.kind === "dice" &&
            "py-0 px-[5px] whitespace-nowrap [font:400_var(--text-md)/1.45_var(--font-stencil)] bg-surface border border-line-strong rounded-sm",
          inline.kind === "cost" &&
            "py-0 px-1.5 whitespace-nowrap [font:700_var(--text-sm)/1.5_var(--font-sans)] text-text bg-raised border border-line-strong",
          inline.kind === "dt" &&
            "py-0 px-[5px] whitespace-nowrap [font:700_var(--text-sm)/1.5_var(--font-sans)] border border-line-strong rounded-sm",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {inline.text}
      </span>
    ),
  );
}

function Items({ items }: { items: ListItem[] }) {
  return (
    <ul className="grid gap-1 mt-0.5 mx-0 mb-0 pl-[18px] [&_b]:font-bold">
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
      <VersionRow>
        <p>{text}</p>
      </VersionRow>
    );
  }
  const { name, cost, effect, requirement } = version;
  return (
    <VersionRow data-version={name.toLowerCase()}>
      <span className="grid gap-0.5 min-w-[82px] pt-1 px-1.5 pb-[3px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-raised border border-line-strong in-data-[version=verdadeiro]:border-muted max-sm:justify-self-start [&_b]:[font:400_var(--text-sm)/1_var(--font-stencil)] [&_b]:tracking-[0.02em] [&_b]:normal-case">
        {name}
        <b>{cost}</b>
      </span>
      <p>
        {capitalize(effect)}
        {requirement && ` ${requirement}.`}
      </p>
    </VersionRow>
  );
}

export function RitualVersions({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="m-0 p-0 list-none grid gap-1.5 whitespace-normal" aria-label="Versões do ritual">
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
      return (
        <p className="pb-1 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted border-b border-line">
          {block.text}
        </p>
      );
    case "list":
      return <Items items={block.items} />;
    case "versions":
      return <RitualVersions lines={block.lines} />;
    case "effect":
      return (
        <div className="grid gap-1 py-2.5 px-3 bg-raised border border-line rounded-sm">
          <span className="flex flex-wrap items-center gap-y-1 gap-x-2 text-muted [&_b]:[font:800_var(--text-lg)/1.3_var(--font-sans)] [&_b]:text-text">
            <b>{block.name}</b>
            {block.extra && (
              <span
                className={
                  block.extraIsCost
                    ? "py-0 px-1.5 whitespace-nowrap [font:700_var(--text-sm)/1.5_var(--font-sans)] text-text bg-raised border border-line-strong"
                    : undefined
                }
              >
                {block.extra}
              </span>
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

function VersionRow({ children, ...props }: ComponentProps<"li">) {
  return (
    <li
      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-y-1 gap-x-2.5 py-2 px-2.5 text-text bg-bg border border-line rounded-md max-sm:grid-cols-1 data-[version=verdadeiro]:border-line-strong [&_p]:m-0 [&_p]:[font:400_var(--text-version)/1.5_var(--font-sans)]"
      {...props}
    >
      {children}
    </li>
  );
}
