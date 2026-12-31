import type {
  ArchiveEntry,
  ObjectItem,
  ObjectItemDraft,
  TokenItem,
  TokenItemDraft,
} from "@/types/archive";
import type { RawItem, Reading } from "@/types/transfer";
import { MAX_ATTACKS, RESOURCE_MODE_KEY, writeAttacks } from "@/utils/archive/creatureData";
import { LIBRARY_LINK_KEY, readNumber, readText, TAGS_KEY } from "@/utils/archive/entries";
import { readCritical } from "@/utils/characters/sheet";
import { createId } from "@/utils/id";
import { skillOf } from "@/utils/ordem/lookup";
import { ATTRIBUTE_KEYS, elements } from "@/utils/ordem/skills";
import { DEFAULT_SYSTEM, isOrdem, systemOf } from "@/utils/systems/systems";
import { clamp } from "@/utils/schema";
import { MAX_TOKEN_VARIANTS } from "@/utils/tabletop/model/limits";
import {
  imageIdOf,
  isComplete,
  listOf,
  numberOf,
  optionValue,
  reading,
  recordOf,
  textOf,
  warnUnread,
} from "./fields";
import { readBlocks, systemField, systemOfItem } from "./systems";

export interface CreatureTransfer {
  system?: string;
  name: string;
  data: Record<string, unknown>;
  notes: string | null;
  look: TokenItemDraft;
}

const CELL = 50;
const OBJECT_BASE = 100;
const MIN_SIZE = 12;
const MAX_TOKEN_SIZE = 600;
const MAX_OBJECT_SIZE = 1600;
const TURN = 360;
const DEFAULT_COLOR = "#e06a52";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const NUMBER_FIELDS = ["vd", "pv", "pe", "san", "pd", "defesa", "deslocamento"] as const;
const TEXT_FIELDS = ["acoes", "habilidades", "resistencias"] as const;

const FRAMES = [
  { value: "circle", label: "Círculo" },
  { value: "square", label: "Quadrado" },
  { value: "none", label: "Sem" },
] as const;

const LAYERS = [
  { value: "below-tokens", label: "Abaixo" },
  { value: "above-tokens", label: "Acima" },
] as const;

const given = (entries: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(entries).filter(([, value]) => value !== null && value !== undefined),
  );

const flagOf = (value: unknown) => (typeof value === "boolean" ? value : null);

const within = (value: unknown, min: number, max: number) => {
  const number = numberOf(value);
  return number === null ? null : clamp(number, min, max);
};

const oneOrMore = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value]);

function paragraph(value: unknown) {
  const [title, ...rest] = Object.values(recordOf(value)).map(textOf).filter(Boolean);
  return textOf(value) || [title, rest.join(" · ")].filter(Boolean).join(": ");
}

const paragraphs = (value: unknown) => oneOrMore(value).map(paragraph).filter(Boolean).join("\n");

function skillEntries(value: unknown): [string, unknown][] {
  if (!Array.isArray(value)) return Object.entries(recordOf(value));
  return value.map((skill) => {
    const { nome, bonus } = recordOf(skill);
    return [textOf(skill) || textOf(nome), bonus];
  });
}

function readSkills(value: unknown, warnings: string[]) {
  return Object.fromEntries(
    skillEntries(value).flatMap(([name, bonus]) => {
      const skill = skillOf(name);
      if (!skill) {
        warnings.push(`Perícia “${name}” não existe`);
        return [];
      }
      return [
        [`sk_${skill.key}`, true],
        [`sk_${skill.key}_outros`, numberOf(bonus) ?? 0],
      ];
    }),
  );
}

function readAttackList(value: unknown, warnings: string[]) {
  const attacks = oneOrMore(value)
    .map((attack) => (textOf(attack) ? { nome: attack } : recordOf(attack)))
    .filter((attack) => Object.keys(attack).length > 0)
    .map((attack: RawItem) => ({
      id: createId("atk"),
      name: textOf(attack.nome),
      bonus: numberOf(attack.bonus) ?? 0,
      damage: textOf(attack.dano),
      notes: textOf(attack.descricao),
      dice: numberOf(attack.dados) ?? 1,
      ...readCritical(textOf(attack.critico)),
      damageType: textOf(attack.tipo),
      range: textOf(attack.alcance),
      extraDamage: textOf(attack.extra),
    }));
  if (attacks.length > MAX_ATTACKS) warnings.push(`Só os ${MAX_ATTACKS} primeiros ataques entram`);
  return attacks;
}

function readSheet(item: RawItem, warnings: string[]): Record<string, unknown> {
  const element = textOf(item.elemento);
  const elemento = optionValue(elements, element);
  if (element && !elemento) warnings.push(`Elemento “${element}” não existe`);
  const attributes = recordOf(item.atributos);
  const tags = listOf(item.etiquetas).map(textOf).filter(Boolean);
  const attacks = readAttackList(item.ataques, warnings);
  const skills = readSkills(item.pericias, warnings);
  const fields: Record<string, unknown> = {
    ...Object.fromEntries(NUMBER_FIELDS.map((key) => [key, numberOf(item[key])])),
    ...Object.fromEntries(TEXT_FIELDS.map((key) => [key, paragraphs(item[key]) || null])),
    ...Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [key, numberOf(attributes[key])])),
  };
  for (const key of Object.keys(fields)) {
    warnUnread(warnings, key, item[key] ?? attributes[key], fields[key]);
  }
  warnUnread(warnings, "atributos", item.atributos, attributes);
  warnUnread(warnings, "pericias", item.pericias, skillEntries(item.pericias));
  warnUnread(warnings, "ataques", item.ataques, attacks);
  warnUnread(warnings, "etiquetas", item.etiquetas, tags);
  const data = {
    ...given({
      ...fields,
      elemento,
      [RESOURCE_MODE_KEY]: textOf(item.recurso).toLowerCase() === "pd" ? "pd" : null,
      [TAGS_KEY]: tags.length > 0 ? tags : null,
    }),
    ...skills,
  };
  return attacks.length > 0 ? writeAttacks(data, attacks) : data;
}

