import type { ResourceMode } from "@/types/archive";
import type { CreatedValues } from "@/types/character";
import type { HomebrewKind } from "@/types/ordem";
import { optionOf } from "./questions";
import { ELEMENTS } from "./homebrewDefaults";
import { writeList } from "./homebrewLists";

interface IdeaCreature {
  name: string;
  element: string;
}

interface IdeaAgent {
  name: string;
  classId: string;
  resource: ResourceMode;
}

export interface IdeaSources {
  creatures: readonly IdeaCreature[];
  agents: readonly IdeaAgent[];
  campaign: string;
  resource: ResourceMode | null;
}

export interface Idea {
  kind: HomebrewKind;
  name: string;
  values: CreatedValues;
  text: string;
  source: "creature" | "agent" | "campaign";
  why: string;
}

type Random = () => number;

interface Template {
  name: string;
  idea: (random: Random) => Idea | null;
}

const IDEAS_SHOWN = 3;

const pickOne = <T>(list: readonly T[], random: Random) => list[Math.floor(random() * list.length)];

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

function templatesOf({ creatures, agents, campaign, resource }: IdeaSources): Template[] {
  const fromCreature = (
    kind: HomebrewKind,
    name: string,
    values: (creature: IdeaCreature) => CreatedValues,
    text: (creature: IdeaCreature) => string,
    subjects = creatures,
  ): Template => ({
    name,
    idea: (random) => {
      const creature = pickOne(subjects, random);
      return creature
        ? {
            kind,
            name,
            values: values(creature),
            text: text(creature),
            source: "creature",
            why: `Inspirada em ${creature.name}`,
          }
        : null;
    },
  });
  const fromAgent = (
    kind: HomebrewKind,
    name: string,
    values: (agent: IdeaAgent) => CreatedValues,
    text: (agent: IdeaAgent) => string,
    subjects = agents,
  ): Template => ({
    name,
    idea: (random) => {
      const agent = pickOne(subjects, random);
      return agent
        ? {
            kind,
            name,
            values: values(agent),
            text: text(agent),
            source: "agent",
            why: `Pensada para ${firstName(agent.name)}`,
          }
        : null;
    },
  });
  const recovered = (agent: IdeaAgent) =>
    (resource ?? agent.resource) === "pd" ? "5 PD" : "5 de sanidade";

  return [
    fromCreature(
      "weapon",
      "Lâmina Marcada",
      () => ({ damage: "1d8" }),
      ({ name }) => `Rola um dado de dano a mais contra ${name}.`,
    ),
    fromCreature(
      "item",
      "Frasco de Restos",
      () => ({ category: "1" }),
      ({ name }) => `Quebre para saber se ${name} passou por aqui hoje.`,
    ),
    fromCreature(
      "ritual",
      "Eco do Rastro",
      ({ element }) => ({ element, range: "Longo" }),
      ({ name }) => `Por uma cena, você sente de que lado está ${name}.`,
      creatures.filter(({ element }) => element && optionOf(ELEMENTS, element)),
    ),
    fromCreature(
      "condition",
      "Marca de Caça",
      () => ({ duration: "Até curar" }),
      ({ name }) => `${name} sempre sabe onde você está.`,
    ),
    fromCreature(
      "upgrade",
      "Fio Consagrado",
      () => ({ target: "arma" }),
      ({ name }) => `Ignora as resistências de ${name} no primeiro golpe da cena.`,
    ),
    fromAgent(
      "power",
      "Último Fôlego",
      ({ classId }) => ({ classId: classId || "todas", cost: "3" }),
      () => "Age mais uma vez depois de chegar a 0 PV.",
    ),
    fromAgent(
      "trail",
      "Olhos da Vigília",
      ({ classId }) => ({ classId }),
      () => "Quem está por perto não é pego de surpresa.",
      agents.filter(({ classId }) => classId),
    ),
    fromAgent(
      "item",
      "Lembrança de Casa",
      () => ({ slots: "0" }),
      (agent) =>
        `Uma vez por sessão, ${firstName(agent.name)} recupera ${recovered(agent)} ao segurar.`,
    ),
    {
      name: "Morador Antigo",
      idea: () => ({
        kind: "origin",
        name: "Morador Antigo",
        values: { trained: writeList(["percepcao", "intuicao"]) },
        text: `Já estava na cidade quando ${campaign} começou.`,
        source: "campaign",
        why: "Inspirada na história da campanha",
      }),
    },
  ];
}

function shuffled<T>(list: readonly T[], random: Random): T[] {
  return list
    .map((item) => ({ item, order: random() }))
    .toSorted((left, right) => left.order - right.order)
    .map(({ item }) => item);
}

export function campaignIdeas(
  sources: IdeaSources,
  random: Random,
  shown: readonly string[] = [],
): Idea[] {
  const templates = shuffled(templatesOf(sources), random);
  const isShown = ({ name }: Template) => shown.includes(name);
  return [...templates.filter((template) => !isShown(template)), ...templates.filter(isShown)]
    .flatMap((template) => template.idea(random) ?? [])
    .slice(0, IDEAS_SHOWN);
}
