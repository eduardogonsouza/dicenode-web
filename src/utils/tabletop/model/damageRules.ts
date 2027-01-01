import type { Creature } from "@/types/archive";
import type { RollResult } from "@/types/dice";
import type { LinkedSheet } from "@/types/editor";
import { RESISTANCE_TYPES } from "@/utils/characters/defenses";
import {
  creatureDefenses as fantasyCreature,
  lastDamageType,
} from "@/utils/systems/fantasy/defenses";
import { DAMAGE_TYPES } from "@/utils/systems/fantasy/labels";
import { normalizeFantasySheet } from "@/utils/systems/fantasy/schema";
import { systemOf, type SystemSlug } from "@/utils/systems/systems";
import {
  creatureDefenses,
  damageTypeIn,
  defenseAgainst,
  NO_DEFENSES,
  sheetDefenses,
  type DamageDefenses,
  type DamagePortion,
} from "./targetDamage";

interface PortionOption {
  value: DamagePortion;
  label: string;
}

interface DamageSuggestion {
  portion: DamagePortion;
  resistance: number;
  reasons: string[];
}

interface DamageRules {
  types: readonly string[] | "typed" | null;
  portions: readonly PortionOption[];
  reduction: string | null;
  noTargets: string;
  typeIn: (roll: Pick<RollResult, "damageText" | "label">) => string;
  defensesOf: (sheet: LinkedSheet | undefined, creature: Creature | undefined) => DamageDefenses;
  suggest: (defenses: DamageDefenses, type: string) => DamageSuggestion;
}

const PORTIONS: readonly PortionOption[] = [
  { value: "inteiro", label: "Dano inteiro" },
  { value: "metade", label: "Resistiu: metade" },
  { value: "dobro", label: "Dobro" },
  { value: "nada", label: "Nenhum" },
];

const NO_BARS = "Nenhum token desta cena tem barra anotada.";

const whole = (): DamageSuggestion => ({ portion: "inteiro", resistance: 0, reasons: [] });

const noDefenses = () => NO_DEFENSES;

const PLAIN_NOUNS = new Set(["fogo", "frio"]);

function fantasySuggestion(defenses: DamageDefenses, type: string): DamageSuggestion {
  const { immune, resistant, vulnerable } = defenseAgainst(defenses, type);
  const target = PLAIN_NOUNS.has(type) ? type : `dano ${type}`;
  if (immune) return { portion: "nada", resistance: 0, reasons: [`Imune a ${target}`] };
  const portion = resistant
    ? vulnerable
      ? "metadeDobro"
      : "metade"
    : vulnerable
      ? "dobro"
      : "inteiro";
  return {
    portion,
    resistance: 0,
    reasons: [
      ...(resistant ? [`Resistente a ${target}`] : []),
      ...(vulnerable ? [`Vulnerável a ${target}`] : []),
    ],
  };
}

export const DAMAGE: Record<SystemSlug, DamageRules> = {
  "ordem-paranormal": {
    noTargets: "Nenhum token desta cena tem PV anotado.",
    types: RESISTANCE_TYPES.filter((type) => type !== "Dano"),
    portions: PORTIONS,
    reduction: "Resistência",
    typeIn: ({ damageText = "" }) => damageTypeIn(damageText),
    defensesOf: (sheet, creature) =>
      sheet && sheet.kind !== "blocks" ? sheetDefenses(sheet.data) : creatureDefenses(creature),
    suggest: (defenses, type) => {
      const { immune, vulnerable, resistance } = defenseAgainst(defenses, type);
      return {
        portion: immune ? "nada" : "inteiro",
        resistance,
        reasons: [
          ...(immune ? [`Imune a ${type}`] : []),
          ...(vulnerable ? [`Vulnerável a ${type}`] : []),
        ],
      };
    },
  },
  "fantasia-5e": {
    noTargets: NO_BARS,
    types: DAMAGE_TYPES,
    portions: [...PORTIONS, { value: "metadeDobro", label: "Metade e dobro" }],
    reduction: null,
    typeIn: ({ label = "" }) => lastDamageType(label),
    defensesOf: (sheet, creature) => ({
      ...NO_DEFENSES,
      ...(sheet?.kind === "blocks"
        ? normalizeFantasySheet(sheet.source).data.defenses
        : creature && fantasyCreature(creature)),
    }),
    suggest: fantasySuggestion,
  },
  "sobrevivencia-zumbi": {
    noTargets: NO_BARS,
    types: null,
    portions: [],
    reduction: "Proteção",
    typeIn: () => "",
    defensesOf: noDefenses,
    suggest: whole,
  },
  livre: {
    noTargets: NO_BARS,
    types: "typed",
    portions: PORTIONS,
    reduction: "Resistência",
    typeIn: () => "",
    defensesOf: noDefenses,
    suggest: whole,
  },
};

export const damageRulesOf = (system: string): DamageRules =>
  DAMAGE[systemOf(system)?.slug ?? "livre"];
