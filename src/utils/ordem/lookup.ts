import { attributes, elements, skills } from "@/utils/ordem/skills";
import { sameText } from "@/utils/search";
import type { AttributeKey } from "@/types/ordem";

export const byName = <T extends { name: string }>(entries: readonly T[], name: string) =>
  entries.find((entry) => sameText(entry.name, name)) ?? null;

export const attributeKey = (label: string): AttributeKey | undefined =>
  attributes.find((entry) => sameText(entry.label, label) || sameText(entry.short, label))?.key;

export const skillOf = (label: string) =>
  skills.find((skill) => sameText(skill.label, label)) ?? null;

export const elementKey = (label: string) =>
  elements.find((element) => sameText(element.label, label))?.value ?? "";
