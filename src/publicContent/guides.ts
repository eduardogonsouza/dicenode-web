export const systems = [
  {
    slug: "ordem-paranormal",
    title: "Ficha de Ordem Paranormal online",
    edition: "1ª edição",
    published: "2026-12-18",
    updated: "2026-12-29",
    intro:
      "Crie um agente ou importe uma ficha pública do C.R.I.S. Durante a sessão, acompanhe vida, esforço e sanidade pelo celular.",
    sections: [
      [
        "Crie o agente em cinco etapas",
        "O assistente segue a ordem Origem, Classe, Atributos, Perícias e Identidade. A ficha aparece montada ao lado enquanto você escolhe, e cada etapa avisa o que ainda falta: pontos de atributo para distribuir, perícias para marcar ou o nome do agente.",
      ],
      [
        "Use a ficha durante a sessão",
        "Abra a ficha no celular ou no computador. Ajuste PV, PE e Sanidade quando o agente levar dano, usar um poder ou perder a calma. Role perícias e ataques direto da ficha, consulte rituais e poderes e confira o peso do inventário antes de pegar mais um item. Quando o grupo parar, use Descansar para recuperar os recursos.",
      ],
      [
        "Consulte as regras no Catálogo",
        "O Catálogo reúne origens, classes, trilhas, poderes, patentes, armas, itens, melhorias, rituais e condições. Dá para filtrar rituais por elemento e círculo, ou armas por proficiência e categoria. O que você criar em Homebrew entra na mesma busca.",
      ],
      [
        "Leve a ficha para a mesa",
        "Coloque o agente em uma campanha para jogar com o grupo. O mestre prepara as cenas com mapa, tokens e névoa de guerra, e cada jogador acompanha a cena no próprio aparelho. Se preferir papel, use Imprimir na própria ficha.",
      ],
    ],
    questions: [
      [
        "Preciso instalar alguma coisa?",
        "Não. A ficha abre no navegador do celular, do tablet ou do computador.",
      ],
      [
        "Preciso de uma conta para criar a ficha?",
        "Sim. A ficha fica guardada na sua conta, para você abrir em qualquer aparelho. Só a mesa rápida, com mapa e tokens, funciona sem conta.",
      ],
      [
        "Posso trazer uma ficha do C.R.I.S.?",
        "Sim. Em Agentes, use a importação do C.R.I.S. com uma ficha pública. Confira os valores depois de importar.",
      ],
      [
        "O DiceNode substitui o livro de regras?",
        "Não. O site ajuda a montar e a usar a ficha, mas o livro continua sendo a referência para as regras.",
      ],
    ],
    notice:
      "Este é um conteúdo não oficial, publicado sob a Licença da Comunidade de Ordem Paranormal",
  },
];
export const articles = [
  {
    slug: "mapa-rpg-nevoa-de-guerra",
    published: "2026-12-18",
    updated: "2026-12-29",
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
    published: "2026-12-18",
    updated: "2026-12-29",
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
    published: "2026-12-18",
    updated: "2026-12-29",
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
  {
    slug: "musica-e-sons-para-rpg",
    published: "2026-12-29",
    updated: "2026-12-29",
    title: "Como usar música e sons na sessão de RPG",
    intro:
      "Separe a música do ambiente e dos efeitos, deixe cada cena com a própria trilha e faça um som tocar quando o grupo entra em uma sala.",
    steps: [
      [
        "Separe os sons por tipo",
        "No painel Áudio, cada som entra como Música, Ambiente, Efeito, Voz ou Narração. A música toca uma por vez. Os ambientes tocam juntos, então chuva e vento podem ficar por baixo da trilha. Os efeitos servem para o susto: uma porta batendo, um tiro, um vidro quebrando.",
      ],
      [
        "Monte a fila de cada cena",
        "Escolha as músicas da mansão na cena da mansão e as do porão na cena do porão. Quando você põe a próxima cena no ar, a trilha troca de forma suave, sem corte seco.",
      ],
      [
        "Ajuste os volumes antes do grupo chegar",
        "Em Volumes e saída, deixe a música mais baixa do que a sua voz. Quando uma fala toca, a música abaixa sozinha e volta depois.",
      ],
      [
        "Ligue um som a um lugar do mapa",
        "Crie uma zona de gatilho no corredor e escolha o som. Ele pode tocar quando um token entra ou quando sai, só na primeira vez ou sempre. Assim o rangido acontece na hora certa mesmo que você esteja narrando.",
      ],
      [
        "Saiba como parar tudo",
        "Enquanto algo toca, o botão Parar tudo fica sobre o mapa. A tecla K faz o mesmo. Use o silêncio também: cortar a trilha antes de uma revelação costuma funcionar melhor do que aumentar o volume.",
      ],
    ],
    tip: "O jogador não ouve nada no celular? O navegador só libera o som depois de um toque. Peça para ele tocar no botão de ligar o som na tela dos jogadores.",
    action: ["Abrir mesa sem conta", "/guest"],
  },
  {
    slug: "pistas-e-documentos-para-rpg",
    published: "2026-12-29",
    updated: "2026-12-29",
    title: "Como criar pistas e documentos para RPG",
    intro:
      "Monte cartas, jornais, laudos e conversas de celular na Forja, guarde cada pista até a hora certa e mostre na tela dos jogadores.",
    steps: [
      [
        "Comece pela informação",
        "Escreva em uma frase o que o grupo precisa descobrir com a pista. Uma carta pode revelar um nome, e um recorte de jornal pode revelar uma data. Se a pista não muda a próxima decisão do grupo, ela é só decoração.",
      ],
      [
        "Escolha um modelo",
        "Na campanha, abra a Forja e entre em Modelos. Há cartas, jornais, páginas de livro, fichas, crachás, placas e telas de celular. Escolha o formato que combina com quem deixou a pista para trás.",
      ],
      [
        "Escreva como o personagem escreveria",
        "Clique no texto para editar. Troque a letra, o tamanho e a tinta, e acrescente imagens ou carimbos. Frases curtas funcionam melhor, porque alguém vai ler em voz alta na mesa.",
      ],
      [
        "Deixe a pista guardada",
        "Um documento guardado aparece só para você. Confira em Só você vê se tudo o que ainda é segredo está lá antes de começar a sessão.",
      ],
      [
        "Revele na hora certa",
        "Quando o grupo encontrar o documento, abra-o na mesa e use Revelar e mostrar na tela. Depois disso ele fica na Forja dos jogadores, para quem quiser reler.",
      ],
    ],
    tip: "O grupo travou na investigação? Prepare duas pistas que levem à mesma conclusão. Se uma passar despercebida, a outra ainda resolve.",
    action: ["Entrar para criar uma pista", "/#entrar"],
  },
];
export const pages = [...articles, ...systems];
export const pathFor = (page: (typeof pages)[number]) =>
  ("edition" in page ? "/sistemas/" : "/guias/") + page.slug;
export const host = "https://dicenode.app";
