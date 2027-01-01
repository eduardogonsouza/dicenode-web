export type DocInline = {
  type: string;
  text?: string;
  href?: string;
  styles?: Record<string, unknown>;
  props?: Record<string, unknown>;
  content?: DocInline[];
};

export type DocBlock = {
  type: string;
  props?: Record<string, unknown>;
  content?: unknown;
  children?: DocBlock[];
};

export const ASSET_PREFIX = "asset:";

const isBlock = (value: unknown): value is DocBlock =>
  typeof value === "object" && value !== null && typeof (value as DocBlock).type === "string";

export function readDoc(value: string): DocBlock[] | null {
  if (!value.startsWith("[")) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.length > 0 && parsed.every(isBlock) ? parsed : null;
  } catch {
    return null;
  }
}

export const blockInlines = (block: DocBlock): DocInline[] =>
  Array.isArray(block.content) ? (block.content as DocInline[]) : [];

const inlineText = (inline: DocInline): string => {
  if (inline.type === "mention") {
    return String(inline.props?.name ?? "");
  }
  return inline.text ?? (inline.content ?? []).map(inlineText).join("");
};

const blockLines = (block: DocBlock): string[] => [
  blockInlines(block).map(inlineText).join(""),
  ...(block.children ?? []).flatMap(blockLines),
];

const docText = (blocks: DocBlock[]) => blocks.flatMap(blockLines).filter(Boolean).join("\n");

export function plainText(value: string): string {
  const doc = readDoc(value);
  return doc ? docText(doc) : value;
}

const CUT_DOC = /^\[\{"(?:id|type)":"/;
const CUT_PIECE = /"children":\[|"text":"((?:[^"\\\p{Cc}]|\\["\\/bfnrt]|\\u[\da-f]{4})*)/giu;

const cutDocText = (value: string) =>
  [...value.matchAll(CUT_PIECE)]
    .map(([, text]) => (text === undefined ? "\n" : (JSON.parse(`"${text}"`) as string)))
    .join("")
    .replace(/\n+/g, "\n")
    .trim();

export function savedPlainText(value: string): string {
  return CUT_DOC.test(value) && !readDoc(value) ? cutDocText(value) : plainText(value);
}

const isBlank = (blocks: DocBlock[]) =>
  blocks.every(
    (block) => block.type === "paragraph" && !docText([block]).trim() && !block.children?.length,
  );

export const serializeDoc = (blocks: DocBlock[]): string =>
  isBlank(blocks) ? "" : JSON.stringify(blocks);

export function uniqueTitles(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const count = (seen.get(name) ?? 0) + 1;
    seen.set(name, count);
    return count === 1 ? name : `${name} (${count})`;
  });
}
