import { SURVIVAL_LICENSE_PATH } from "../utils/legal/links";
import { OPEN_RULES_CHANGES, OPEN_RULES_CREDIT } from "./openRulesCredit";

export type Film = [name: string, width: number, height: number, label: string];
export interface Table {
  head: string[];
  rows: string[][];
}
export interface Step {
  name: string;
  text: string[];
  photo?: string;
  alt?: string;
  caption?: string;
  film?: Film;
  screens?: boolean;
  papers?: string[][];
  table?: Table;
}
export interface Cover {
  image?: string;
  kind?: string;
  at?: string;
  papers?: string[];
}
export interface Guide {
  slug: string;
  system?: boolean;
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  published: string;
  updated: string;
  hero: {
    film?: Film;
    image?: [name: string, width: number, height: number, alt: string];
    cut?: string;
    tall?: boolean;
  };
  cover: Cover;
  action: string[];
  summary: string;
  needs: string[];
  steps: Step[];
  example: Table & { name: string; text: string };
  checklist?: { name: string; items: string[] };
  problems: string[][];
}
export interface SystemPage {
  slug: string;
  name: string;
  pitch: string;
  summary: string;
  cover: string;
  seoTitle: string;
  description: string;
  socialAlt: string;
  title: string;
  edition: string;
  intro: string;
  action: string[];
  hero: { film?: Film; image?: [name: string, alt: string] };
  sections: {
    name: string;
    text: string[];
    link?: string[];
    photo?: string;
    alt?: string;
    film?: Film;
    table?: Table;
  }[];
  credit?: { lines: string[]; link?: [label: string, href: string] };
  questions: string[][];
}

export const host = "https://dicenode.app";

const classTable: Table = {
  head: ["Classe", "PV", "PE", "Sanidade", "Perícias livres"],
  rows: [
    ["Combatente", "20 + Vigor", "2 + Presença", "12", "1 + Intelecto, e mais duas da classe"],
    ["Especialista", "16 + Vigor", "3 + Presença", "16", "7 + Intelecto"],
    ["Ocultista", "12 + Vigor", "4 + Presença", "20", "3 + Intelecto, além de Ocultismo e Vontade"],
  ],
};

