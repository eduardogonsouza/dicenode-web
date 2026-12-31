import { z } from "zod";
import { localPreference } from "@/utils/tabletop/editor/preferences";
import type { DockPanelId, ToolId } from "@/types/editor";

export const TOUR_PARTS = ["Cena", "Ferramentas", "Painéis", "Mostrar"] as const;

export type TourPart = (typeof TOUR_PARTS)[number];
export type TourSide = "right" | "left" | "bottom" | "top";

export interface TourStep {
  part: TourPart;
  title: string;
  text: string;
  targets: readonly (readonly string[])[];
  sides: readonly TourSide[];
  anchor?: string;
  joined?: boolean;
  tool: ToolId;
  panel?: DockPanelId;
  toolMenu?: boolean;
}

interface TourTable {
  blank: boolean;
  forge: boolean;
  waiting: boolean;
}

export const [useTourSeen, setTourSeen] = localPreference(
  "dicenode-table-tour",
  z.boolean(),
  false,
);

function toolStep(tool: ToolId, title: string, text: string): TourStep {
  return {
    part: "Ferramentas",
    title,
    text,
    targets: [
      [`tool-${tool}`, "options"],
      ["more", "options"],
    ],
    sides: ["top"],
    tool,
  };
}

function menuStep(target: string, title: string, text: string): TourStep {
  return {
    part: "Ferramentas",
    title,
    text,
    targets: [[target, "more"], [target]],
    sides: ["right", "left", "top"],
    tool: "select",
    toolMenu: true,
  };
}

function panelStep(panel: DockPanelId, title: string, text: string): TourStep {
  return {
    part: "Painéis",
    title,
    text,
    targets: [["dock"], [`panel-${panel}`]],
    anchor: `panel-${panel}`,
    sides: ["left", "top"],
    tool: "select",
    panel,
  };
}

function sceneSetup(blank: boolean): TourStep {
  const step = panelStep(
    "library",
    "Monte a cena",
    "Escolha a imagem do mapa e ponha em cima dela os tokens dos personagens e das criaturas.",
  );
  return blank
    ? {
        ...step,
        part: "Cena",
        targets: [["start"]],
        anchor: undefined,
        joined: true,
        sides: ["bottom", "top"],
        panel: undefined,
      }
    : { ...step, part: "Cena" };
}

export function tourSteps({ blank, forge, waiting }: TourTable): TourStep[] {
  return [
    {
      part: "Cena",
      title: "Suas cenas ficam aqui",
      text: "Cada cena tem o próprio mapa. Crie uma para cada lugar da aventura e troque entre elas por aqui.",
      targets: [["scenes"]],
      sides: ["right", "bottom"],
      tool: "select",
    },
    sceneSetup(blank),
    toolStep(
      "select",
      "Selecionar",
      "Escolha um token ou objeto no mapa para mexer nele. Arrastando numa área vazia, você pega vários de uma vez.",
    ),
    toolStep(
      "pan",
      "Mover o mapa",
      "Arraste para andar pelo mapa. Para chegar mais perto, use a roda do mouse ou dois dedos na tela.",
    ),
    toolStep(
      "fog",
      "Névoa",
      "Cobrir esconde uma parte do mapa dos jogadores, e Revelar mostra de novo. Você continua vendo o que está embaixo.",
    ),
    toolStep(
      "draw",
      "Desenhar",
      "Risque no mapa com a cor que escolher. No botão de ajustes ficam a borracha, as formas e quem pode ver o traço.",
    ),
    toolStep(
      "measure",
      "Medir",
      "Arraste de um ponto a outro para saber a distância. Quantos metros vale cada quadrado você escolhe no painel Cena.",
    ),
    menuStep(
      "tool-token",
      "Pôr token",
      "Fica em Mais. Escolha quem entra, personagem ou criatura, e depois o lugar no mapa.",
    ),
    menuStep(
      "tool-door",
      "Porta",
      "Arraste no mapa para criar uma. Ela pode ficar trancada, ou escondida dos jogadores até você mostrar.",
    ),
    menuStep(
      "tool-template",
      "Área de efeito",
      "Marca o alcance de uma explosão ou de um ritual. Também cria zonas de gatilho, que só você vê.",
    ),
    menuStep(
      "tool-stamp",
      "Anotar",
      "Ponha um ícone no mapa ou escreva um nome, como Igreja ou Rua das Flores.",
    ),
    menuStep(
      "arrange",
      "Arrumar ferramentas e painéis",
      "Escolha o que fica à vista e em que ordem. A ferramenta que você esconder continua em Mais.",
    ),
    panelStep(
      "library",
      "Biblioteca",
      "Seus tokens ficam guardados aqui. Arraste um para o mapa, ou só escolha para pôr no centro.",
    ),
    panelStep(
      "scene",
      "Cena",
      "Troque o mapa, ajuste a grade e escureça a cena quando for noite. As notas daqui só você lê.",
    ),
    panelStep(
      "layers",
      "Camadas",
      "Tudo o que está no mapa, em lista. Mude o que fica por cima, trave o que não deve sair do lugar e esconda dos jogadores.",
    ),
    panelStep(
      "initiative",
      "Ordem de ação",
      "Ponha aqui quem está no combate e a iniciativa de cada um. A mesa conta os turnos e as rodadas.",
    ),
    panelStep(
      "dice",
      "Dados",
      "Role de d4 a d100, ou escreva a conta, como 2d6+3. Os jogadores não veem as suas rolagens.",
    ),
    panelStep(
      "clocks",
      "Relógios e recursos",
      "Conte o que está para acontecer, como a polícia chegar. As balas, o dinheiro e a hora da história também ficam aqui.",
    ),
    panelStep(
      "audio",
      "Áudio",
      "Ponha música, ambiente e efeitos. A música e o ambiente que tocam são os da cena que os jogadores veem.",
    ),
    panelStep(
      "monitor",
      "Jogadores veem",
      "Confira o que aparece para eles. Daqui você abre a tela dos jogadores e pausa quando precisar preparar algo.",
    ),
    ...(forge
      ? [
          panelStep(
            "forge",
            "Forja",
            "Aqui ficam os papéis da campanha, como cartas, pistas e fotos, prontos para mostrar aos jogadores.",
          ),
        ]
      : []),
    {
      part: "Mostrar",
      title: "Mostre quando estiver pronto",
      text: waiting
        ? "Os jogadores só veem a cena depois que você aperta Mostrar. Até lá, aparece para eles um aviso de espera."
        : "Os jogadores veem a cena que está no ar. Para trocar, abra outra cena e aperte Mostrar.",
      targets: [["air"]],
      sides: ["bottom"],
      tool: "select",
    },
  ];
}
