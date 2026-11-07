---
name: DiceNode
description: Mesa virtual para RPG; o caso aberto sobre um tampo grafite, com o mapa de plotagem preso na pasta.
colors:
  desk: "#232427"
  desk-raised: "#2c2d31"
  desk-glow: "#36383d"
  desk-deep: "#151618"
  desk-line: "#ffffff14"
  folder: "#3a2f22"
  folder-edge: "#4c3d2b"
  manila: "#d6c194"
  manila-text: "#c9b58b"
  manila-muted: "#a8956f"
  manila-line: "#6b5a40"
  paper: "#e8e2d4"
  paper-rule: "#9cb4cf55"
  ink: "#1c1915"
  ink-soft: "#5b5244"
  ink-hover: "#36312a"
  paper-field: "#f5f1e7"
  paper-field-focus: "#fffdf7"
  paper-edge: "#b9b09c"
  stamp: "#c0312a"
  stamp-light: "#f2d6cf"
  stamp-bright: "#f08a80"
  stamp-ink: "#8f1f19"
  board: "#121a1d"
  board-edge: "#0d1416"
  rule: "#6f8793"
  chalk: "#e9e3cf"
  chalk-dim: "#a9a593"
  wax-red: "#e06a52"
typography:
  sheet-title:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.02em"
  numeral:
    fontFamily: "Saira Stencil One, Libre Franklin Variable, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0"
  card-name:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.35
  data:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "26px"
  label:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.04em"
  card-head:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.12em"
rounded:
  none: "0px"
  tool: "3px"
  tab: "6px"
spacing:
  card-line: "26px"
  gap-sm: "8px"
  gap-md: "16px"
  gutter: "22px"
components:
  button-plain:
    backgroundColor: "transparent"
    textColor: "{colors.manila}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "34px"
  button-plain-hover:
    backgroundColor: "{colors.desk-raised}"
  button-live:
    backgroundColor: "transparent"
    textColor: "{colors.stamp-light}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "34px"
  button-live-on-air:
    backgroundColor: "{colors.stamp}"
    textColor: "#ffffff"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "42px"
  button-ink-hover:
    backgroundColor: "{colors.ink-hover}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "42px"
  text-field:
    backgroundColor: "{colors.paper-field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "40px"
  text-field-focus:
    backgroundColor: "{colors.paper-field-focus}"
  auth-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "26px 32px 18px"
  scene-tab:
    backgroundColor: "{colors.folder}"
    textColor: "{colors.manila-text}"
    typography: "{typography.label}"
    rounded: "{rounded.tab}"
    padding: "9px 15px 8px"
  scene-tab-active:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
    padding: "9px 15px 12px"
  tool:
    backgroundColor: "{colors.desk-raised}"
    textColor: "{colors.manila-muted}"
    rounded: "{rounded.tool}"
    size: "46px"
  tool-pressed:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
  paper-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "14px 16px 12px"
  tooltip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.card-head}"
    padding: "5px 9px"
---

# Design System: DiceNode

## Overview

**Creative North Star: "O Dossiê de Caso Aberto"**

A mesa é um caso aberto sobre uma mesa de tampo grafite. Em volta fica o tampo grafite (desk); as cenas são abas de pasta manila; o mapa é uma prancheta de plotagem escura presa dentro da pasta, com réguas, grade fina e marcas de lápis de cera; as fichas e listas são cartões de papel pautado escritos à máquina. Tudo que o mestre toca tem um objeto físico de escritório por trás, e o sistema recusa o editor genérico de painéis cinza flutuando sobre um canvas preto.

A densidade é de instrumento de trabalho: barra superior de 54px, trilho de ferramentas de 70px, coluna de cartões de 310px e o resto inteiro para a prancheta. Cantos retos ou quase retos, profundidade por material (tampo, pasta, papel) e sombra longa e difusa, não por brilho ou vidro. A única cor que grita é o vermelho de carimbo, e ela tem um único significado: no ar.

Tema escuro é compromisso de marca (PRODUCT.md), não preferência: o escuro aqui é um grafite neutro, e o calor vem da pasta manila e do papel. Idioma da interface: pt-BR.

**Key Characteristics:**