export const guides: Guide[] = [
  {
    slug: "mapa-rpg-nevoa-de-guerra",
    title: "Como usar névoa de guerra no mapa de RPG",
    seoTitle: "Névoa de guerra no RPG: como esconder e revelar o mapa",
    description:
      "Aprenda a cobrir o mapa de RPG com névoa de guerra, revelar uma sala por vez e preparar a próxima cena sem os jogadores verem. Com imagens de cada passo.",
    intro:
      "Veja como esconder partes do mapa, revelar cada sala quando o grupo entra e deixar a próxima cena pronta sem ninguém perceber.",
    published: "2026-12-18",
    updated: "2026-12-30",
    hero: {
      film: [
        "nevoa",
        1440,
        900,
        "O mestre revela o porão no mapa e a sala aparece na prévia da tela dos jogadores",
      ],
    },
    cover: { image: "quadro-nevoa.webp", kind: "cheia" },
    action: ["Abrir mesa sem conta", "/guest"],
    summary:
      "Coloque o mapa em uma cena, cubra tudo com a névoa e revele só a entrada. Conforme o grupo abre as portas, você revela os outros cômodos. O que ainda está coberto aparece preto para os jogadores.",
    needs: [
      "Uma imagem do mapa em PNG, JPEG, WebP ou GIF",
      "Um computador com navegador",
      "Uma segunda tela ou uma campanha com o grupo convidado",
    ],
    steps: [
      {
        name: "Crie uma cena para cada ambiente",
        text: [
          "Neste guia, o grupo investiga uma mansão. O térreo é uma cena e o porão é outra, porque assim você consegue preparar o porão enquanto os jogadores ainda estão andando lá em cima.",
          "As cenas ficam na lista à esquerda da mesa. Toque em <b>+ Cena</b>, dê um nome fácil de reconhecer e arraste a imagem do mapa para dentro da mesa. A etiqueta vermelha indica qual cena os jogadores estão vendo.",
          "Se dois andares usam os mesmos tokens, duplique a cena e troque só o mapa.",
        ],
        photo: "nevoa-cenas",
        alt: "Lista de cenas da mesa com Térreo no ar e Porão logo abaixo",
        caption: "O Térreo está no ar, e o Porão já está pronto na lista.",
      },
      {
        name: "Cubra o que ainda é segredo",
        text: [
          "Escolha <b>Névoa</b> no pé da tela, depois <b>Cobrir</b>, e arraste sobre os cômodos fechados. Quando quase tudo é segredo, dá menos trabalho tocar em <b>Tudo</b>, cobrir o mapa inteiro e abrir só o começo.",
          "Você continua enxergando por baixo da névoa, só que mais escuro. Os jogadores veem aquela área preta, sem a sala e sem os tokens que estão nela.",
          "A tecla <b>G</b> mostra ou tira a névoa só para você. Use para conferir se não ficou nenhum canto descoberto.",
        ],
        photo: "nevoa-cobrir",
        alt: "Ferramenta Névoa aberta com as opções Revelar, Cobrir e Tudo",
        caption: "As opções Revelar, Cobrir e Tudo aparecem acima das ferramentas.",
      },
      {
        name: "Revele a sala quando o grupo entrar",
        text: [
          "Quando alguém abrir a porta, troque para <b>Revelar</b> e arraste sobre aquele cômodo. Em mais opções dá para mudar o formato: <b>Retângulo</b> encaixa bem em salas, <b>Elipse</b> em clareiras e <b>Pincel</b> em corredores tortos.",
          "Você pode revelar a biblioteca e deixar a passagem secreta coberta. Também vale descrever o lugar antes de revelar, porque depois que o mapa aparece todo mundo olha para ele.",
        ],
        photo: "nevoa-revelar",
        alt: "Porão sendo revelado com a névoa no formato Retângulo",
        caption: "Com um retângulo sobre o porão, o zumbi aparece.",
      },
      {
        name: "Confira o que os jogadores veem",
        text: [
          "Antes da sessão, abra a tela dos jogadores e procure o que não deveria estar ali, como um token fora da névoa ou um nome que entrega a história. Durante o jogo, o painel <b>Jogadores veem</b> mostra uma prévia pequena, então você não precisa sair da mesa.",
          "Se um token está numa área já revelada e você quer escondê-lo, selecione e aperte <b>O</b>. Ele continua na sua mesa e some da tela do grupo até você apertar de novo. Serve para preparar uma emboscada, por exemplo.",
        ],
        photo: "nevoa-jogadores",
        alt: "Tela dos jogadores mostrando só a sala, o corredor e o porão já revelados",
        caption: "A mesma cena, vista pelos jogadores.",
      },
      {
        name: "Mostre a próxima cena",
        text: [
          "Quando o grupo descer a escada, abra o Porão na lista, confira a névoa e toque em <b>Mostrar Porão</b>, no alto da tela. O mapa dos jogadores só muda quando você toca nesse botão.",
          "Por isso você pode abrir o Térreo de novo para consultar alguma coisa, e o grupo continua vendo o Porão. Se precisar de um tempo para arrumar a cena, use <b>Pausar a tela dos jogadores</b>.",
        ],
        photo: "nevoa-trocar",
        alt: "Botão Mostrar Porão no alto da mesa enquanto o Térreo segue no ar",
        caption: "O botão mostra o nome da cena que vai para a tela dos jogadores.",
      },
    ],
    example: {
      name: "Exemplo: uma noite na mansão",
      text: "Esta é a sequência das imagens deste guia. Você pode deixar tudo montado antes de o grupo chegar.",
      head: ["Momento", "O grupo vê", "Você faz"],
      rows: [
        ["Chegada", "Só o hall do Térreo", "Cobre o mapa e revela a entrada"],
        ["Investigação", "Hall, sala e corredor", "Revela cada cômodo quando alguém abre a porta"],
        ["Barulho no porão", "O Térreo, sem mudança", "Abre o Porão e esconde o zumbi"],
        ["Descida", "O pé da escada", "Toca em Mostrar Porão e revela o resto aos poucos"],
      ],
    },
    problems: [
      [
        "O grupo ainda vê o térreo",
        "Abrir uma cena não troca a tela dos jogadores. Toque em Mostrar com o nome da cena nova e veja se a etiqueta vermelha mudou de lugar.",
      ],
      [
        "Um token apareceu antes da hora",
        "Cubra a área outra vez ou esconda o token. Escondido, ele não vai para a tela dos jogadores.",
      ],
      ["Revelei a sala errada", "Use Desfazer, no alto da tela, ou cubra a área de novo."],
      [
        "Funciona com o grupo jogando a distância?",
        "Sim, na mesa de uma campanha. Você convida o grupo e cada pessoa vê a cena no próprio navegador. Já a mesa rápida só funciona no mesmo computador, com uma segunda tela.",
      ],
      [
        "Os jogadores conseguem ver o que está embaixo da névoa?",
        "Na tela deles, não. Os tokens escondidos ou cobertos nem são enviados. A imagem do mapa é enviada inteira e coberta de preto, então guarde um segredo importante em um token ou documento, e não desenhado no mapa.",
      ],
      [
        "Preciso cobrir o mapa de novo na próxima sessão?",
        "Não, a névoa fica salva com a cena. Se quiser recomeçar, use Cobrir o mapa todo.",
      ],
    ],
  },
  {
    slug: "ficha-ordem-paranormal",
    system: true,
    title: "Como criar uma ficha de Ordem Paranormal",
    seoTitle: "Como criar ficha de Ordem Paranormal passo a passo",
    description:
      "Crie uma ficha de Ordem Paranormal passo a passo: origem, classe, atributos, perícias e identidade, com os PV, PE e Sanidade iniciais de cada classe.",
    intro:
      "Monte seu agente em cinco etapas, entenda de onde vem cada número e use a ficha no celular durante a sessão.",
    published: "2026-12-18",
    updated: "2026-12-30",
    hero: {
      film: [
        "criar",
        1440,
        900,
        "Assistente de criação: origem Acadêmico, classe Ocultista e pontos em Intelecto, Presença e Vigor",
      ],
      cut: "38% 50%",
    },
    cover: { image: "capa-ficha.webp", kind: "fone" },
    action: ["Entrar para criar um agente", "/#entrar"],
    summary:
      "Escolha a origem e a classe, distribua quatro pontos de atributo, marque as perícias livres e dê um nome ao agente. O assistente do DiceNode calcula PV, PE, Sanidade e Defesa e avisa quando falta alguma coisa.",
    needs: [
      "Uma conta no DiceNode, onde a ficha fica guardada",
      "O livro de regras para tirar dúvidas",
      "Uma ideia de quem é o personagem",
    ],
    steps: [
      {
        name: "Comece em Agentes",
        text: [
          "Entre na sua conta, abra <b>Agentes</b> no menu e toque em <b>Criar agente</b>. O assistente passa por origem, classe, atributos, perícias e identidade. Ao lado, a ficha vai sendo preenchida com as suas escolhas.",
          "Se você sair no meio, o rascunho fica salvo. Para jogar tudo fora e recomeçar, use <b>Começar do zero</b>.",
          "Quem já tem o personagem no C.R.I.S. pode usar <b>Importar ficha</b>. A ficha precisa estar pública, e vale conferir os valores depois.",
        ],
        photo: "ficha-criar",
        alt: "Página Agentes com o botão Criar agente em destaque",
        caption: "O botão Criar agente fica no alto da página.",
      },
      {
        name: "Escolha a origem",
        text: [
          "A origem é o que o personagem fazia antes de conhecer o paranormal. Ela dá as primeiras perícias e um poder. Toque em um cartão para ler os detalhes antes de decidir.",
          "Acadêmico, por exemplo, começa com Ciências e Investigação, enquanto Policial começa com Percepção e Pontaria. Se você já sabe qual perícia quer, digite o nome dela na busca para ver as origens que a oferecem.",
        ],
        photo: "ficha-origem",
        alt: "Lista de origens com Acadêmico escolhido",
        caption: "Acadêmico dá Ciências e Investigação.",
      },
      {
        name: "Compare as classes",
        text: [
          "O Combatente tem mais vida e costuma ficar na frente durante a luta. O Especialista começa com mais perícias, e o Ocultista usa rituais. Antes de escolher, pergunte ao grupo o que cada um vai jogar.",
          "A tabela traz os valores de um agente em NEX 5%, que é onde o assistente começa. Você soma o Vigor aos pontos de vida e a Presença aos pontos de esforço.",
        ],
        table: classTable,
        photo: "ficha-classe",
        alt: "Cartões das classes com Ocultista aberto, mostrando perícias, proficiências e habilidade",
        caption: "Cada cartão mostra os recursos iniciais da classe.",
      },
      {
        name: "Distribua os atributos",
        text: [
          "Todos os atributos começam em 1 e você tem quatro pontos para somar. Na criação, nenhum passa de 3. Se baixar um deles para zero, você ganha mais um ponto.",
          "O valor do atributo é a quantidade de d20 que você rola, e vale o maior resultado. Com zero, você rola dois dados e fica com o menor.",
          "Decida o <b>Intelecto</b> antes de ir para as perícias. Ele aumenta o número de escolhas da próxima etapa, e mudar depois apaga as perícias que você já tinha marcado para a classe.",
        ],
        photo: "ficha-atributos",
        alt: "Emblema dos atributos com Intelecto 3, Presença 2 e Vigor 2",
        caption: "Com Intelecto 3, sobram mais perícias para escolher.",
      },
      {
        name: "Marque as perícias",
        text: [
          "As perícias da origem e da classe já vêm marcadas no alto. Você escolhe as outras, e o contador mostra quantas faltam. Cada perícia treinada soma 5 ao resultado da rolagem.",
          "O número ao lado do nome é a quantidade de dados. Para começar, prefira perícias ligadas aos seus atributos mais altos. Combine também com o grupo quem vai ter Percepção e Medicina, que fazem falta em quase toda investigação.",
        ],
        photo: "ficha-pericias",
        alt: "Etapa de perícias com as concedidas no alto e seis escolhidas",
        caption: "Quatro perícias já vieram marcadas, e as outras seis foram escolhidas.",
      },
      {
        name: "Dê um nome e crie a ficha",
        text: [
          "Escreva o nome do agente e de quem joga. Se a campanha já existe, escolha aqui. Se não, você coloca o agente nela depois. A história e a aparência também podem ficar para outro dia.",
          "Leia o resumo ao lado antes de terminar. Se algo estiver errado, toque na linha para voltar àquela etapa. Depois, toque em <b>Criar agente</b>.",
        ],
        photo: "ficha-identidade",
        alt: "Etapa final com nome, jogador e campanha preenchidos e o botão Criar agente",
        caption: "Confira o resumo antes de criar a ficha.",
      },
      {
        name: "Use a ficha na sessão",
        text: [
          "No celular, PV, PE e Sanidade ficam sempre no pé da tela. Toque em uma perícia para rolar. Em <b>Atacar</b>, o teste e o dano saem juntos.",
          "Quando levar dano, mude o valor atual e deixe o máximo como está. Depois da cena, <b>Descansar</b> pergunta se o agente dormiu ou relaxou e como era o lugar, e calcula o que ele recupera.",
          "Se o grupo prefere papel, a opção <b>Imprimir</b> fica na própria ficha.",
        ],
        film: ["ficha", 780, 1688, "Ficha no celular rolando Diplomacia e um ataque crítico"],
        caption: "Uma perícia e um ataque rolados na ficha.",
      },
    ],
    example: {
      name: "Exemplo: a ocultista das imagens",
      text: "Ela é Acadêmica, com Intelecto 3, Presença 2, Vigor 2, Agilidade 1 e Força 1. Dois pontos foram para Intelecto, um para Presença e um para Vigor. A conta fica assim:",
      head: ["Valor", "Conta", "Resultado"],
      rows: [
        ["Pontos de vida", "12 da classe + 2 de Vigor", "14 PV"],
        ["Pontos de esforço", "4 da classe + 2 de Presença", "6 PE"],
        ["Sanidade", "20 da classe", "20 SAN"],
        [
          "Perícias treinadas",
          "2 da origem + 2 da classe + 3 livres + 3 de Intelecto",
          "10 perícias",
        ],
      ],
    },
    problems: [
      [
        "Qual classe é melhor para começar?",
        "Combatente é a mais simples, porque tem mais vida e menos coisas para administrar. Se você prefere investigar e resolver problemas fora da luta, vá de Especialista. Ocultista pede mais leitura por causa dos rituais.",
      ],
      [
        "Uma perícia já aparece marcada",
        "Ela veio da origem ou da classe. Você pode usar suas escolhas em outras.",
      ],
      [
        "Mudei o Intelecto e as perícias sumiram",
        "O número de perícias livres depende dele, então o assistente pede que você escolha de novo na etapa Perícias.",
      ],
      [
        "Dá para mudar a ficha depois?",
        "Sim. Abra o agente e edite atributos, perícias, equipamento e identidade.",
      ],
      [
        "A importação do C.R.I.S. não funcionou",
        "Confira se o link é o da ficha e se ela está pública. Só quem criou a ficha consegue mudar isso no C.R.I.S. A importação não é oficial e lê apenas os dados públicos.",
      ],
      ["Apaguei a ficha sem querer", "Procure na lixeira e restaure."],
      [
        "Ainda preciso do livro?",
        "Sim. O site ajuda a montar e usar a ficha, mas as regras completas estão no livro.",
      ],
    ],
  },
  {
    slug: "rpg-presencial-na-tv",
    title: "Como jogar RPG presencial com o mapa na TV",
    seoTitle: "RPG presencial com mapa na TV: como montar a mesa",
    description:
      "Mostre o mapa de RPG na TV e guarde seus segredos no computador. Veja como estender a tela, abrir a visão dos jogadores e testar tudo antes da sessão.",
    intro:
      "Use o computador para controlar a sessão e a TV para mostrar o mapa ao grupo. Com a mesa rápida, você nem precisa criar uma conta.",
    published: "2026-12-18",
    updated: "2026-12-30",
    hero: {
      image: [
        "quadro-tv.webp",
        1400,
        640,
        "Tela do mestre no computador ao lado da TV com o mapa dos jogadores",
      ],
    },
    cover: { image: "quadro-tv.webp", kind: "cheia", at: "100% 50%" },
    action: ["Preparar uma mesa presencial", "/guest"],
    summary:
      "Ligue a TV ao computador, escolha estender as telas e abra a tela dos jogadores em outra janela. Arraste essa janela para a TV e deixe em tela cheia. Seus controles continuam no computador.",
    needs: [
      "Um computador com saída de vídeo",
      "Uma TV, monitor ou projetor, com o cabo",
      "Uma cena com o mapa pronto",
    ],
    steps: [
      {
        name: "Estenda as telas do computador",
        text: [
          "Ligue a TV por cabo e escolha <b>estender</b>. No Windows, o atalho é a tecla Windows com P. No Mac, procure Telas nos ajustes.",
          "A opção duplicar não serve aqui, porque a TV mostraria a sua mesa inteira, com os tokens escondidos e o que está debaixo da névoa.",
          "Veja também de que lado o sistema colocou a TV. Se ela aparece à direita do computador, é para a direita que você vai arrastar a janela.",
        ],
        screens: true,
        caption: "Com as telas estendidas, cada uma mostra uma coisa.",
      },
      {
        name: "Abra a tela dos jogadores",
        text: [
          "Na mesa, abra o painel <b>Jogadores</b> e toque em <b>Abrir a tela dos jogadores</b>. Ela abre em outra janela. Arraste essa janela para a TV e use o botão <b>Tela cheia</b> para tirar as barras do navegador.",
          "Até você mostrar uma cena, aparece só um aviso de que o mestre está preparando a mesa.",
        ],
        photo: "tv-abrir",
        alt: "Painel Jogadores veem com o botão Abrir a tela dos jogadores",
        caption: "A prévia do painel mostra o que está na TV.",
      },
      {
        name: "Teste antes de o grupo chegar",
        text: [
          "Mostre uma cena sem segredos e olhe a TV do lugar mais longe da mesa. Se não der para ler o nome dos tokens, aproxime o mapa.",
          "Em mapas grandes, ligue <b>Mostrar só a parte do mapa que estou vendo</b>, no painel Jogadores veem. A TV passa a acompanhar o trecho que está na sua tela.",
        ],
        photo: "tv-jogadores",
        alt: "Tela dos jogadores na TV com a sala e o corredor visíveis",
        caption: "Na TV aparecem só o mapa e os tokens.",
      },
      {
        name: "Prepare o próximo encontro",
        text: [
          "Enquanto a TV mostra o térreo, abra o porão no computador, ajuste a névoa e posicione as criaturas. A etiqueta <b>no ar</b> continua na cena que o grupo está vendo.",
          "Quando chegar a hora, toque em Mostrar com o nome da próxima cena. No intervalo, você também pode pausar a tela dos jogadores. E se o grupo não se decidir, dá para abrir uma votação.",
        ],
        photo: "tv-proxima",
        alt: "Mestre com o Porão aberto enquanto o Térreo segue no ar",
        caption: "No computador está o Porão. Na TV, o Térreo.",
      },
    ],
    example: {
      name: "O que aparece em cada tela",
      text: "Se alguma coisa que é só do computador aparecer na TV, as telas estão duplicadas.",
      head: ["Item", "Computador do mestre", "TV do grupo"],
      rows: [
        ["Mapa", "Inteiro, com a névoa transparente", "Só as áreas reveladas"],
        ["Tokens escondidos", "Aparecem", "Não aparecem"],
        ["Próxima cena", "Aberta para preparar", "Só depois que você mostrar"],
        ["Ferramentas e painéis", "Aparecem", "Não aparecem"],
        ["Zonas de gatilho", "Aparecem", "Não aparecem"],
      ],
    },
    checklist: {
      name: "Para conferir antes da sessão",
      items: [
        "Desligue as notificações do computador, para nenhuma mensagem aparecer na TV.",
        "Ligue o computador na tomada e desative a suspensão automática.",
        "Coloque a tela dos jogadores em tela cheia e mostre a primeira cena.",
        "Toque um som para ver de onde ele sai.",
      ],
    },
    problems: [
      [
        "A TV mostra os meus painéis",
        "Ou o computador está duplicando as telas, ou a janela que foi para a TV é a sua. Escolha estender e arraste a janela dos jogadores.",
      ],
      [
        "A tela dos jogadores não recebe nada",
        "Na mesa rápida, ela precisa estar aberta no mesmo navegador do mesmo computador.",
      ],
      [
        "O som sai no computador e não na TV",
        "Em Volumes e saída, mude Onde sai o som para a tela dos jogadores. Se não resolver, veja se o sistema está usando a TV como saída de áudio.",
      ],
      [
        "Preciso de internet?",
        "Só para abrir a mesa rápida na primeira vez. Depois ela fica salva no navegador e funciona sem internet.",
      ],
      [
        "Posso usar um projetor ou um monitor deitado?",
        "Pode, porque para o computador os dois são uma segunda tela. Com o monitor deitado, dá para aproximar o mapa até o quadrado ficar do tamanho da base das miniaturas.",
      ],
      [
        "E se alguém não puder vir?",
        "Use a mesa de uma campanha. Quem está longe entra pelo navegador e o resto do grupo continua na TV.",
      ],
      [
        "Fechei o navegador. Perdi a mesa?",
        "Não, a mesa rápida fica salva nele. Você só perde se limpar os dados do navegador. Antes de trocar de computador, faça uma cópia para uma campanha.",
      ],
    ],
  },
  {
    slug: "musica-e-sons-para-rpg",
    title: "Como usar música e sons na sessão de RPG",
    seoTitle: "Música e sons para RPG: como montar a trilha da sessão",
    description:
      "Monte a trilha sonora da sua sessão de RPG: música por cena, chuva e vento de fundo, efeitos na hora do susto e sons que tocam quando o grupo entra na sala.",
    intro:
      "Aprenda a organizar as músicas e os efeitos, a dar uma trilha para cada cena e a fazer um som tocar quando o grupo entra em uma sala.",
    published: "2026-12-29",
    updated: "2026-12-30",
    hero: {
      film: ["som", 760, 1140, "Painel de áudio tocando uma música e a chuva ao mesmo tempo"],
      tall: true,
    },
    cover: { image: "capa-som.webp", kind: "painel" },
    action: ["Abrir mesa sem conta", "/guest"],
    summary:
      "Separe os sons em música, ambiente e efeito, escolha a trilha de cada cena e acerte os volumes antes da sessão. No DiceNode, a música muda quando você troca de cena, e um efeito pode tocar sozinho quando um token passa por um ponto do mapa.",
    needs: [
      "Arquivos de áudio (mp3, ogg, wav, m4a, flac) ou links do YouTube",
      "Uma cena para receber a trilha",
      "Uma caixa de som ou a TV",
    ],
    steps: [
      {
        name: "Separe os sons por tipo",
        text: [
          "Abra o painel <b>Áudio</b> e arraste seus arquivos, ou cole um link do YouTube ou de um .mp3. Cada som entra como Música, Ambiente, Efeito, Voz ou Narração.",
          "Só toca uma música por vez, mas os ambientes podem tocar juntos, então dá para deixar a chuva e o vento por baixo da trilha. Ligue <b>Repetir sem parar</b> nesses sons de fundo e marque como favorito o que você usa sempre.",
        ],
        photo: "som-tipos",
        alt: "Painel de áudio com os cinco tipos de som",
        caption: "Cada tipo de som tem o seu volume.",
      },
      {
        name: "Escolha a trilha de cada cena",
        text: [
          "Coloque as músicas da mansão na cena da mansão e as do porão na cena do porão. Quando você mostrar a próxima cena, a trilha muda junto, sem corte seco.",
          "O volume deste cartão vale só para a cena aberta, então a mesma música pode tocar baixinho no salão e mais alta na perseguição. Poucas músicas por cena já resolvem, e você não perde tempo procurando no meio do jogo.",
        ],
        photo: "som-cena",
        alt: "Música tocando na cena com controles de pausa, ponto e volume",
        caption: "Este volume vale só para a cena aberta.",
      },
      {
        name: "Acerte os volumes",
        text: [
          "Os arquivos raramente vêm todos no mesmo volume. Em <b>Volumes e saída</b>, deixe a música mais baixa do que a sua voz e toque um efeito para comparar.",
          "Você pode ligar a opção que baixa a música quando alguém fala: ela volta ao normal quando a fala ou a narração termina. Se o grupo usa a TV, mude <b>Onde sai o som</b> para a tela dos jogadores.",
        ],
        photo: "som-volumes",
        alt: "Controles de volume de música, ambiente, efeitos, vozes e narração",
        caption: "Os volumes de cada tipo de som.",
      },
      {
        name: "Faça um som tocar em um lugar do mapa",
        text: [
          "Em <b>Mais</b>, escolha <b>Área de efeito</b> e depois <b>Zona de gatilho</b>. Escreva um aviso para você, escolha o som e arraste sobre o corredor. Só o mestre vê essa zona.",
          "O som toca quando um token entra ou sai, conforme você escolher. Se for um susto que só funciona uma vez, marque para disparar uma vez só. Antes da sessão, arraste um token para dentro e veja se tocou.",
        ],
        photo: "som-zona",
        alt: "Opções da zona de gatilho com aviso, entrada de token e som escolhido",
        caption: "Quando alguém pisar na tábua solta do corredor, ela range.",
      },
      {
        name: "Pare tudo quando precisar",
        text: [
          "Enquanto algo toca, o botão <b>Parar tudo</b> fica sobre o mapa. A tecla <b>K</b> faz a mesma coisa.",
          "O silêncio também ajuda. Experimente cortar a música logo antes de uma revelação, ou deixar só o ambiente durante uma conversa longa.",
        ],
        photo: "som-parar",
        alt: "Botão Parar tudo sobre o mapa enquanto Piano no salão toca",
        caption: "O botão Parar tudo aparece enquanto algum som toca.",
      },
    ],
    example: {
      name: "Exemplo: a trilha da mansão",
      text: "Uma ideia de como dividir os sons em quatro cenas. No porão não há música, para a goteira e a corrente chamarem mais atenção.",
      head: ["Cena", "Música", "Ambiente", "Efeito"],
      rows: [
        ["Estrada até a mansão", "Lenta e grave", "Chuva e motor", "Trovão"],
        ["Térreo", "Piano ao longe", "Vento", "Tábua solta, em uma zona de gatilho"],
        ["Porão", "Nenhuma", "Goteira", "Corrente arrastando"],
        ["Fuga", "Rápida, com percussão", "Chuva mais forte", "Porta batendo"],
      ],
    },
    problems: [
      [
        "O jogador não ouve nada no celular",
        "O navegador só libera o som depois de um toque. Peça para ele usar o botão de ligar o som, na tela dos jogadores.",
      ],
      [
        "O som sai em dobro",
        "Veja Onde sai o som, em Volumes e saída. A tela dos jogadores aberta no mesmo computador começa muda para evitar isso.",
      ],
      [
        "A zona não tocou",
        "Confira se ela está em Entra ou Sai e se não estava marcada para disparar uma vez só.",
      ],
      [
        "Um link do YouTube não toca",
        "Alguns canais não deixam o vídeo tocar em outros sites. Procure outra versão ou use um arquivo de áudio.",
      ],
      [
        "Quem joga a distância também ouve?",
        "Sim, na mesa de uma campanha. Cada jogador liga o som na própria tela.",
      ],
      [
        "Onde encontro músicas que posso usar?",
        "Procure trilhas com licença livre ou em domínio público e leia as condições, principalmente se você grava ou transmite a sessão.",
      ],
      [
        "Como levo os sons para outro computador?",
        "Use Baixar a mesa com os sons. O arquivo leva as cenas e os áudios.",
      ],
    ],
  },
  {
    slug: "pistas-e-documentos-para-rpg",
    title: "Como criar pistas e documentos para RPG",
    seoTitle: "Como criar pistas para RPG: cartas, jornais e documentos",
    description:
      "Crie cartas, jornais, laudos e conversas de celular para a sua mesa de RPG. Veja como escrever boas pistas, guardar em segredo e revelar na hora certa.",
    intro:
      "Crie cartas, jornais, laudos e conversas de celular na Forja, guarde tudo em segredo e mostre aos jogadores quando eles encontrarem.",
    published: "2026-12-29",
    updated: "2026-12-30",
    hero: {
      film: ["forja", 1440, 900, "Editor da Forja: o texto de um bilhete amassado é trocado"],
      cut: "50% 50%",
    },
    cover: { papers: ["pagina-de-jornal-antigo", "bilhete-de-resgate", "carta-lacrada"] },
    action: ["Entrar para criar uma pista", "/#entrar"],
    summary:
      "Decida o que o grupo precisa descobrir, escolha um modelo na Forja e troque o texto. O documento fica guardado só para você até a hora de revelar.",
    needs: [
      "Uma conta e uma campanha",
      "A informação que a pista vai entregar",
      "Uma imagem, se quiser usar uma arte sua",
    ],
    steps: [
      {
        name: "Decida o que a pista revela",
        text: [
          "Antes de abrir a Forja, escreva em uma frase o que o grupo vai descobrir. “O caseiro mentiu sobre a noite do dia 14” já dá uma boa pista. “Uma carta velha e misteriosa” ainda não, porque falta dizer o que está nela.",
          "Pode ser um nome escrito em uma carta ou uma data em um recorte de jornal. Documentos que só dão clima também são bem-vindos, desde que a investigação não dependa deles.",
        ],
        papers: [
          ["carta-lacrada", "Um nome"],
          ["pagina-de-jornal-antigo", "Uma data"],
          ["mapa-do-tesouro", "Um lugar"],
        ],
        caption: "Três documentos e o que cada um pode revelar.",
      },
      {
        name: "Escolha um modelo",
        text: [
          "Na campanha, abra a <b>Forja</b> e entre em <b>Modelos</b>. Há cartas, jornais, fichas, crachás, placas, telas de celular e outros tipos, e o filtro ajuda a achar.",
          "Pense em quem deixou aquela pista. Um delegado escreveria um laudo, e uma criança, um bilhete.",
          "Se você já tem uma arte pronta, use <b>Começar de uma imagem</b>. A Forja também abre PDF, .txt e .md.",
        ],
        photo: "pistas-modelos",
        alt: "Modelos da Forja com filtros por tipo de documento",
        caption: "Os filtros separam os modelos por tipo.",
      },
      {
        name: "Escreva o texto",
        text: [
          "Clique no texto para editar. Você pode trocar a letra, o tamanho e a tinta, e acrescentar imagens ou carimbos.",
          "Escreva pouco, porque alguém provavelmente vai ler em voz alta. Tente usar o jeito de falar do personagem. Uma palavra riscada ou um erro de escrita também conta alguma coisa sobre ele.",
        ],
        photo: "pistas-escrever",
        alt: "Editor da Forja com opções de letra manuscrita, máquina, antiga e jornal",
        caption: "Há quatro estilos de letra e cinco tintas.",
      },
      {
        name: "Guarde até a hora certa",
        text: [
          "Um documento <b>Guardado</b> aparece só para você. Quando os jogadores já receberam, ele fica marcado como <b>Revelado</b>.",
          "Antes da sessão, use o filtro <b>Só você vê</b> para conferir o que ainda é segredo. Se ficar em dúvida, toque em <b>Ver como eles</b> e a Forja mostra a lista do jeito que ela aparece para os jogadores.",
        ],
        photo: "pistas-guardar",
        alt: "Documentos da campanha com o filtro Só você vê em destaque",
        caption: "A etiqueta mostra se o documento está guardado ou revelado.",
      },
      {
        name: "Mostre aos jogadores",
        text: [
          "Quando o grupo encontrar a pista, abra o painel <b>Forja</b> na mesa da campanha, toque nas opções do documento e escolha <b>Revelar e mostrar na tela</b>.",
          "Ela aparece grande para todos. Depois fica na Forja dos jogadores, para quem quiser ler de novo.",
        ],
        photo: "pistas-revelar",
        alt: "Opções de um documento na mesa com Revelar e mostrar na tela",
        caption: "Revelar e mostrar na tela faz as duas coisas de uma vez.",
      },
    ],
    example: {
      name: "Exemplo: três pistas para o mesmo segredo",
      text: "O grupo precisa descobrir que o caseiro esteve na mansão naquela noite. Com duas destas pistas já dá para chegar lá, então tudo bem se uma passar despercebida.",
      head: ["Documento", "Onde está", "O que revela"],
      rows: [
        ["Recorte de jornal", "Na biblioteca", "A data do desaparecimento"],
        ["Bilhete amassado", "No casaco do caseiro", "Um encontro marcado para a mesma noite"],
        [
          "Conversa de celular",
          "No aparelho achado no porão",
          "Uma mensagem dele, enviada de dentro da casa",
        ],
      ],
    },
    problems: [
      [
        "O grupo travou na investigação",
        "Coloque outra pista que leve à mesma conclusão, de preferência em um lugar aonde eles já pretendem ir.",
      ],
      ["Revelei cedo demais", "Toque em Revelado, no cartão do documento, para esconder de novo."],
      [
        "Quero imprimir a carta",
        "No editor, use Baixar. Para papel, o PDF de uma página costuma ser o mais prático.",
      ],
      [
        "Em que formatos posso baixar?",
        "PDF de uma página, PNG com fundo transparente ou JPG com fundo branco. Se quiser continuar editando depois, baixe o projeto da Forja, que pode ter até 50 MB.",
      ],
      [
        "Os jogadores conseguem ler depois da sessão?",
        "Sim. O que você revelou continua na Forja da campanha.",
      ],
      ["Serve para outros sistemas de RPG?", "Sim. Os documentos não dependem de regras."],
    ],
  },
];

