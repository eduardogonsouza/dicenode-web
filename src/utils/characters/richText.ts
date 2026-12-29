import { readDoc } from "@/utils/richDoc";
import { costLabel, powerCost } from "@/utils/catalog/powerCost";

export interface Inline {
  kind: "text" | "dice" | "cost" | "dt";
  text: string;
}

export interface ListItem {
  label: string | null;
  inlines: Inline[];
}

export type RichBlock =
  | { kind: "paragraph"; inlines: Inline[] }
  | { kind: "heading"; text: string }
  | { kind: "list"; items: ListItem[] }
  | {
      kind: "effect";
      name: string;
      extra: string | null;
      extraIsCost: boolean;
      inlines: Inline[];
      items: ListItem[];
    }
  | { kind: "versions"; lines: string[] };

type LineKind =
  | { kind: "version"; line: string }
  | { kind: "bullet"; item: ListItem }
  | { kind: "block"; block: RichBlock }
  | { kind: "plain"; line: string };

const PARAGRAPHS = /\r?\n\s*\r?\n/;
const LINES = /\r?\n/;
const VERSION = /^(Discente|Verdadeiro)\s*\(/;
const BULLET = /^[-•*]\s+/;
const ITEM_LABEL = /^([^:]{1,40}):\s+(\S[\s\S]*)$/;
const HEADING = /^[^:]{1,59}:$/;
const COLON_EFFECT = /^([A-ZÀ-Ý][^:().\n]{0,40}?)\s*(?:\(([^()\n]{1,40})\))?:\s+(\S.*)$/;
const PERIOD_EFFECT = /^([A-ZÀ-Ý][\wÀ-ÿ-]*(?:\s[\wÀ-ÿ-]+)?)\.\s+(\S.*)$/;
const COST = /^\+?\d+\s?(?:PE|PD|PV|SAN)$/;
const HIGHLIGHT =
  /(\b\d*[dD]\d+(?:\s?[+-]\s?\d+)?\b)|(\+?\b\d+\s?(?:PE|PD|PV|SAN)\b)|(\bDT\s?\d+\b)/g;
const PREREQUISITE = /\s*Pr[ée]-?requisitos?:\s*([^.\n]+)\.?/;
const MAX_EFFECT_WORDS = 5;

export function inlinesOf(text: string): Inline[] {
  const inlines: Inline[] = [];
  let start = 0;
  for (const match of text.matchAll(HIGHLIGHT)) {
    if (match.index > start) {
      inlines.push({ kind: "text", text: text.slice(start, match.index) });
    }
    inlines.push({ kind: match[1] ? "dice" : match[2] ? "cost" : "dt", text: match[0] });
    start = match.index + match[0].length;
  }
  if (start < text.length) {
    inlines.push({ kind: "text", text: text.slice(start) });
  }
  return inlines;
}

function liftPrerequisite(text: string) {
  const match = PREREQUISITE.exec(text);
  if (!match) {
    return { text, prerequisite: null };
  }
  const rest = text.slice(0, match.index) + text.slice(match.index + match[0].length);
  return { text: rest.trim(), prerequisite: (match[1] ?? "").trim() };
}

export function powerReading(description: string, prerequisites = "", written = "") {
  const lifted =
    prerequisites || readDoc(description)
      ? { text: description, prerequisite: prerequisites }
      : liftPrerequisite(description);
  const cost = powerCost([description], written);
  return {
    text: lifted.text,
    facts: [
      ["Pré-requisito", lifted.prerequisite ?? ""],
      ["Custo", cost ? costLabel(cost) : ""],
    ] as const,
  };
}

function itemOf(line: string): ListItem {
  const body = line.replace(BULLET, "");
  const labeled = ITEM_LABEL.exec(body);
  return labeled
    ? { label: labeled[1] ?? "", inlines: inlinesOf(labeled[2] ?? "") }
    : { label: null, inlines: inlinesOf(body) };
}

function effect(name: string, extra: string | null, body: string): RichBlock {
  return {
    kind: "effect",
    name: name.trim(),
    extra,
    extraIsCost: extra !== null && COST.test(extra),
    inlines: inlinesOf(body),
    items: [],
  };
}

const wordCount = (text: string) => text.trim().split(/\s+/).length;

function effectOf(line: string, first: boolean): RichBlock | null {
  const colon = COLON_EFFECT.exec(line);
  if (colon && wordCount(colon[1] ?? "") <= MAX_EFFECT_WORDS) {
    return effect(colon[1] ?? "", colon[2]?.trim() ?? null, colon[3] ?? "");
  }
  const period = first ? null : PERIOD_EFFECT.exec(line);
  return period ? effect(period[1] ?? "", null, period[2] ?? "") : null;
}

function classify(line: string, first: boolean): LineKind {
  if (VERSION.test(line)) {
    return { kind: "version", line };
  }
  if (BULLET.test(line)) {
    return { kind: "bullet", item: itemOf(line) };
  }
  if (HEADING.test(line)) {
    return { kind: "block", block: { kind: "heading", text: line.slice(0, -1).trim() } };
  }
  const block = effectOf(line, first);
  return block ? { kind: "block", block } : { kind: "plain", line };
}

function place(blocks: RichBlock[], entry: Exclude<LineKind, { kind: "plain" }>) {
  const last = blocks.at(-1);
  if (entry.kind === "version") {
    if (last?.kind === "versions") {
      last.lines.push(entry.line);
    } else {
      blocks.push({ kind: "versions", lines: [entry.line] });
    }
  } else if (entry.kind === "bullet") {
    if (last?.kind === "effect" || last?.kind === "list") {
      last.items.push(entry.item);
    } else {
      blocks.push({ kind: "list", items: [entry.item] });
    }
  } else {
    blocks.push(entry.block);
  }
}

function paragraphBlocks(lines: string[], startsText: boolean): RichBlock[] {
  const blocks: RichBlock[] = [];
  let plain: string[] = [];
  const flush = () => {
    if (plain.length > 0) {
      blocks.push({ kind: "paragraph", inlines: inlinesOf(plain.join("\n")) });
      plain = [];
    }
  };
  lines.forEach((line, index) => {
    const entry = classify(line, startsText && index === 0);
    if (entry.kind === "plain") {
      plain.push(line);
      return;
    }
    flush();
    place(blocks, entry);
  });
  flush();
  return blocks;
}

export function richBlocks(text: string): RichBlock[] {
  return text
    .split(PARAGRAPHS)
    .map((paragraph) =>
      paragraph
        .split(LINES)
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((lines) => lines.length > 0)
    .flatMap((lines, index) => paragraphBlocks(lines, index === 0));
}