- Tampo grafite ao redor, pasta manila como moldura e aba, papel pautado para leitura, prancheta azul-ardósia para o mapa.
- Três vozes tipográficas com papéis fixos: máquina de escrever (UI e dados), estêncil (numerais), Franklin (corpo e nomes).
- Vermelho de carimbo reservado a "no ar"; vermelho de cera reservado à ameaça no mapa.
- Um único momento animado de autoria: pôr uma cena no ar.

## Colors

Paleta de materiais: grafite, pasta, papel, tinta, prancheta e giz, com dois vermelhos de papéis disjuntos.

### Primary

- **Vermelho de Carimbo** (stamp, com stamp-light, stamp-bright e stamp-ink): significa exclusivamente "no ar", o que os jogadores veem agora. Aparece na barra de 3px sob a aba da cena ao vivo e na marca "no ar" dentro dela (stamp-ink sobre a aba manila ativa, stamp-bright sobre aba inativa), no selo "No ar · os jogadores veem esta cena" no canto da prancheta e no botão "Pôr no ar" (contorno; preenchido quando a cena ativa já está no ar).

### Secondary

- **Manila** (manila, manila-text, manila-muted, manila-line): a pasta. Moldura da prancheta, aba ativa, ferramenta pressionada, título do caso, anel de foco (2px) e `accent-color`. Os tons -text e -muted são texto sobre o grafite; -line é contorno e tracejado.

### Tertiary

- **Giz** (chalk, chalk-dim): marca clara sobre a prancheta: agentes, portas fechadas, seleção tracejada, títulos do estado vazio. chalk-dim é o giz apagado: rótulos de token, portas abertas, borda da névoa.
- **Cera Vermelha** (wax-red): a tinta do inimigo e da ameaça no mapa. Distinta do carimbo, mais clara e mais alaranjada; nunca sai da prancheta.

### Neutral

- **Grafite** (desk, desk-raised, desk-glow, desk-deep, desk-line): o fundo do app em gradiente radial liso (glow → desk → deep), sem textura; desk-raised para ferramentas e o monitor; desk-line (branco 8%) para filetes.
- **Pasta Escura** (folder, folder-edge): abas de cena inativas.
- **Papel e Tinta** (paper, paper-rule, ink, ink-soft): cartões pautados com tinta quase preta; paper também é a cor de texto padrão sobre o grafite. ink-soft para meta e itens riscados.
- **Papel de Campo** (paper-field, paper-field-focus, paper-edge, ink-hover): os materiais de formulário sobre o papel. paper-field é o miolo do campo, um tom mais claro que o papel; paper-field-focus clareia o campo em foco; paper-edge é o contorno do campo e o filete do divisor "ou"; ink-hover é o hover do botão de tinta.
- **Prancheta** (board, board-edge, rule): o mapa. board-edge é o fundo atrás do SVG e da tela do monitor; rule é a tinta das réguas e a cor padrão da grade.

### Named Rules

**The Stamp Means On-Air Rule.** O vermelho de carimbo marca só o que os jogadores estão vendo agora: aba ao vivo, selo da prancheta, botão de pôr no ar. Nunca decoração, nunca título, nunca marcador de vez atual, nunca erro genérico. Teste: se o elemento continuaria vermelho com a cena fora do ar, está errado.

**The Two Reds Rule.** Cera (wax-red) é ameaça no mapa; carimbo (stamp) é estado de transmissão. Um não substitui o outro.

**The Ink on Paper Rule.** Sobre o papel, os controles são de tinta, não de manila: botões ink e outline, links sublinhados em ink e anel de foco ink (2px). Manila continua sendo o foco e o controle sobre o grafite.

**The Canvas Palette Rule.** As cores da prancheta vivem em `canvasTheme.ts` (prancheta, réguas, giz, névoa, contorno de legibilidade) para que o futuro palco em Konva reutilize os mesmos valores; não espalhe hex de canvas pelos componentes.

## Typography

**Display/Numeral Font:** Saira Stencil One (com Libre Franklin Variable)
**Body Font:** Libre Franklin Variable (com Libre Franklin, system-ui)
**Label/Mono Font:** Courier Prime 400/700 (com Courier New)

