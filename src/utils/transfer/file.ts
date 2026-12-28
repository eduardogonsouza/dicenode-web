import { z } from "zod";
import { asObject } from "@/utils/schema";
import type { RawItem, TransferFile, TransferKind } from "@/types/transfer";

export const MAX_TRANSFER_BYTES = 200 * 1024 * 1024;

const VERSION = 1;
const FORBIDDEN_KEYS = ["__proto__", "prototype", "constructor"];
const JSON_START = /[{[]\s*[{"]/;
const RASTER = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

const KIND_OF: Record<string, TransferKind> = {
  agente: "agentes",
  agentes: "agentes",
  criatura: "criaturas",
  criaturas: "criaturas",
  objeto: "objetos",
  objetos: "objetos",
  homebrew: "homebrew",
};

const SCREEN_OF: Record<TransferKind, string> = {
  agentes: "Abra Agentes",
  criaturas: "Abra o Bestiário",
  objetos: "Abra o Bestiário, em Objetos,",
  homebrew: "Abra o Homebrew da campanha",
};

const envelope = z.object({
  dicenode: z.string().catch(""),
  versao: z.coerce.number().catch(VERSION),
  itens: z.array(z.unknown()).optional().catch(undefined),
  imagens: z.record(z.string(), z.unknown()).catch({}),
});

export class TransferFileError extends Error {}

function refuseForbidden(key: string, value: unknown) {
  if (FORBIDDEN_KEYS.includes(key)) {
    throw new TransferFileError("O arquivo tem um campo que não é permitido.");
  }
  return value;
}

const parseSafely = (text: string): unknown => JSON.parse(text, refuseForbidden);

function closingIndex(text: string, start: number): number {
  let depth = 0;
  let quoted = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (quoted && char === "\\") index += 1;
    else if (char === '"') quoted = !quoted;
    else if (!quoted && "{[".includes(char)) depth += 1;
    else if (!quoted && "}]".includes(char)) {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return text.length;
}

function parseEmbedded(text: string): unknown {
  const start = Math.max(text.search(JSON_START), 0);
  const end = closingIndex(text, start);
  const linesBefore = text.slice(0, start).replace(/[^\n]/g, "");
  const parsed = parseSafely(linesBefore + text.slice(start, end));
  if (JSON_START.test(text.slice(end))) {
    throw new TransferFileError("O texto tem mais de um JSON. Importe um de cada vez.");
  }
  return parsed;
}

function parseAnswer(text: string): unknown {
  try {
    return parseSafely(text);
  } catch (error) {
    if (error instanceof TransferFileError) throw error;
    return parseEmbedded(text);
  }
}

function readJson(text: string): object {
  try {
    return asObject(parseAnswer(text));
  } catch (error) {
    if (error instanceof TransferFileError) {
      throw error;
    }
    const line = /line (\d+)/.exec(String(error))?.[1];
    throw new TransferFileError(
      `${line ? `Erro na linha ${line}. ` : ""}O texto não é um JSON completo. Confira se a resposta veio inteira.`,
    );
  }
}

function looseItem(source: object): RawItem[] {
  const item = Object.fromEntries(
    Object.entries(source).filter(([key]) => !["dicenode", "versao", "imagens"].includes(key)),
  );
  return Object.keys(item).length > 0 ? [item] : [];
}

export function parseTransfer(text: string, expected: TransferKind): TransferFile {
  const source = readJson(text);
  const { dicenode, versao, itens, imagens } = envelope.parse(source);
  const kind = KIND_OF[dicenode.trim().toLowerCase()];
  if (!kind) {
    throw new TransferFileError(`Falta dizer o que é: use "dicenode": "${expected}".`);
  }
  if (kind !== expected) {
    throw new TransferFileError(`Este arquivo é de ${kind}. ${SCREEN_OF[kind]} para importar.`);
  }
  if (versao > VERSION) {
    throw new TransferFileError("Este arquivo é de uma versão mais nova do DiceNode.");
  }
  const items = itens?.map((item) => asObject(item) as RawItem) ?? looseItem(source);
  if (items.length === 0) {
    throw new TransferFileError("O arquivo não tem nenhum item.");
  }
  const images = Object.entries(imagens).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && RASTER.test(entry[1]),
  );
  return { kind, items, images: new Map(images) };
}

export function transferText(
  kind: TransferKind,
  items: readonly RawItem[],
  images: ReadonlyMap<string, string>,
): string {
  return JSON.stringify(
    {
      dicenode: kind,
      versao: VERSION,
      itens: items,
      ...(images.size > 0 ? { imagens: Object.fromEntries(images) } : {}),
    },
    null,
    2,
  );
}
