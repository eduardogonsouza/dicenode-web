import { IconAlertTriangle, IconTrendingUp, type Icon } from "@tabler/icons-react";
import type { CreatedValues } from "@/types/character";
import type { HomebrewKind } from "@/types/ordem";
import { kindsFor, type KindSpec } from "@/utils/catalog/kinds";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { isOrdem } from "@/utils/systems/systems";
import type { Brew, BrewSystem } from "./brew";
import { homebrewData, homebrewValues } from "../homebrew";
import { newEntryName, startingValues } from "../homebrewDefaults";
import { ordemIdeas } from "../ideas";
import { briefOf, GUIDE_KINDS, GUIDES, partsOf } from "../questions";

const WITH_IMAGE: readonly HomebrewKind[] = ["weapon", "item", "power", "ritual"];
const OWN_ICONS: Partial<Record<HomebrewKind, Icon>> = {
  condition: IconAlertTriangle,
  upgrade: IconTrendingUp,
};
const FIRST_CLASS = "combatente";

const specOf = (kind: HomebrewKind) =>
  kindsFor(true).find((spec) => spec.kind === kind) as KindSpec;

function brewFor(kind: HomebrewKind): Brew {
  const { path, singular, icon, line } = specOf(kind);
  const { about, question, sample, nameStarts, textKey } = GUIDES[kind];
  return {
    kind,
    path,
    type: kind,
    singular,
    feminine: newEntryName(kind).startsWith("Nova"),
    icon: OWN_ICONS[kind] ?? icon,
    about,
    question,
    sample,
    nameStarts,
    textKey,
    withImage: WITH_IMAGE.includes(kind),
    fields: [],
    parts: (context) => partsOf(kind, context),
    brief: (values, parts) => briefOf(kind, parts, values),
    begin: ({ classes }): CreatedValues => {
      const klass = classes.find(({ value }) => value === FIRST_CLASS) ?? classes[0];
      return kind === "trail" && klass ? { classId: klass.value } : {};
    },
    start: (given) => startingValues(kind, given),
    read: homebrewValues,
    write: homebrewData,
    copy: (entry) => startingValues(kind, { ...homebrewValues(entry), base: "" }),
    line,
  };
}

export const ordemBrews: BrewSystem = {
  hint: "Regras da casa: armas, itens, poderes e rituais que valem só nesta campanha.",
  pitch: "Ritual, arma, item, poder e mais.",
  emptyText: "Quando o mestre criar, aparece aqui e nas gavetas da sua ficha.",
  inCatalog: true,
  brews: GUIDE_KINDS.map(brewFor),
  ideaAgents: (records) =>
    records
      .filter(({ system }) => isOrdem(system))
      .map(({ name, data }) => {
        const sheet = normalizeCharacter(data).data;
        return { name, classId: sheet.klass?.id ?? "", resource: sheet.resource };
      }),
  ideas: ordemIdeas,
};
