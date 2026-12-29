export const systems = [
  {
    slug: "ordem-paranormal",
    title: "Fichas de Ordem Paranormal",
    edition: "1ª edição",
    intro:
      "Crie um agente ou importe uma ficha pública do C.R.I.S. Durante a sessão, acompanhe vida, esforço e sanidade pelo celular.",
    notice:
      "Este é um conteúdo não oficial, publicado sob a Licença da Comunidade de Ordem Paranormal",
  },
];
export const articles = [
  {
    slug: "mapa-rpg-nevoa-de-guerra",
    title: "Como usar névoa de guerra no mapa de RPG",
    intro:
      "Prepare um mapa com pistas escondidas e revele cada sala quando o grupo entrar. O mestre pode trabalhar na próxima cena enquanto os jogadores acompanham a atual.",
    steps: [
      [
        "Separe os ambientes",
        "Imagine uma investigação em uma mansão. Use uma cena para o térreo e outra para o porão. Assim você pode abrir o porão para preparar o encontro sem trocar o mapa de quem está jogando.",
      ],
      [
        "Cubra o que o grupo ainda não sabe",
        "Na cena do térreo, use Névoa para cobrir os cômodos fechados. Deixe a entrada livre e posicione os tokens dos personagens. Confira a tela dos jogadores antes de começar.",
      ],
      [
        "Revele a pista no momento certo",
        "Quando o grupo abrir a porta da biblioteca, retire a névoa só dessa área. A passagem para o porão pode continuar coberta mesmo que o restante da biblioteca já esteja visível.",
      ],
      [
        "Troque a cena para todos",
        "Abra o porão no controle de cenas. Confira o nome da cena no ar e use “Mostrar porão” quando os jogadores descerem. Se precisar voltar ao térreo só para consultar o mapa, abra a cena sem transmiti-la.",
      ],
    ],
    tip: "O grupo ainda vê o térreo? Confira qual cena está no ar. Se o porão já estiver no ar, verifique se a névoa cobre a área de chegada.",
    action: ["Abrir mesa sem conta", "/guest"],
  },
  {
    slug: "rpg-presencial-na-tv",
    title: "Como jogar RPG presencial com o mapa na TV",
    intro:
      "Use o computador para controlar a sessão e uma segunda tela para mostrar o mapa ao grupo. A mesa rápida funciona sem criar uma conta.",
    steps: [
      [
        "Prepare as duas telas",
        "Conecte a TV ao computador e escolha estender a área de trabalho. Se você duplicar as telas, a TV também mostrará os controles e as informações do mestre.",
      ],
      [
        "Abra a janela dos jogadores",
        "Na mesa rápida, abra Painéis e procure Jogadores veem. Abra a tela dos jogadores e arraste apenas essa janela para a TV. Mantenha a mesa do mestre no computador.",
      ],
      [
        "Faça um teste antes da sessão",
        "Escolha uma cena sem segredos, coloque-a no ar e confira a imagem na TV. Ajuste a visão para que as pessoas mais distantes consigam identificar os tokens.",
      ],
      [
        "Prepare o próximo encontro",
        "Enquanto a TV mostra a cena atual, abra outra no computador. Confira a névoa e os tokens antes de colocar a próxima cena no ar.",
      ],
    ],
    tip: "A TV mostra os dois painéis? Confira se o computador está em modo estendido e se a janela aberta na TV é a dos jogadores.",
    action: ["Preparar uma mesa presencial", "/guest"],
  },
  {
    slug: "ficha-ordem-paranormal",
    system: "ordem-paranormal",
    title: "Como criar uma ficha de Ordem Paranormal",
    intro:
      "Monte um agente no DiceNode, confira as perícias que vieram da origem e acompanhe vida, esforço e sanidade durante a sessão.",
    steps: [
      [
        "Escolha a campanha",
        "Entre na conta e abra Agentes. Selecione Criar agente. Para jogar com um grupo, confira o nome da campanha antes de continuar.",
      ],
      [
        "Compare origem e classe",
        "Pense no que o agente fazia antes do primeiro contato com o paranormal. Abra uma origem para consultar as perícias treinadas. Depois confira os recursos e as escolhas de perícias de cada classe.",
      ],
      [
        "Distribua os atributos antes das perícias",
        "Acompanhe os pontos restantes. Confira Intelecto antes de escolher as perícias da classe, pois alterar esse atributo pode exigir que você refaça essas escolhas.",
      ],
      [
        "Confira a ficha",
        "Dê um nome ao agente, revise as escolhas e crie a ficha. Na sessão, use os vitais para registrar mudanças de PV, PE e Sanidade. Confira se está alterando o valor atual ou o máximo.",
      ],
    ],
    tip: "Uma perícia já aparece como treinada? Veja o que a origem e a classe concederam antes de gastar uma escolha.",
    action: ["Entrar para criar um agente", "/#entrar"],
  },
];
export const pages = [...articles, ...systems];
export const pathFor = (page: (typeof pages)[number]) =>
  ("edition" in page ? "/sistemas/" : "/guias/") + page.slug;
export const host = "https://dicenode.app";