Todas auto-hospedadas via @fontsource em `main.tsx`; nenhuma fonte de sistema faz papel de display.

**Character:** a máquina de escrever fala pela interface, o estêncil numera o arquivo e a Franklin assina os nomes. A combinação lê como um processo datilografado, não como um painel de software.

### Hierarchy

- **Sheet Title** (Franklin 800, 26px, 1.2, 0.02em): a marca DiceNode como h1 da ficha larga de entrada, com "Node" em ink-soft. Nas fichas estreitas a marca é um link de 15px e o título da página usa Card Name (22px).
- **Numeral** (Saira Stencil One 400, 14–15px na UI, 28 unidades no mapa, 22px no título do estado vazio): números de cena, números de token, pontuações de iniciativa.
- **Card Name** (Franklin 800, 22px, 1.2, -0.01em): nome da coisa de que o cartão trata (ex.: o token selecionado).
- **Body** (Franklin 500, 14px, 1.35): corpo padrão e marca DiceNode (800, 15px).
- **Data** (Courier Prime 400, 13–14px, linha de 26px): linhas da ficha e da ordem de ação, alinhadas à pauta do cartão; números tabulares. Na ficha de acesso o texto do produto usa Courier 400 15px na mesma pauta de 26px, com até 64ch.
- **Label** (Courier Prime 700, 11–13px, 0.04–0.14em, MAIÚSCULAS): botões, abas, cabeçalhos de cartão, selo "no ar", título do caso.

### Named Rules

**The Three Voices Rule.** Courier Prime para rótulos, dados e botões; Saira Stencil One só para numerais; Libre Franklin para corpo e nomes. Não troque os papéis.

**The Name Is the Heading Rule.** Quando um cartão é sobre algo nomeado, o nome é o título; o rótulo genérico ("Ficha do token") vira `aria-label`, não um sobretítulo acima do nome.

## Layout

Grade de app em tela cheia (`100dvh`): colunas `70px | 1fr | 310px`, linhas `54px | 1fr`, áreas top / rail / stage / side. A pasta da prancheta ocupa o centro inteiro com margem lateral de 18px; a faixa de abas tem 46px, e trilho e coluna lateral começam 46px abaixo do topo para alinhar com o corpo da pasta. Respiro horizontal de 22px nas bordas; espaçamentos recorrentes 4/8/16px; cartões em pauta de 26px.

- **≤1180px:** colunas `60px | 1fr | 270px`, o nome da campanha some, ferramentas de 42px.
- **≤760px:** uma coluna: topo (52px), prancheta com proporção fixa, cartões, e o trilho vira barra inferior rolável sobre desk-deep. Rótulos de botão viram ícone, "Nova cena" vira só o "+", o rótulo "exemplo · não salva" quebra em duas linhas mas permanece.
- **Ficha de acesso (telas de entrada e conta):** a ficha fica centrada no tampo (`100dvh`, padding 40px 16px), 460px de largura, ou 880px na entrada. Na entrada o corpo divide em duas metades iguais com picote vertical entre elas (gap 32px); a ≤720px as metades empilham, conta primeiro, e o picote vira horizontal. A ≤560px o padding lateral da ficha cai de 32px para 20px. Ritmo de formulário 16px; pilha de botões 10px.
- A prancheta usa container queries: rótulos menores aparecem a partir de 820px de largura; o selo "no ar" encolhe e perde o detalhe abaixo de 600px.

## Elevation & Depth

Profundidade por material empilhado: grafite no fundo, pasta e papel por cima, com sombras pretas longas e difusas como objetos sobre a mesa. Nada de vidro, brilho ou sombra colorida. Ferramentas e monitor são planos (desk-raised com filete desk-line).

### Shadow Vocabulary

- **Pasta** (`box-shadow: 0 24px 60px #000000c0`): só a pasta manila da prancheta.
- **Cartão** (`box-shadow: 0 10px 30px #00000090`): cartões de papel e a ficha de acesso.
- **Tooltip** (`box-shadow: 0 6px 18px #00000080`): papelzinho flutuante.

### Named Rules

**The Objects on a Desk Rule.** Sombra só para papel e pasta que repousam sobre o tampo; controles da interface não flutuam.

## Shapes