function savedSheet(value: unknown): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(recordOf(value)).filter(([key]) => key !== LIBRARY_LINK_KEY),
  );
}

function readLook(item: RawItem, warnings: string[]): TokenItemDraft {
  const token = recordOf(item.token);
  const color = textOf(token.cor ?? token.color);
  const frame = textOf(token.moldura ?? token.frame);
  const knownFrame = optionValue(FRAMES, frame);
  if (frame && !knownFrame) warnings.push(`Moldura “${frame}” não existe`);
  const knownColor = HEX_COLOR.test(color) ? color : null;
  const cells = numberOf(token.quadros);
  const rotation = numberOf(token.rotation);
  warnUnread(warnings, "cor", color, knownColor);
  warnUnread(warnings, "quadros", token.quadros, cells);
  return {
    color: knownColor ?? DEFAULT_COLOR,
    ...given({
      frame: knownFrame,
      opacity: within(token.opacity, 0.1, 1),
      defaultSize: within(
        cells === null ? token.defaultSize : cells * CELL,
        MIN_SIZE,
        MAX_TOKEN_SIZE,
      ),
      rotation: rotation === null ? null : ((rotation % TURN) + TURN) % TURN,
      mirrorX: flagOf(token.mirrorX),
      mirrorY: flagOf(token.mirrorY),
      showLabel: flagOf(token.showLabel),
    }),
    imageAssetId: imageIdOf(item),
    variantAssetIds: listOf(token.variantAssetIds)
      .map(textOf)
      .filter(Boolean)
      .slice(0, MAX_TOKEN_VARIANTS),
  };
}

function creatureDetail(data: Record<string, unknown>) {
  const vd = readNumber(data, "vd");
  const element = elements.find(({ value }) => value === readText(data, "elemento"));
  return [vd === null ? "" : `VD ${vd}`, element?.label].filter(Boolean).join(" · ");
}

export function readCreature(item: RawItem): Reading<CreatureTransfer> {
  const found = systemOfItem(item);
  if ("problem" in found) return reading(item, "", found);
  const { system } = found;
  const ordem = isOrdem(system);
  const warnings: string[] = [];
  const data = isComplete(item)
    ? savedSheet(item.dados)
    : ordem
      ? readSheet(item, warnings)
      : { ...readBlocks({ ...item, notas: "" }) };
  return reading(item, ordem ? creatureDetail(data) : (systemOf(system)?.name ?? system), {
    draft: {
      ...(!ordem && { system }),
      name: textOf(item.nome),
      data,
      notes: textOf(item.notas) || null,
      look: readLook(item, warnings),
    },
    warnings,
  });
}

function lookOf(token: TokenItem) {
  const { color, frame, opacity, defaultSize, rotation } = token;
  const { mirrorX, mirrorY, showLabel, variantAssetIds } = token;
  return {
    color,
    frame,
    opacity,
    defaultSize,
    rotation,
    mirrorX,
    mirrorY,
    showLabel,
    variantAssetIds,
  };
}

export const writeCreature = ({
  name,
  token,
  creature,
  imageAssetId,
}: Pick<ArchiveEntry, "name" | "token" | "creature" | "imageAssetId">): RawItem => ({
  ...systemField(creature?.system ?? DEFAULT_SYSTEM),
  nome: name,
  notas: creature?.notes ?? null,
  imageAssetId,
  token: token && lookOf(token),
  dados: savedSheet(creature?.data),
});

export const objectSide = (side: number) => clamp(side, MIN_SIZE, MAX_OBJECT_SIZE);

export function objectSize(width: number, height: number) {
  const ratio = width / height;
  return {
    defaultWidth: objectSide(ratio >= 1 ? OBJECT_BASE * ratio : OBJECT_BASE),
    defaultHeight: objectSide(ratio >= 1 ? OBJECT_BASE : OBJECT_BASE / ratio),
  };
}

export function readObject(item: RawItem): Reading<ObjectItemDraft & { name: string }> {
  const warnings: string[] = [];
  const saved = recordOf(item.dados);
  const width = within(item.largura ?? saved.defaultWidth, MIN_SIZE, MAX_OBJECT_SIZE);
  const height = within(item.altura ?? saved.defaultHeight, MIN_SIZE, MAX_OBJECT_SIZE);
  const layer = textOf(item.camada ?? saved.defaultLayer);
  const knownLayer = optionValue(LAYERS, layer);
  if (layer && !knownLayer) warnings.push(`Camada “${layer}” não existe`);
  warnUnread(warnings, "largura", item.largura, width);
  warnUnread(warnings, "altura", item.altura, height);
  const detail = width && height ? `${Math.round(width)} × ${Math.round(height)}` : "";
  return reading(item, detail, {
    draft: {
      name: textOf(item.nome),
      ...given({
        defaultWidth: width,
        defaultHeight: height,
        defaultLayer: knownLayer,
        lockAspectRatio: flagOf(saved.lockAspectRatio),
      }),
      imageAssetId: imageIdOf(item),
    },
    warnings,
  });
}

export const writeObject = ({
  name,
  imageAssetId,
  defaultWidth,
  defaultHeight,
  defaultLayer,
  lockAspectRatio,
}: ObjectItem): RawItem => ({
  nome: name,
  imageAssetId,
  dados: { defaultWidth, defaultHeight, defaultLayer, lockAspectRatio },
});
