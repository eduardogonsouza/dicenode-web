import type { ReactNode } from "react";
import { Link } from "react-router";
import { Inlines, RichText } from "@/components/characters/RichText";
import { useAssetUrl } from "@/components/characters/ImageField";
import { inlinesOf } from "@/utils/characters/richText";
import {
  ASSET_PREFIX,
  blockInlines,
  readDoc,
  type DocBlock,
  type DocInline,
} from "@/utils/richDoc";
import styles from "@/styles/characters.module.scss";

const LIST_TAG = { bulletListItem: "ul", checkListItem: "ul", numberedListItem: "ol" } as const;
const HEADING_TAG = { 1: "h3", 2: "h4", 3: "h5" } as const;
const SAFE_LINK = /^(https?:|mailto:|\/)/;

type ListType = keyof typeof LIST_TAG;

const isListItem = (block: DocBlock): block is DocBlock & { type: ListType } =>
  block.type in LIST_TAG;

function styled(node: ReactNode, marks: Record<string, unknown> = {}) {
  let result = node;
  if (marks.bold) result = <b>{result}</b>;
  if (marks.italic) result = <i>{result}</i>;
  if (marks.underline) result = <u>{result}</u>;
  if (marks.strike) result = <s>{result}</s>;
  return result;
}

function Inline({ inline }: { inline: DocInline }) {
  if (inline.type === "mention") {
    const name = `@${String(inline.props?.name ?? "")}`;
    const to = String(inline.props?.to ?? "");
    return to ? (
      <Link className={styles.richMention} to={to}>
        {name}
      </Link>
    ) : (
      <span className={styles.richMention}>{name}</span>
    );
  }
  if (inline.type === "link") {
    const content = <InlineRun inlines={inline.content ?? []} />;
    return inline.href && SAFE_LINK.test(inline.href) ? (
      <a href={inline.href} target="_blank" rel="noreferrer">
        {content}
      </a>
    ) : (
      content
    );
  }
  return styled(<Inlines inlines={inlinesOf(inline.text ?? "")} />, inline.styles);
}

function InlineRun({ inlines }: { inlines: DocInline[] }) {
  return inlines.map((inline, index) => <Inline key={index} inline={inline} />);
}

function DocImage({ block }: { block: DocBlock }) {
  const url = String(block.props?.url ?? "");
  const assetUrl = useAssetUrl(
    url.startsWith(ASSET_PREFIX) ? url.slice(ASSET_PREFIX.length) : null,
  );
  const src = url.startsWith(ASSET_PREFIX) ? assetUrl : SAFE_LINK.test(url) ? url : undefined;
  const caption = String(block.props?.caption ?? "");
  return src ? <img className={styles.richImage} src={src} alt={caption} /> : null;
}

function Children({ block }: { block: DocBlock }) {
  return block.children?.length ? <Blocks blocks={block.children} /> : null;
}

function Block({ block }: { block: DocBlock }) {
  const content = <InlineRun inlines={blockInlines(block)} />;
  const toggles = block.type === "toggleListItem" || block.props?.isToggleable === true;
  if (toggles) {
    return (
      <details className={styles.richToggle}>
        <summary>{content}</summary>
        <Children block={block} />
      </details>
    );
  }
  switch (block.type) {
    case "heading": {
      const Tag = HEADING_TAG[block.props?.level as 1 | 2 | 3] ?? "h5";
      return <Tag>{content}</Tag>;
    }
    case "quote":
      return <blockquote className={styles.richQuote}>{content}</blockquote>;
    case "codeBlock":
      return <pre>{content}</pre>;
    case "image":
      return <DocImage block={block} />;
    default:
      return (
        <>
          <p>{content}</p>
          <Children block={block} />
        </>
      );
  }
}

function List({ items }: { items: DocBlock[] }) {
  const Tag = LIST_TAG[items[0]?.type as ListType];
  return (
    <Tag className={styles.richList}>
      {items.map((item, index) => (
        <li key={index}>
          {item.type === "checkListItem" && (item.props?.checked ? "☑ " : "☐ ")}
          <InlineRun inlines={blockInlines(item)} />
          <Children block={item} />
        </li>
      ))}
    </Tag>
  );
}

function grouped(blocks: DocBlock[]): DocBlock[][] {
  return blocks.reduce<DocBlock[][]>((groups, block) => {
    const last = groups.at(-1);
    if (last && isListItem(block) && last[0]?.type === block.type) {
      last.push(block);
    } else {
      groups.push([block]);
    }
    return groups;
  }, []);
}

function Blocks({ blocks }: { blocks: DocBlock[] }) {
  return grouped(blocks).map((group, index) =>
    group[0] && isListItem(group[0]) ? (
      <List key={index} items={group} />
    ) : (
      <Block key={index} block={group[0] as DocBlock} />
    ),
  );
}

export function RichValue({ value }: { value: string }) {
  const doc = readDoc(value);
  return doc ? <Blocks blocks={doc} /> : <RichText text={value} />;
}
