import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";

const skillKey = (characterId: string) => `dicenode-last-skill:${characterId}`;

export function readLastSkill(characterId: string): string | null {
  return readStored(skillKey(characterId), z.string());
}

export function rememberSkill(characterId: string, skill: string) {
  writeStored(skillKey(characterId), skill);
}