export const heads = {
  "": {
    seoTitle: "Mesa virtual de RPG com fichas e catálogo | DiceNode",
    description:
      "Mesa virtual de RPG no navegador: mapas com névoa de guerra, sons e fichas de Ordem Paranormal, Fantasia medieval, Sobrevivência Zumbi e modo Livre. Abra uma mesa rápida sem conta.",
  },
  guias: {
    seoTitle: "Guias para mestrar RPG: mapas, pistas, sons e fichas",
    description:
      "Guias de RPG com imagens de cada passo: névoa de guerra, mapa na TV, música, pistas e ficha de Ordem Paranormal, para preparar a sua próxima sessão.",
  },
  sistemas: {
    seoTitle: "Sistemas de RPG no DiceNode",
    description:
      "Veja os quatro sistemas com ficha, guia de criação, catálogo e homebrew no DiceNode: Ordem Paranormal, Fantasia medieval, Sobrevivência Zumbi e Livre.",
  },
  "sistemas/ordem-paranormal": {
    seoTitle: "Ficha de Ordem Paranormal online, no celular e no PC",
    description:
      "Crie sua ficha de Ordem Paranormal online ou importe do C.R.I.S. Role perícias, acompanhe PV, PE e Sanidade e consulte rituais, origens e classes.",
  },
  "sistemas/fantasia-5e": {
    seoTitle: "Ficha de Fantasia medieval online | DiceNode",
    description:
      "Para jogar D&D 5ª edição no navegador: ficha com magias, ataques, descansos e resistências, guia de criação em sete etapas e catálogo aberto em português.",
  },
  "sistemas/sobrevivencia-zumbi": {
    seoTitle: "Ficha de Sobrevivência Zumbi online | DiceNode",
    description:
      "Ficha de RPG de zumbi no navegador: parada de d6 com Tensão e opção de forçar rolagem, suprimentos, laços, catálogo de armas e ferimentos.",
  },
  "sistemas/livre": {
    seoTitle: "Ficha de RPG Livre online para seu próprio sistema | DiceNode",
    description:
      "Monte a ficha do seu próprio sistema de RPG no navegador, com barras, números, botões de rolagem, itens e catálogo criado pelo mestre.",
  },
  sobre: {
    seoTitle: "Sobre o DiceNode: quem faz e por que ele existe",
    description:
      "O DiceNode é uma mesa virtual de RPG criada por Eduardo “LesteOFF” Souza, um mestre que queria mapas, fichas e pistas da campanha num lugar só.",
  },
};

