import type { ResourceMode } from "@/types/archive";
import type { CreatedValues } from "@/types/character";
import { optionOf } from "./questions";
import { ELEMENTS } from "./homebrewDefaults";
import { writeList } from "./homebrewLists";

interface IdeaCreature {
  name: string;
  element: string;
}

export interface IdeaAgent {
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
  kind: string;
  name: string;
  values: CreatedValues;
  text: string;
  source: "creature" | "agent" | "campaign";
  why: string;
}

type Random = () => number;

export type Template = (random: Random) => Idea | null;

type Content = Pick<Idea, "kind" | "name" | "values" | "text">;

const IDEAS_SHOWN = 3;
const PLACE = /\{(criatura|agente|campanha)\}/;

const pickOne = <T>(list: readonly T[], random: Random) => list[Math.floor(random() * list.length)];

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

const fromOne =
  <T extends { name: string }>(
    source: Idea["source"],
    why: (subject: T) => string,
    subjects: readonly T[],
    content: (subject: T) => Content,
  ): Template =>
  (random) => {
    const subject = pickOne(subjects, random);
    return subject ? { ...content(subject), source, why: why(subject) } : null;
  };

const fromCreature = (
  creatures: readonly IdeaCreature[],
  content: (creature: IdeaCreature) => Content,
) => fromOne("creature", ({ name }) => `Inspirada em ${name}`, creatures, content);

const fromAgent = (agents: readonly IdeaAgent[], content: (agent: IdeaAgent) => Content) =>
  fromOne("agent", ({ name }) => `Pensada para ${firstName(name)}`, agents, content);

const fromCampaign = (campaign: string, content: (campaign: { name: string }) => Content) =>
  fromOne("campaign", () => "Inspirada na história da campanha", [{ name: campaign }], content);

const filled = (idea: Content, name: string): Content => ({
  ...idea,
  name: idea.name.replace(PLACE, () => name),
  text: idea.text.replace(PLACE, () => name),
});

export const writtenIdeas =
  (ideas: readonly Content[]) =>
  ({ creatures, agents, campaign }: IdeaSources): Template[] =>
    ideas.map((idea) => {
      const place = PLACE.exec(`${idea.name} ${idea.text}`)?.[1];
      if (place === "criatura") return fromCreature(creatures, ({ name }) => filled(idea, name));
      if (place === "agente") {
        return fromAgent(agents, ({ name }) => filled(idea, firstName(name)));
      }
      return fromCampaign(campaign, ({ name }) => filled(idea, name));
    });

export function ordemIdeas({ creatures, agents, campaign, resource }: IdeaSources): Template[] {
  const recovered = (agent: IdeaAgent) =>
    (resource ?? agent.resource) === "pd" ? "5 PD" : "5 de sanidade";

  return [
    fromCreature(creatures, ({ name }) => ({
      kind: "weapon",
      name: "Lâmina Marcada",
      values: { damage: "1d8" },
      text: `Rola um dado de dano a mais contra ${name}.`,
    })),
    fromCreature(creatures, ({ name }) => ({
      kind: "item",
      name: "Frasco de Restos",
      values: { category: "1" },
      text: `Quebre para saber se ${name} passou por aqui hoje.`,
    })),
    fromCreature(
      creatures.filter(({ element }) => element && optionOf(ELEMENTS, element)),
      ({ name, element }) => ({
        kind: "ritual",
        name: "Eco do Rastro",
        values: { element, range: "Longo" },
        text: `Por uma cena, você sente de que lado está ${name}.`,
      }),
    ),
    fromCreature(creatures, ({ name }) => ({
      kind: "condition",
      name: "Marca de Caça",
      values: { duration: "Até curar" },
      text: `${name} sempre sabe onde você está.`,
    })),
    fromCreature(creatures, ({ name }) => ({
      kind: "upgrade",
      name: "Fio Consagrado",
      values: { target: "arma" },
      text: `Ignora as resistências de ${name} no primeiro golpe da cena.`,
    })),
    fromAgent(agents, ({ classId }) => ({
      kind: "power",
      name: "Último Fôlego",
      values: { classId: classId || "todas", cost: "3" },
      text: "Age mais uma vez depois de chegar a 0 PV.",
    })),
    fromAgent(
      agents.filter(({ classId }) => classId),
      ({ classId }) => ({
        kind: "trail",
        name: "Olhos da Vigília",
        values: { classId },
        text: "Quem está por perto não é pego de surpresa.",
      }),
    ),
    fromAgent(agents, (agent) => ({
      kind: "item",
      name: "Lembrança de Casa",
      values: { slots: "0" },
      text: `Uma vez por sessão, ${firstName(agent.name)} recupera ${recovered(agent)} ao segurar.`,
    })),
    fromCampaign(campaign, ({ name }) => ({
      kind: "origin",
      name: "Morador Antigo",
      values: { trained: writeList(["percepcao", "intuicao"]) },
      text: `Já estava na cidade quando ${name} começou.`,
    })),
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
  templatesOf: (sources: IdeaSources) => Template[] = ordemIdeas,
): Idea[] {
  const ideas = shuffled(templatesOf(sources), random).flatMap(
    (template) => template(random) ?? [],
  );
  const isShown = ({ name }: Idea) => shown.includes(name);
  return [...ideas.filter((idea) => !isShown(idea)), ...ideas.filter(isShown)].slice(
    0,
    IDEAS_SHOWN,
  );
}