Cantos retos por padrão: botões, cartões, selo e tooltip têm raio 0. Duas exceções com motivo físico: abas de pasta (6px só nos cantos superiores; a pasta tem 6px exceto no canto superior esquerdo, onde a aba encosta) e ferramentas (3px). Círculos só para tokens e para o ponto de 7px do "no ar". Tracejado significa estado provisório ou oculto: botão desabilitado, "Nova cena", rótulo de exemplo, token oculto, borda da névoa, seleção. A exceção é o picote: tracejado manila-line de 2px que divide a ficha em partes destacáveis, com recortes semicirculares reais de 11px nas duas bordas (máscara, não desenho por cima).

## Components

### Buttons

Etiquetas datilografadas, tensas e retas.

- **Shape:** retângulo sem raio, altura mínima 34px, padding 0 12px, ícone de 16px com gap de 8px.
- **Plain:** texto manila sobre transparente, contorno manila-line; hover em desk-raised com contorno manila-muted. Desabilitado (`aria-disabled`): texto manila-muted e contorno tracejado.
- **Live:** contorno stamp com texto stamp-light; hover preenche stamp a 35%. Quando a cena ativa já está no ar, vira o carimbo cheio (stamp, texto branco, ponto branco de 7px) e lê "No ar".
- **Ink:** sobre o papel, tinta cheia (ink) com texto paper, 42px de altura, padding 0 16px, centralizado; hover em ink-hover. É a ação principal de uma ficha; quando duas ações principais têm o mesmo peso, as duas são ink e de largura total.
- **Outline:** contorno ink com texto ink sobre o papel, mesmas medidas do ink; hover com ink a 6%. Ações secundárias como os provedores Google e Discord.
- **Ink e Outline desabilitados:** opacidade 0.6 e cursor de progresso (envio em andamento). Foco em ink.
- **Links como botão:** `buttonClass(tone)` aplica as mesmas classes a um `<a>` ou `Link`; não recrie o estilo.
- **Transição:** cor, fundo e contorno em 180ms ease-out.

### Navigation (abas de cena)

Abas de pasta sobre a prancheta. Inativa: folder com borda folder-edge e texto manila-text; ativa: manila com tinta ink e 4px a mais de altura embaixo, fundindo-se à pasta. O número da cena vai em estêncil. A cena ao vivo leva a barra stamp de 3px na base e a marca "• no ar". "Nova cena" é uma aba fantasma tracejada.

### Tool Rail

Botões quadrados de 46px (42px e 40px nos breakpoints) em desk-raised, ícone de 22px em manila-muted, atalho de teclado em Courier 9px no canto. Pressionado: manila cheio com ícone ink.

### Cards / Containers (cartão de papel)

- **Corner Style:** reto.
- **Background:** paper com pauta paper-rule a cada 26px, começando a 40px do topo.
- **Head:** Courier 700 11px em maiúsculas com filete ink de 2px embaixo; meta à direita em ink-soft. Com nome, o título vira Card Name.
- **Shadow Strategy:** sombra de cartão.
- **Internal Padding:** 14px 16px 12px.
- **Medidores:** barras de 7px em ink sobre trilho preto a ~9%, sem raio.

### Inputs / Fields

Campo rotulado sobre Base UI Field, para uso sobre o papel.

- **Rótulo:** Courier 700 11px, 0.12em, maiúsculas, ink-soft, 5px acima do campo.
- **Style:** miolo paper-field, contorno paper-edge de 1px com filete ink de 2px na base, sem raio, 40px de altura, texto Courier 400 15px em ink.
- **Focus:** o miolo clareia para paper-field-focus e o anel de foco é ink (2px, offset 1px).
- **Dica:** Courier 400 12px em ink-soft.

### Ficha de acesso

A ficha de arquivo das telas de entrada e de conta: papel liso sobre o tampo com sombra de cartão, sem animação de entrada. Cabeçalho com a marca, título opcional (Card Name) e um lede datilografado nas pautas de 26px; picote com recortes; corpo com o formulário.