export const systemPages: readonly SystemPage[] = [
  {
    slug: "ordem-paranormal",
    name: "Ordem Paranormal",
    pitch: "Para jogar investigação e terror",
    summary:
      "Agentes com PV, PE ou PD e Sanidade, rituais, importação do C.R.I.S. e Catálogo completo.",
    cover: "sistemas/ordem-paranormal-capa.webp",
    seoTitle: heads["sistemas/ordem-paranormal"].seoTitle,
    description: heads["sistemas/ordem-paranormal"].description,
    socialAlt: "Ficha de um agente aberta no celular",
    title: "Ficha de Ordem Paranormal online",
    edition: "1ª edição",
    intro:
      "Crie seu agente ou traga uma ficha pública do C.R.I.S. e use no celular durante a sessão, com vida, esforço e sanidade sempre à mão.",
    action: ["Entrar para criar ou importar uma ficha", "/#entrar"],
    hero: {
      film: [
        "ficha",
        780,
        1688,
        "Ficha de Ordem Paranormal no celular rolando uma perícia e um ataque crítico",
      ],
    },
    sections: [
      {
        name: "Crie o agente em cinco etapas",
        text: [
          "Você passa por Origem, Classe, Atributos, Perícias e Identidade, e a ficha vai sendo preenchida ao lado. Se faltar distribuir um ponto ou marcar uma perícia, o assistente avisa.",
        ],
        link: ["Ver o passo a passo da ficha", "/guias/ficha-ordem-paranormal"],
        photo: "ficha-atributos",
        alt: "Etapa de atributos do assistente de criação",
      },
      {
        name: "Compare as classes",
        text: [
          "Estes são os valores de um agente em NEX 5%. O assistente faz a soma quando você distribui os atributos.",
          "A trilha só é escolhida em NEX 10%, mas você já pode ler todas no Catálogo.",
        ],
        table: classTable,
      },
      {
        name: "Traga sua ficha do C.R.I.S.",
        text: [
          "Em Agentes, toque em Importar ficha e cole o link do agente. Ele precisa estar público, e só quem criou a ficha consegue mudar isso no C.R.I.S.",
          "A importação não é oficial, não tem vínculo com o C.R.I.S. e lê apenas os dados públicos. Confira atributos, perícias e inventário antes de jogar.",
        ],
        photo: "ficha-criar",
        alt: "Página Agentes, onde ficam os botões de criar agente e importar ficha",
      },
      {
        name: "Consulte as regras no Catálogo",
        text: [
          "O Catálogo reúne origens, classes, trilhas, poderes, patentes, armas, itens, melhorias, rituais e condições. Você pode filtrar rituais por elemento e círculo, ou armas por proficiência e categoria.",
          "O que você criar em Homebrew aparece na mesma busca.",
        ],
        photo: "catalogo",
        alt: "Catálogo de rituais com Amaldiçoar Arma aberto",
      },
      {
        name: "Role perícias e ataques na ficha",
        text: [
          "Toque em uma perícia e a ficha rola os d20 do atributo, separa o maior e soma o treinamento. Se o atributo for zero, ela rola dois dados e usa o menor. Em Atacar, o teste e o dano saem juntos.",
          "Depois da cena, Descansar pergunta se o agente dormiu ou relaxou e como era o lugar, e calcula o que ele recupera.",
        ],
        photo: "ficha-pericias",
        alt: "Lista de perícias de um agente com a quantidade de dados de cada uma",
      },
      {
        name: "Jogue com o grupo",
        text: [
          "Coloque o agente em uma campanha. O mestre prepara as cenas com mapa, tokens e névoa de guerra, e cada jogador acompanha no próprio aparelho.",
          "Se você prefere papel, a ficha também pode ser impressa.",
        ],
        link: ["Como usar névoa de guerra", "/guias/mapa-rpg-nevoa-de-guerra"],
        film: ["nevoa", 1440, 900, "O mestre revela o porão e a sala aparece para os jogadores"],
      },
    ],
    questions: [
      [
        "A ficha de Ordem Paranormal é gratuita?",
        "Sim. Você pode criar a conta, montar fichas e usar a mesa sem pagar.",
      ],
      [
        "Preciso instalar alguma coisa?",
        "Não. A ficha abre no navegador do celular, do tablet ou do computador.",
      ],
      [
        "Preciso de uma conta?",
        "Para a ficha, sim. Ela fica guardada na sua conta e abre em qualquer aparelho. A mesa rápida, com mapa e tokens, funciona sem conta.",
      ],
      [
        "Posso trazer uma ficha do C.R.I.S.?",
        "Sim, se ela estiver pública. Em Agentes, toque em Importar ficha, cole o link e confira os valores depois.",
      ],
      [
        "Quais classes e origens estão disponíveis?",
        "Combatente, Especialista e Ocultista, com suas trilhas, e dezenas de origens. O Catálogo mostra as perícias e o poder de cada uma.",
      ],
      [
        "Dá para usar rituais?",
        "Sim. O Catálogo tem mais de 80 rituais de Sangue, Morte, Conhecimento, Energia e Medo.",
      ],
      [
        "Posso criar minhas próprias origens, itens e rituais?",
        "Sim, em Homebrew. O que você cria aparece na busca do Catálogo da campanha.",
      ],
      [
        "O mestre consegue ver a minha ficha?",
        "Sim, quando o agente está na campanha dele. O mestre também pode editar a ficha.",
      ],
      [
        "Consigo imprimir a ficha?",
        "Sim. Abra o agente e escolha Imprimir. O navegador também deixa salvar em PDF.",
      ],
      [
        "O DiceNode substitui o livro de regras?",
        "Não. O site ajuda a montar e usar a ficha, mas as regras completas estão no livro.",
      ],
    ],
  },
  {
    slug: "fantasia-5e",
    name: "Fantasia medieval",
    pitch: "Para jogar D&D 5ª edição",
    summary:
      "Classes, espécies, 339 magias, 330 monstros no Catálogo e ficha com descansos e resistências.",
    cover: "sistemas/fantasia-5e-capa.webp",
    seoTitle: heads["sistemas/fantasia-5e"].seoTitle,
    description: heads["sistemas/fantasia-5e"].description,
    socialAlt: "Ficha de Fantasia medieval aberta no navegador",
    title: "Ficha de Fantasia medieval online",
    edition: "Para jogar D&D 5ª edição",
    intro:
      "Monte o personagem em sete etapas, role ataques e magias direto da ficha e consulte classes, espécies, armas e monstros no Catálogo.",
    action: ["Entrar para criar uma ficha", "/#entrar"],
    hero: {
      image: [
        "sistemas/fantasia-ficha-cel.webp",
        "Ficha de Fantasia medieval aberta no celular com pontos de vida, atributos e perícias",
      ],
    },
    sections: [
      {
        name: "Crie o personagem em sete etapas",
        text: [
          "O guia passa por Classe, Espécie, Antecedente, Atributos, Perícias, Equipamento e Identidade. Você pode usar os valores prontos (15, 14, 13, 12, 10 e 8), distribuir 27 pontos ou digitar o que rolou nos dados.",
          "Quem já sabe o que quer preencher pode abrir uma ficha em branco e editar cada campo na hora.",
        ],
        photo: "fantasia-guia",
        alt: "Guia de criação de Fantasia medieval com a escolha de classes",
      },
      {
        name: "Consulte o Catálogo aberto em português",
        text: [
          "O Catálogo traz 12 classes, 9 espécies, 4 antecedentes, 17 talentos, 339 magias, 38 armas, 375 itens, 15 condições e 330 monstros traduzidos das regras abertas.",
          "Você envia itens, armas e magias direto para a ficha, ou busca de dentro dela sem trocar de tela. Os monstros também entram no Bestiário em um clique.",
        ],
        photo: "fantasia-catalogo",
        alt: "Catálogo de Fantasia medieval mostrando magias e filtros",
      },
      {
        name: "Use a ficha no combate e nos descansos",
        text: [
          "A ficha calcula modificadores, salvaguardas, perícias com proficiência ou especialização e espaços de magia. Nos ataques, você marca vantagem ou desvantagem e rola crítico conforme a opção da campanha: dobrar os dados ou somar o valor máximo.",
          "O descanso curto rola dados de vida; o descanso longo recupera vida e espaços. Na mesa, resistências, imunidades, vulnerabilidades e condições entram na conta do dano e das rolagens.",
        ],
        photo: "fantasia-ficha",
        alt: "Ficha de Fantasia medieval no computador com atributos, ataques e magias",
      },
      {
        name: "Crie regras da campanha e leve para a mesa",
        text: [
          "Em Homebrew, o mestre cria armas, equipamentos, melhorias, talentos, magias, espécies, antecedentes, classes, subclasses e condições. Tudo aparece na busca do Catálogo da campanha e pode ser baixado ou importado em JSON.",
          "Na campanha, a ficha liga ao token no mapa, com névoa de guerra, iniciativa e impressão quando o grupo preferir papel.",
        ],
        link: ["Como usar névoa de guerra", "/guias/mapa-rpg-nevoa-de-guerra"],
        film: ["nevoa", 1440, 900, "O mestre revela o porão e a sala aparece para os jogadores"],
      },
    ],
    credit: {
      lines: [OPEN_RULES_CREDIT, OPEN_RULES_CHANGES],
      link: ["Ver créditos e licenças", "/creditos"],
    },
    questions: [
      [
        "A ficha de Fantasia medieval é gratuita?",
        "Sim. Criar conta, montar fichas, consultar o Catálogo e usar a mesa não tem custo.",
      ],
      [
        "Quais regras vêm prontas no Catálogo?",
        "São 12 classes, 9 espécies, 4 antecedentes, 17 talentos, 339 magias, 38 armas, 375 itens, 15 condições e 330 monstros das regras abertas traduzidas para português.",
      ],
      [
        "Dá para mudar a regra de acerto crítico na campanha?",
        "Sim. Nas opções da campanha, o mestre escolhe entre dobrar os dados de dano ou rolar os dados normais somando o valor máximo.",
      ],
      [
        "Como coloco monstros na mesa?",
        "No Catálogo, abra o monstro e mande para o Bestiário. Ele entra com vida, classe de armadura, ataques e resistências prontos para usar no mapa.",
      ],
      [
        "Posso criar minhas próprias classes, magias e itens?",
        "Sim, em Homebrew da campanha. Você também pode baixar ou importar fichas e homebrew em JSON.",
      ],
      [
        "Consigo imprimir a ficha?",
        "Sim. Abra a ficha e escolha Imprimir, ou salve em PDF pelo navegador.",
      ],
    ],
  },
  {
    slug: "sobrevivencia-zumbi",
    name: "Sobrevivência Zumbi",
    pitch: "Para jogar RPG de zumbi",
    summary:
      "Parada de d6 com Tensão e forçar rolagem, suprimentos, laços, armas e ferimentos no Catálogo.",
    cover: "sistemas/sobrevivencia-zumbi-capa.webp",
    seoTitle: heads["sistemas/sobrevivencia-zumbi"].seoTitle,
    description: heads["sistemas/sobrevivencia-zumbi"].description,
    socialAlt: "Ficha de Sobrevivência Zumbi aberta no navegador",
    title: "Ficha de Sobrevivência Zumbi online",
    edition: "Para jogar RPG de zumbi",
    intro:
      "Monte o sobrevivente passo a passo, role paradas de d6 com dados de Tensão, acompanhe suprimentos e laços e consulte armas e ferimentos no Catálogo.",
    action: ["Entrar para criar uma ficha", "/#entrar"],
    hero: {
      image: [
        "sistemas/zumbi-ficha-cel.webp",
        "Ficha de Sobrevivência Zumbi aberta no celular com vida, tensão, atributos e perícias",
      ],
    },
    sections: [
      {
        name: "Monte o sobrevivente em sete etapas",
        text: [
          "O guia passa por Arquétipo e Antecedente, Atributos, Perícias, Talento, Laços, Suprimentos e Identidade. A idade define quantos pontos vão para atributos e perícias.",
          "Os itens iniciais do antecedente já entram na mochila. Se preferir, você também pode abrir uma ficha em branco.",
        ],
        photo: "zumbi-guia",
        alt: "Guia de criação de Sobrevivência Zumbi com a escolha de arquétipo e idade",
      },
      {
        name: "Role paradas de d6 e decida se vai forçar",
        text: [
          "Toque em uma perícia ou arma para rolar atributo, perícia, bônus do equipamento e dados de Tensão. A ficha conta os 6 como sucessos e destaca os 1 nos dados de Tensão.",
          "Quando o teste falha, o botão Forçar refaz os dados sem sucesso. A campanha escolhe se insistir sobe a Tensão em 1 ou mantém o valor atual. Buscar apoio de um laço tira 1 de Tensão, e cada suprimento tem teste próprio de nível 0 a 6.",
        ],
        photo: "zumbi-ficha",
        alt: "Ficha de Sobrevivência Zumbi no computador com perícias, armas e suprimentos",
      },
      {
        name: "Consulte armas, talentos e ferimentos no Catálogo",
        text: [
          "O Catálogo reúne 8 arquétipos, 16 caminhos, 8 antecedentes, 20 talentos, 18 armas, 23 equipamentos, 8 condições e 18 ferimentos, prontos para enviar direto para a ficha.",
          "Em Homebrew, o mestre cria armas, equipamentos, melhorias, talentos, antecedentes, arquétipos, caminhos, condições e ferimentos da campanha, com importação e exportação em JSON.",
        ],
        photo: "zumbi-catalogo",
        alt: "Catálogo de Sobrevivência Zumbi com arma aberta",
      },
      {
        name: "Conduza a sobrevivência no mapa",
        text: [
          "Na mesa da campanha, os tokens acompanham Vida e Tensão da ficha. O painel de relógios traz o teste de ameaça do ambiente, e a névoa de guerra esconde cada sala até o grupo abrir a porta.",
          "Quando o grupo preferir papel, a ficha também pode ser impressa.",
        ],
        link: ["Como usar névoa de guerra", "/guias/mapa-rpg-nevoa-de-guerra"],
        film: ["nevoa", 1440, 900, "O mestre revela o porão e a sala aparece para os jogadores"],
      },
    ],
    credit: {
      lines: [
        "As regras de Sobrevivência Zumbi usam conteúdo aberto publicado sob licença própria.",
      ],
      link: ["Ler a licença do sistema Sobrevivência Zumbi", SURVIVAL_LICENSE_PATH],
    },
    questions: [
      [
        "Como funcionam as rolagens na ficha?",
        "Você rola uma parada de d6 somando atributo, perícia, bônus de arma ou item e seus dados de Tensão. Cada 6 conta como um sucesso.",
      ],
      [
        "O que muda a opção de regra da campanha?",
        "O mestre escolhe se forçar uma rolagem aumenta a Tensão em 1 ou se a Tensão continua igual.",
      ],
      [
        "Como acompanho comida, água e munição?",
        "A ficha traz suprimentos com nível de 0 a 6. Você pode rolar o teste de cada suprimento e editar a lista como o grupo combinar.",
      ],
      [
        "Dá para criar novos arquétipos, armas e ferimentos?",
        "Sim, em Homebrew da campanha. Tudo o que o mestre cria aparece na busca do Catálogo e pode ser enviado para a ficha.",
      ],
      [
        "Sobrevivência Zumbi tem magia?",
        "Não. O sistema foi montado para sobrevivência sem magia, com foco em equipamentos, talentos, laços e ferimentos.",
      ],
      [
        "Consigo imprimir ou baixar a ficha em JSON?",
        "Sim. A ficha pode ser impressa pelo navegador e baixada ou importada em JSON.",
      ],
    ],
  },
  {
    slug: "livre",
    name: "Livre",
    pitch: "Para jogar o seu próprio sistema",
    summary:
      "Barras, números, botões de rolagem e Catálogo próprio com os tipos que o mestre inventar.",
    cover: "sistemas/livre-capa.webp",
    seoTitle: heads["sistemas/livre"].seoTitle,
    description: heads["sistemas/livre"].description,
    socialAlt: "Ficha do sistema Livre aberta no navegador",
    title: "Ficha Livre para qualquer sistema de RPG",
    edition: "Para jogar o seu próprio sistema",
    intro:
      "Crie suas barras, seus números, seus botões de rolagem e o catálogo da sua campanha, sem regra pronta travando a mesa.",
    action: ["Entrar para criar uma ficha", "/#entrar"],
    hero: {
      image: [
        "sistemas/livre-ficha-cel.webp",
        "Ficha do sistema Livre aberta no celular com barras de Vida, Mana e Fôlego",
      ],
    },
    sections: [
      {
        name: "Comece por um modelo ou do zero",
        text: [
          "O guia traz três pontos de partida: Heróis, Investigação e Vazio. Você edita as barras, os números e as rolagens antes de criar a ficha, e muda qualquer campo depois.",
          "Nas opções da campanha, o mestre pode deixar um modelo já escolhido para todas as fichas novas ou perguntar toda vez.",
        ],
        photo: "livre-guia",
        alt: "Guia de criação do sistema Livre mostrando os modelos Heróis, Investigação e Vazio",
      },
      {
        name: "Monte barras, números, rolagens e itens",
        text: [
          "Crie quantas barras quiser, como Vida, Mana ou Fôlego, com valor temporário. Acrescente números soltos, botões com qualquer expressão de dados (como 1d20+5, 8d6 ou 1d100), itens com rolagens próprias, condições e notas.",
          "O sistema Livre guarda, mostra e rola exatamente o que você escreveu, sem contas automáticas escondidas.",
        ],
        photo: "livre-ficha",
        alt: "Ficha do sistema Livre no computador com barras, números, rolagens e itens",
      },
      {
        name: "Monte o Catálogo da sua campanha",
        text: [
          "O Catálogo do modo Livre nasce vazio e cresce com o que o mestre cria em Homebrew. Ao criar algo, você escolhe o nome do tipo, como Nave, Feitiço ou Carta, e esse tipo vira filtro na busca.",
          "Cada criação guarda texto, números e rolagens, entra direto na ficha do jogador e pode ser baixada ou importada em JSON.",
        ],
        photo: "livre-catalogo",
        alt: "Catálogo do sistema Livre exibindo uma criação própria da campanha",
      },
      {
        name: "Use na mesa com mapa, névoa e impressão",
        text: [
          "As barras da ficha aparecem no token do mapa. Na mesa, você aplica dano escrevendo o tipo que quiser, marca condições criadas pela campanha e imprime a ficha quando jogar no papel.",
        ],
        link: ["Como usar névoa de guerra", "/guias/mapa-rpg-nevoa-de-guerra"],
        film: ["nevoa", 1440, 900, "O mestre revela o porão e a sala aparece para os jogadores"],
      },
    ],
    questions: [
      [
        "O sistema Livre faz contas automáticas de atributos?",
        "Não. Ele guarda suas barras, números e rolagens e rola os dados que você escreve, sem impor fórmulas prontas.",
      ],
      [
        "Quais modelos vêm prontos no guia?",
        "Heróis (Vida, Energia, Defesa, Nível e rolagens com d20 e d8), Investigação (Vida, Calma, números percentuais e d100) e Vazio (só uma barra de Vida para montar do zero).",
      ],
      [
        "Por que o Catálogo do Livre começa vazio?",
        "Porque nesse modo quem cria o conteúdo é o mestre. Tudo o que você cadastrar em Homebrew aparece no Catálogo da campanha e pode ser enviado para as fichas.",
      ],
      [
        "Dá para baixar e importar fichas e criações em JSON?",
        "Sim. Tanto as fichas quanto o homebrew do sistema Livre podem ser baixados em JSON e importados com instruções prontas.",
      ],
      [
        "Consigo imprimir a ficha?",
        "Sim. Abra a ficha e escolha Imprimir, ou salve em PDF pelo navegador.",
      ],
    ],
  },
];

export const system: SystemPage = systemPages[0]!;

export const pathFor = (page: Guide | SystemPage) =>
  ("steps" in page ? "/guias/" : "/sistemas/") + page.slug;