- **Links no texto:** Courier 700 13px em ink, sublinhado de 1px com offset de 3px; 2px no hover.
- **Divisor "ou":** rótulo Courier 700 11px em ink-soft entre dois filetes paper-edge.
- **Mensagem:** caixa neutra de tinta (ink a 5% de fundo, contorno ink a 25%), Courier 700 13px, ícone de 18px: CircleAlert para erro (`role="alert"`), MailCheck para aviso (`role="status"`).
- **Convite:** a frase do convite no lede leva um filete ink de 1px à esquerda e peso 700.

### Player Monitor ("Jogadores veem")

Moldura desk-raised com a tela dos jogadores dentro de uma borda manila de 4px; renderiza a mesma cena com audience "players". Legenda com número em estêncil e nome da cena.

### Board (prancheta)

SVG com réguas (letras e números em rule sobre board-edge), grade, planta, tokens, marcas de cera (filtro de deslocamento), névoa e, por último, tokens ocultos. Tokens: disco tokenFill com anel e iniciais na cor do token, número em estêncil com contorno de legibilidade, barra de PV na cor do token. Oculto: anel tracejado e opacidade 0.8.

### Named Rules

**The Hidden Above the Veil Rule.** Na visão do mestre a névoa é um véu (fogMaster a 0.78) com borda tracejada e o rótulo "NÉVOA · OCULTO AOS JOGADORES", e os tokens ocultos são desenhados acima dela para continuarem legíveis. Na visão dos jogadores a névoa é opaca (fogPlayers) e tokens ocultos não são renderizados de forma alguma.

**The One Authored Moment Rule.** Só pôr no ar tem coreografia: a barra da aba entra em scaleX a partir da esquerda, o selo da prancheta entra com clip-path da esquerda para a direita, e a tela do monitor passa de opacidade 0.2 e desfoque de 3px para nítida. Estado usa 180ms, momento usa 320ms, sempre `cubic-bezier(0.16, 1, 0.3, 1)`; `prefers-reduced-motion` reduz tudo a 1ms.

**The Neutral Error Rule.** Erros de formulário são caixas neutras de tinta com ícone; nunca vermelho de carimbo, que significa só "no ar".

**The Honest Example Rule.** Dados de demonstração levam o rótulo tracejado "exemplo · não salva" na barra superior em todos os tamanhos de tela.

## Do's and Don'ts

### Do:

- **Do** reservar stamp e suas variações para o estado "no ar" (aba ao vivo, selo da prancheta, botão de pôr no ar).
- **Do** usar wax-red para inimigos e ameaças no mapa, e chalk para agentes e marcas neutras.
- **Do** escrever rótulos, dados e botões em Courier Prime; numerais em Saira Stencil One; corpo e nomes em Libre Franklin.
- **Do** usar o nome como título do cartão quando o cartão é sobre algo nomeado.
- **Do** alinhar linhas de dados à pauta de 26px do cartão de papel.
- **Do** buscar cores do canvas em `canvasTheme.ts`.
- **Do** manter o rótulo "exemplo · não salva" visível em qualquer tela que mostre dados de demonstração.
- **Do** usar controles de tinta (ink, outline, foco ink) sobre o papel e manila sobre o grafite.
- **Do** usar `buttonClass` para estilizar links como botões.
- **Do** dar o mesmo peso (ink, largura total) a duas ações principais que o produto trata como equivalentes.
- **Do** usar 180ms para estado e 320ms para o momento, com ease-out `cubic-bezier(0.16, 1, 0.3, 1)`, e respeitar reduced-motion.

### Don't:

- **Don't** usar o vermelho de carimbo como decoração, cor de título, marcador de vez atual ou destaque de seleção.
- **Don't** colocar um rótulo-sobretítulo acima do nome de um cartão.
- **Don't** criar tema claro nem voltar ao fundo de madeira ou marrom (rejeitado pelo usuário); o tampo é grafite e o calor fica na pasta e no papel.
- **Don't** arredondar botões, cartões ou selos; só abas de pasta (6px) e ferramentas (3px) têm raio.
- **Don't** pintar erro de formulário de vermelho; a mensagem é a caixa neutra de tinta.
- **Don't** renderizar tokens ocultos na visão dos jogadores.
- **Don't** adicionar outro momento animado além de pôr no ar.
- **Don't** usar logotipos ou identidade visual oficial de Ordem Paranormal / Ordo Realitas.
