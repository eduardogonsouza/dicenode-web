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
  on-stamp: "#ffffff"
  board: "#121a1d"
  board-edge: "#0d1416"
  shade-faint: "#00000018"
  rule: "#6f8793"
  chalk: "#e9e3cf"
  chalk-dim: "#a9a593"
  wax-red: "#e06a52"
  carbon: "#2f4a5c"
  element-sangue: "#e0374a"
  element-morte: "#8d8d8d"
  element-conhecimento: "#e9ad4f"
  element-energia: "#7b4fe0"
  element-medo: "#3aa76d"
typography:
  display:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "clamp(38px, 4.4vw, 64px)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "clamp(28px, 3vw, 40px)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  wordmark:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 800
    lineHeight: 1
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
  page-title:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  record-name:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: "26px"
  sheet-name:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.15
  numeral-big:
    fontFamily: "Saira Stencil One, Libre Franklin Variable, sans-serif"
    fontSize: "40px"
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.35
  lede:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  prose:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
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
  entry-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "26px"
    width: "380px"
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
  app-bar:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.manila-text}"
    padding: "0 24px"
    height: "60px"
  nav-link:
    backgroundColor: "transparent"
    textColor: "{colors.manila-text}"
    typography: "{typography.label}"
    padding: "20px 0 18px"
  nav-link-current:
    textColor: "{colors.manila}"
  drawer-well:
    backgroundColor: "{colors.desk-deep}"
    rounded: "{rounded.tab}"
    padding: "18px 18px 22px"
  folder-ear:
    backgroundColor: "{colors.folder}"
    textColor: "{colors.manila-text}"
    typography: "{typography.record-name}"
    rounded: "{rounded.tab}"
    padding: "11px 20px 9px"
  folder-ear-open:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
  paper-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "26px"
  dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "26px"
    width: "460px"
  notice:
    backgroundColor: "transparent"
    textColor: "{colors.manila-text}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  segmented-tab:
    backgroundColor: "transparent"
    textColor: "{colors.manila}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "8px 13px"
  segmented-tab-current:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
  creature-pin:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "7px 7px 6px"
    width: "116px"
  book-page:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "24px 28px 26px"
  roll-readout:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.numeral-big}"
    rounded: "{rounded.none}"
  agent-band:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
    typography: "{typography.sheet-name}"
    rounded: "{rounded.none}"
    padding: "16px 22px"
  vital-button:
    backgroundColor: "{colors.paper-field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "34px"
  vital-button-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  wizard-step:
    backgroundColor: "{colors.folder}"
    textColor: "{colors.manila-text}"
    typography: "{typography.label}"
    rounded: "{rounded.tab}"
    padding: "9px 15px 8px"
  wizard-step-current:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
  list-entry-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  save-status:
    backgroundColor: "transparent"
    textColor: "{colors.manila-muted}"
    rounded: "{rounded.none}"
    padding: "2px 6px"
  save-status-action:
    backgroundColor: "transparent"
    textColor: "{colors.manila}"
    rounded: "{rounded.none}"
    padding: "2px 6px"
  save-status-action-hover:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
  conflict-banner:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "14px 18px"
    width: "600px"
  panel-ink-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "26px"
  panel-ink-button-hover:
    backgroundColor: "{colors.ink-hover}"
  figure-box:
    backgroundColor: "{colors.paper-field}"
    textColor: "{colors.ink}"
    typography: "{typography.numeral-big}"
    rounded: "{rounded.none}"
    padding: "4px 2px 6px"
  source-tag:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.none}"
    padding: "0 4px"
  scene-tag:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.tab}"
    padding: "10px 16px 9px"
  hand-ear:
    backgroundColor: "{colors.folder}"
    textColor: "{colors.manila-text}"
    rounded: "{rounded.tab}"
    padding: "18px 10px"
  hand-ear-open:
    backgroundColor: "{colors.manila}"
    textColor: "{colors.ink}"
  hand-slot:
    backgroundColor: "{colors.board-edge}"
    width: "320px"
  turn-ruler:
    backgroundColor: "{colors.board-edge}"
    textColor: "{colors.chalk}"
    height: "56px"
---

# Design System: DiceNode

## Overview

**Creative North Star: "O Dossiê de Caso Aberto"**

A mesa é um caso aberto sobre uma mesa de tampo grafite. Em volta fica o tampo grafite (desk); o mapa é uma prancheta de plotagem escura que ocupa a tela inteira, com réguas, grade fina e marcas de lápis de cera; as fichas e listas são cartões de papel pautado escritos à máquina. Tudo que o mestre toca tem um objeto físico de escritório por trás, e o sistema recusa o editor genérico de painéis cinza flutuando sobre um canvas preto.

A densidade do editor é de instrumento de trabalho, e a prancheta é a tela inteira: a barra superior de 54px, a bandeja de ferramentas, as abas de cena (de pasta manila, penduradas na barra), a bandeja de painéis à direita, os painéis abertos e a tira de opções da ferramenta flutuam sobre o mapa, e todo painel fecha para o mapa ficar inteiro. Cantos retos ou quase retos, profundidade por material (tampo, pasta, papel) e sombra longa e difusa, não por brilho ou vidro. A única cor que grita é o vermelho de carimbo, e ela tem um único significado: no ar. A área logada (campanhas, arquivo, fichas, catálogo, lixeira, configurações, convite) é o arquivo em volta da mesa: um mural de cortiça de 252px preso à esquerda (navegação "mural de recados", em teste a pedido do dono: seis post-its quadrados de 104px escritos à mão em Kalam, cada um com cor, ícone e inclinação próprios; o da página atual endireita, cresce 10% e ganha um alfinete vermelho; a conta, a mesa rápida e Sair ficam numa faixa desk-deep no pé do mural; o mural começa recolhido num trilho de 76px (só o selo, os post-its de 46px com ícone e os botões de ícone, com o nome numa etiqueta de papel escrita à mão no hover e no foco), e "Abrir o mural"/"Recolher o mural" no pé alterna, guardado no navegador em `dicenode:mural-recolhido`; no celular o mural vira uma faixa no topo com o selo no lugar do logo e, quando os recados passam da largura, embaixo dos recados aparece um trilho de rolagem de 3px (fundo escuro translúcido, polegar manila com a largura da parte visível e a posição da rolagem), só quando há recados escondidos; abaixo de 390px, Mesa rápida e Sair ficam só com o ícone: recolhido, uma linha só com o selo, os seis post-its com ícone (38px, encolhendo até 28px em telas estreitas para caberem todos) e o botão de abrir; aberto, a mesa rápida, Sair e o botão de recolher na primeira linha e os recados rolando de lado embaixo) e uma coluna de até 1040px (1440px nas telas de trabalho), com as campanhas como pastas numa gaveta de fichário, as criaturas como retratos presos num mural ao lado do livro aberto, a ficha do agente como cartões de papel arrumados no tampo e o resto em folhas pautadas sobre o tampo.

Tema escuro é compromisso de marca (PRODUCT.md), não preferência: o escuro aqui é um grafite neutro, e o calor vem da pasta manila e do papel. Idioma da interface: pt-BR.

**Key Characteristics:**

- Prancheta azul-ardósia de ponta a ponta no editor, grafite nas bandejas e no tampo da área logada, pasta manila nas abas, papel pautado para leitura.
- Três vozes tipográficas com papéis fixos: máquina de escrever (UI e dados), estêncil (numerais), Franklin (corpo e nomes).
- Vermelho de carimbo reservado a "no ar"; vermelho de cera reservado à ameaça no mapa.
- O selo de arquivo (anel duplo com d20) como marca, desenhado em traço, nunca preenchido.
- Um único momento animado de autoria por superfície: pôr uma cena no ar no editor; a mesa viva no fundo da entrada; puxar a pasta na gaveta de campanhas; a página da criatura aberta ao lado do mural no arquivo; o resultado da rolagem na ficha do agente; o giz da régua de turno na tela dos jogadores.

## Colors

Paleta de materiais: grafite, pasta, papel, tinta, prancheta e giz, com dois vermelhos de papéis disjuntos.

### Primary

- **Vermelho de Carimbo** (stamp, com stamp-light, stamp-bright e stamp-ink): significa exclusivamente "no ar", o que os jogadores veem agora. Aparece na barra de 3px sob a aba da cena ao vivo e na marca "no ar" dentro dela (stamp-ink sobre a aba manila ativa, stamp-bright sobre aba inativa) e no botão "Pôr no ar" (contorno; preenchido quando a cena ativa já está no ar). Na área logada nada está no ar, e o carimbo não aparece, inclusive no Arquivo, nas Fichas e no Catálogo.

### Secondary

- **Manila** (manila, manila-text, manila-muted, manila-line): a pasta. Aba ativa, ferramenta pressionada, título do caso, o selo e o "Node" do logo sobre o grafite, âncoras e seta de rolagem da entrada, anel de foco (2px) e `accent-color`. Os tons -text e -muted são texto sobre o grafite; -line é contorno e tracejado.

### Tertiary

- **Giz** (chalk, chalk-dim): marca clara sobre a prancheta: agentes, portas fechadas, seleção tracejada, títulos do estado vazio. chalk-dim é o giz apagado: rótulos de token, portas abertas, borda da névoa.
- **Cera Vermelha** (wax-red): a tinta do inimigo e da ameaça no mapa. Distinta do carimbo, mais clara e mais alaranjada; nunca sai da prancheta.
- **Cores de Elemento** (element-sangue, element-morte, element-conhecimento, element-energia, element-medo): os cinco elementos de Ordem Paranormal (não existe "Real"), definidos em `features/ordem/skills.ts` (`elements`, `elementColor`), não em `tokens.css`. Marcam só o elemento: a bolinha de 9px e o rótulo do grupo no mural do arquivo, o anel do retrato (giz quando a criatura não tem elemento) e o rótulo do ritual na ficha do agente. Bolinha e anel usam a cor pura; o texto do rótulo recebe a cor por `--element` e mistura 50% em oklab com paper sobre o grafite e com ink sobre o papel, porque a cor pura não passa de 4,5:1 (Energia dá 2,3:1 no grafite, Conhecimento 1,5:1 no papel).

### Neutral

- **Grafite** (desk, desk-raised, desk-glow, desk-deep, desk-line): o fundo do app em gradiente radial liso (glow → desk → deep), sem textura, fixo e pintado no `:root` sobre desk-deep, para cobrir a tela inteira em páginas longas; páginas e shells não pintam o próprio tampo chapado, exceto a entrada; desk-deep é também o rebaixo da gaveta de campanhas e, a 72%, o fundo atrás de um diálogo; desk é também o quadrado dos ícones, o `theme-color` e o fundo do manifesto; desk-deep é a sombra que escurece a mesa viva da entrada; desk-raised para ferramentas, o monitor e a moldura de tela; desk-line (branco 8%) para filetes.
- **Pasta Escura** (folder, folder-edge): abas de cena inativas.
- **Papel e Tinta** (paper, paper-rule, ink, ink-soft): cartões pautados com tinta quase preta; paper também é a cor de texto padrão sobre o grafite e a palavra do logo sobre o grafite. paper-rule é a pauta de 26px (`--paper-ruling`). ink-soft para meta, itens riscados e o "Node" do logo sobre o papel.
- **Papel de Campo** (paper-field, paper-field-focus, paper-edge, ink-hover): os materiais de formulário sobre o papel. paper-field é o miolo do campo, um tom mais claro que o papel; paper-field-focus clareia o campo em foco; paper-edge é o contorno do campo e o filete do divisor "ou"; ink-hover é o hover do botão de tinta.
- **Prancheta** (board, board-edge, rule): o mapa. board-edge é o fundo atrás do SVG e da tela do monitor; rule é a tinta das réguas e a cor padrão da grade.

### Named Rules

**The Stamp Means On-Air Rule.** O vermelho de carimbo marca só o que os jogadores estão vendo agora: aba ao vivo e botão de pôr no ar. A prancheta do editor não leva selo: o usuário pediu o mapa limpo. Nunca decoração, nunca título, nunca marcador de vez atual, nunca erro genérico. Teste: se o elemento continuaria vermelho com a cena fora do ar, está errado.

**The Two Reds Rule.** Cera (wax-red) é ameaça no mapa; carimbo (stamp) é estado de transmissão. Um não substitui o outro.

**The Ink Destroys Rule.** Ações destrutivas (remover membro, cancelar convite, apagar de vez, apagar a conta) são tinta, nunca vermelho, e passam por um `ConfirmDialog`: confirmar em ink, cancelar em outline. A conta só é apagada depois de o e-mail digitado conferir.

**The Ink on Paper Rule.** Sobre o papel, os controles são de tinta, não de manila: botões ink e outline, links sublinhados em ink e anel de foco ink (2px). Manila continua sendo o foco e o controle sobre o grafite.

**The Canvas Palette Rule.** As cores da prancheta vivem em `canvasTheme.ts` (prancheta, réguas, giz, névoa, contorno de legibilidade) e o palco é SVG: os mesmos valores servem à prancheta do editor, ao monitor dos jogadores e às figuras da entrada; não espalhe hex de canvas pelos componentes.

**The Stronger Ink Rule.** Com `prefers-contrast: more` (em `base.css`), os tons apagados viram os cheios: manila-muted e manila-line passam a manila-text, ink-soft a ink, chalk-dim a chalk, paper-edge a ink, e desk-line sobe para paper a 30%. Em cores forçadas, os estados marcados só por fundo (pressionado, ligado, escolhido, aberto, atual) ganham contorno `Highlight` de 2px e o select volta à seta nativa.

**The Element Marks Only Rule.** A cor de um elemento só marca o elemento (e, por ele, os rituais): bolinha, rótulo do grupo, anel do retrato, rótulo do ritual. Nunca fundo, botão, título, estado ou seleção. element-sangue é um elemento, não o carimbo nem a cera.

## Typography

**Display Font:** Libre Franklin Variable 800 (com Libre Franklin, system-ui)
**Numeral Font:** Saira Stencil One (com Libre Franklin Variable)
**Body Font:** Libre Franklin Variable (com Libre Franklin, system-ui)
**Label/Mono Font:** Courier Prime 400/700 (com Courier New)

Todas auto-hospedadas via @fontsource em `main.tsx`; nenhuma fonte de sistema faz papel de display.

**Character:** a máquina de escrever fala pela interface, o estêncil numera o arquivo e a Franklin assina os nomes. A combinação lê como um processo datilografado, não como um painel de software.

### Hierarchy

- **Display** (Franklin 800, clamp(38px, 4.4vw, 64px), 1.04, -0.02em, `text-wrap: balance`): só o título da entrada, em paper sobre a mesa escurecida.
- **Headline** (Franklin 800, clamp(28px, 3vw, 40px), 1.1, -0.015em): títulos das seções da entrada. O cartão de fechamento usa Franklin 800 30px na altura de duas pautas (52px).
- **Wordmark** (Franklin 800, 15px, 1, 0.02em): o "DiceNode" do logo; o tamanho vem do contexto (18px na barra da entrada, 15px na ficha, na barra do editor e no rodapé).
- **Numeral** (Saira Stencil One 400, 14–15px na UI, 28 unidades no mapa, 22px no título do estado vazio): números de cena, números de token, pontuações de iniciativa, VD no mural (12px), contagem do grupo (13px), "NEX x%" no catálogo (14px), totais de perícia (16px).
- **Numeral grande** (Saira Stencil One 400, linha 1): os números que uma ficha existe para mostrar: dado da rolagem (18px), campos de estatística da criatura (22px), total da rolagem (34px), NEX no cartão da lista e "pontos sobrando" (30px), atributos (36px), NEX na faixa do agente (38px; 30px no celular), vitais (40px, com o máximo a 20px em ink-soft).
- **Page Title** (Franklin 800, 34px, 1.1, -0.015em): título de página da área logada ("Campanhas", "Lixeira", "Configurações"), em paper sobre o tampo, com uma ação opcional à direita.
- **Sheet Name** (Franklin 800, 30px, 1.15): o nome na página da criatura, na faixa do agente (24px no celular) e na página de leitura do catálogo. O nome da criatura e o do agente são campos sem caixa, com filete de 2px na base só no hover (paper-edge ou manila-line) e no foco (ink).
- **Card Name** (Franklin 800, 22px, 1.2, -0.01em): nome da coisa de que o cartão trata (ex.: o token selecionado), o título da ficha de acesso, os títulos de formulário ("Entrar", "Mesa rápida"), o título de diálogo, o nome da mesa dentro da pasta e o título de folha vazia (nesses, linha de 26px para cair na pauta). O nome no cartão da lista de fichas cai para 20px e o nome lido no assistente sobe para 24px; esses 20, 24 e 30px são intencionais, não desvio da escala.
- **Record Name** (Franklin 800, 18px, linha de 26px): nome de campanha na aba da gaveta (linha 1.25) e no convite, nome de registro na folha; em linhas de lista cai para 15px.
- **Body** (Franklin 500, 14px, 1.35): corpo padrão da interface do editor.
- **Lede** (Courier Prime 400, 17px, 1.6; 15px a ≤1100px; até 52ch): as linhas datilografadas sob o título da entrada.
- **Prose** (Courier Prime 400, 16px, 1.65; até 52ch): texto corrido das seções da entrada. A leitura do catálogo usa Courier 15px na pauta de 26px, até 68ch, com `white-space: pre-line` para os marcadores do livro virarem quebras com "•"; o lede da entrada é o mesmo em 700.
- **Data** (Courier Prime 400, 13–14px, linha de 26px): linhas da ficha e da ordem de ação, alinhadas à pauta do cartão; números tabulares. Texto corrido sobre papel pautado (14px/26px; 15px/26px no cartão de fechamento) usa a mesma pauta.
- **Label** (Courier Prime 700, 11–13px, 0.04–0.14em, MAIÚSCULAS): botões, abas, links da barra do app (12px, 0.1em), cabeçalhos de cartão, títulos de seção da folha (11px, 0.12em, sobre filete ink de 2px), papel do membro, selo "no ar", título do caso.

### Named Rules

**The Three Voices Rule.** Courier Prime para rótulos, dados, botões e texto corrido datilografado; Saira Stencil One só para numerais; Libre Franklin para títulos, nomes, a marca e o corpo da interface do editor. Não troque os papéis.

**The Name Is the Heading Rule.** Quando um cartão é sobre algo nomeado, o nome é o título; o rótulo genérico ("Ficha do token") vira `aria-label`, não um sobretítulo acima do nome.

**The Eleven Pixel Floor Rule.** Nenhum texto da interface fica abaixo de 11px, nem atalho de teclado nem etiqueta.

**The Ruled Text Rule.** A pauta só vai onde o texto anda em linhas de 26px e cada bloco começa num múltiplo de 26px do topo do papel (padding e espaços de 26px, títulos de 24px + filete de 2px, nomes grandes em 52px). Folha de controles fica lisa.

Títulos (`h1`–`h3`) quebram com `text-wrap: balance` e parágrafos com `text-wrap: pretty`, numa regra de especificidade zero em `base.css`.

## Layout

Editor em tela cheia (`100dvh`, sem rolagem): a prancheta cobre a janela inteira e o resto flutua sobre ela em camadas, com respiro de 12px das bordas (`--edge`). A barra superior (54px, desk-deep a 90%) atravessa o topo; a bandeja de ferramentas fica à esquerda logo abaixo dela; as abas de cena penduram da barra entre as duas bandejas; à direita fica a bandeja de painéis, espelho da de ferramentas (Ficha, Dossiê só nas mesas da nuvem, Biblioteca, Cena, Camadas, Ordem de ação, Dados, Áudio, Jogadores veem), e os painéis abertos empilham numa coluna de 300px ao lado dela, com rolagem própria; vários podem ficar abertos, e quais estão abertos fica guardado no navegador; entre os painéis o mapa continua clicável; a tira de opções da ferramenta fica embaixo, à esquerda. A faixa de conflito de uma mesa na nuvem fica logo abaixo da barra, centrada sobre o mapa no espaço entre a bandeja de ferramentas e a coluna de painéis (`--banner-room`, calculado de `--rail-space`, `--tray-space` e `--dock-card-width`), até 600px; no celular ocupa a largura entre as bordas (`--edge`). A vista inicial enquadra o mundo no espaço que essas peças deixam livre e se reenquadra quando a coluna de painéis aparece ou some, até o mestre aproximar ou arrastar a vista (`0` volta ao enquadramento). O editor isola a própria pilha de camadas (`isolation: isolate`), para menus, dicas e diálogos, que abrem fora dele, ficarem sempre por cima. Espaçamentos recorrentes 4/8/16px; cartões em pauta de 26px.

- **≤1180px:** painéis de 270px, o nome da campanha some, ferramentas de 42px.
- **≤760px:** a prancheta continua em tela cheia; a bandeja de ferramentas vira uma barra inferior em que as 8 ferramentas dividem a largura (até 46px cada, 44px de altura, sem rolagem), a tira de opções sobe para cima dela, a bandeja de painéis encolhe para botões de 34px e os painéis começam fechados. Rótulos de botão viram ícone, "Nova cena" e "Mesa" viram só o ícone, a barra aperta o gap para 6px e a marca mostra só o selo de 26px (`LogoMark`), sem a palavra. Os nomes de cena nas abas cortam com reticências em 22ch, com o nome inteiro no `title`. A prancheta vazia limita o texto a 44ch e, no celular, recua da bandeja de painéis (`--tray-space`). O estado de gravação só aparece quando pede algo, com rótulo curto ("enviar", "enviando…", "tentar de novo"); "salva na nuvem" e o conflito somem da barra (o conflito já tem a faixa). Com a faixa de conflito aberta, a coluna de painéis some (`data-blocked` no shell) para nenhum cartão ficar cortado por baixo dela.
- **Ficha de acesso (telas de conta):** a ficha estreita fica centrada no tampo (`100dvh`, padding 40px 16px), 460px de largura. A ≤560px o padding lateral cai de 32px para 20px. Ritmo de formulário 16px; pilha de botões e par de provedores com 10px.
- **Toque (`pointer: coarse`):** em telas de toque todo controle tem pelo menos 44×44px. Uma regra `:where` de especificidade zero em `base.css` vale para botões (menos os switches), links, selects, `summary`, `[role=button]` e campos de texto; os módulos que fixam altura mínima usam `var(--control-height, <altura de mouse>)`, que vira 44px no toque. Sliders ganham controle de 44px e polegar de 22px; os atributos da ficha passam a 3 por linha para os botões − e + caberem. Campos de texto, selects e textareas sobem para 16px no toque (o iPhone dá zoom em campo menor), e só os campos grandes de propósito mantêm o tamanho: nome do agente, nome e estatísticas da criatura no arquivo, campo da paleta. Dicas de teclado somem no toque: as letras de atalho na bandeja de ferramentas e, na prancheta vazia, a linha "T coloca um token…" vira "O mapa entra pelo painel Cena. Tokens, névoa e traços ficam na barra de baixo." Com mouse nada disso muda.
- **Entrada (/):** primeira tela de `100svh` com a mesa viva sangrando em tela cheia por baixo, esmaecida por máscara entre 52% e 66% da largura no desktop (a borda da névoa some no tampo em vez de cortar reto; a ≤1100px sem máscara); barra superior de 72px (padding 0 32px, gap 44px) com o logo e âncoras das seções, sobre um degradê desk-deep → transparente. Grade `1fr | 380px` (gap 48px, padding 96px 32px 44px): título, lede e seta de rolagem no canto inferior esquerdo (até 640px), painel de papel centrado à direita. Em telas baixas (≤860px de altura, >1100px de largura) o painel aperta o padding para 16px 24px e o gap para 10px. A ≤1100px as âncoras somem, a mesa ocupa 88svh com sombra vertical, o título desce para o fundo dela e o painel empilha logo abaixo, centrado, até 460px.
- **Seções da entrada:** duas colunas `5fr | 7fr` (gap 64px), máximo 1200px, padding vertical de 88px, alternando o lado do texto; a ≤960px uma coluna com padding 72px 16px; a ≤600px pares de figuras, cartões e botões viram uma coluna. Fechamento em cartão de papel de até 720px; rodapé de até 1200px com filete desk-line no topo. Âncoras rolam suave (`scroll-behavior: smooth`, `auto` com reduced-motion).
- **Área logada:** barra fixa no topo (sticky) de 60px (padding 0 24px, gap 36px; links com gap 26px) e coluna de conteúdo de até 1040px centrada (padding 40px 24px 96px); cabeçalho de página com 28px abaixo. Folhas e diálogos andam na pauta: gap e padding de 26px, 13px entre blocos menores. Dentro da pasta aberta, Membros e Convites ficam em duas colunas (gap 26px 36px). A ≤760px a barra quebra em duas linhas (logo e conta em cima, links embaixo com rolagem horizontal), o nome da conta some, o conteúdo cai para padding 28px 16px 72px, as seções da pasta empilham e a folha aperta o padding para 20px.
- **Telas de trabalho** (rotas com `handle: { wide: true }`): Arquivo, lista de fichas, ficha do agente e Catálogo alargam a coluna para 1440px (`.main[data-wide]`, padding de topo 28px); o assistente de criação continua em 1040px.
- **Arquivo:** duas colunas `minmax(0, 1.25fr) | minmax(400px, 1fr)` (gap 28px): o mural à esquerda e a página à direita presa na rolagem (sticky a 76px, altura máxima `100dvh − 96px`, rolagem própria). No desktop sem seleção abre a primeira criatura; o marcador tracejado só aparece com o arquivo vazio. A ≤1000px uma coluna: o mural primeiro, e a página o substitui com "← Mural". A ≤560px a página aperta o padding para 18px 16px 22px, as estatísticas caem para duas colunas e o retrato do mural para 100px. Objetos usam o mesmo arranjo.
- **Fichas:** a lista é uma grade `auto-fill, minmax(260px, 1fr)` de cartões. A ficha do agente põe a faixa do agente em cima e, embaixo, três zonas (estado | perícias | abas, ver "Ficha do agente") que caem para duas e depois uma coluna pelo container; a ≤900px a faixa quebra em duas colunas, a ≤600px em uma. Com uma rolagem aberta, a página reserva 88px embaixo para a tira não cobrir nenhuma linha. O assistente põe lista e leitura lado a lado (`minmax(220px, 300px) | 1fr`), uma coluna a ≤900px.
- **Catálogo:** índice `minmax(220px, 300px)` preso na rolagem (sticky a 76px, rolagem própria) e a página de leitura ao lado; uma coluna a ≤800px.
- **Tela dos jogadores** (`/mesa/:id/jogadores` e a segunda janela da mesa rápida): tela cheia fixa, sem barra nem ferramentas, numa grade `1fr | auto` por `1fr | auto`. A prancheta ocupa o resto; a régua de turno (56px) fica embaixo dela e só existe em combate; a ficha de mão (320px, board-edge, rolagem própria com padding 14px) ocupa a coluna da direita de cima a baixo e só existe quando aberta. Fechada, a orelha fica presa à borda direita do mapa, no meio da altura; aberta, pendura do lado de fora da ficha, a 14px do topo. A aba da cena pendura do topo a 18px da esquerda (10px no celular). Em tela retrato (largura menor que a altura) o enquadramento recorta a vista do mestre na largura, mantém a altura e centra no token da vez (ou no do próprio jogador), sem sair da vista original. A ficha de mão sempre rola dentro da própria coluna. A ≤760px uma coluna: aberta, a ficha de mão vira uma folha de baixo que divide a tela com o mapa (mapa 2fr em cima, ficha 3fr embaixo, filete rule no topo), o mapa encolhe e reenquadra em vez de ficar coberto, a régua de turno some enquanto ela está aberta (a ordem já está na ficha), e a orelha vira uma aba horizontal no alto dela, a 16px da direita, com cantos de 6px em cima; as marcas da régua apertam (gap 5px, padding lateral 8px).
- A prancheta usa container queries: rótulos menores aparecem a partir de 820px de largura; o selo "no ar" encolhe e perde o detalhe abaixo de 600px.

## Elevation & Depth

Profundidade por material empilhado: grafite no fundo, pasta e papel por cima, com sombras pretas longas e difusas como objetos sobre a mesa. Nada de vidro, brilho ou sombra colorida. Ferramentas e monitor são planos (desk-raised com filete desk-line).

### Shadow Vocabulary

Cada sombra é um token em `tokens.css` (`--shadow-*`).

- **Pasta** (`box-shadow: 0 24px 60px #000000c0`): as pastas de figura e a moldura de tela da entrada.
- **Cartão** (`box-shadow: 0 10px 30px #00000090`): cartões de papel, a ficha de acesso, o painel de entrada e o cartão de fechamento.
- **Tooltip** (`box-shadow: 0 6px 18px #00000080`): papelzinho flutuante.
- **Retrato** (`box-shadow: 0 10px 20px #00000099`; hover `0 16px 28px #000000b0`): os retratos presos no mural do arquivo, que endireitam e sobem 3px no hover.
- **Gaveta** (`box-shadow: inset 0 3px 14px #00000080`): o rebaixo da gaveta de campanhas, o único afundamento do sistema.
- **Pasta puxada** (`filter: drop-shadow(0 20px 36px #000000a0)`): só a pasta aberta (ou a pasta em branco de nova campanha) na gaveta; drop-shadow porque a silhueta é aba + pasta.

Diálogos são papel com sombra de cartão sobre um véu desk-deep a 72%. Todo diálogo tem um X de 36px no canto (14px do topo e da direita, hover paper-field, foco de tinta); ele vem depois do conteúdo no DOM para o foco inicial cair no primeiro campo, e o título reserva 44px à direita para não correr por baixo dele.

### Named Rules

**The Objects on a Desk Rule.** Sombra só para papel e pasta que repousam sobre o tampo; controles da interface não flutuam. Na gaveta, só a pasta puxada projeta sombra.

## Shapes

Cantos retos por padrão: botões, cartões, selo e tooltip têm raio 0. Exceções com motivo físico: abas de cena (6px só nos cantos inferiores, porque penduram da barra superior), ferramentas (3px), a gaveta de campanhas e suas abas e pastas (6px; a borda da pasta tem 6px só no canto superior direito, retos no celular), a moldura de tela que representa o monitor dos jogadores (6px) e o quadrado grafite dos ícones do app (12 de 64 no favicon; o ícone da Apple é quadrado cheio e o sistema arredonda). Círculos só para tokens (inclusive os anéis dos retratos do arquivo, que são o token), o ponto de 7px do "no ar", a bolinha de 9px do elemento e os anéis do selo. Os retratos do mural pendem em ângulos alternados (de −1.2° a 1.2°) e endireitam no hover e quando abertos; nada mais se inclina. Tracejado significa estado provisório ou oculto: botão desabilitado (exceto Desfazer e Refazer na barra do editor, que desabilitados perdem o contorno e ficam só em manila-muted, para não somar um terceiro tracejado ao lado da etiqueta de gravação), "Nova cena" e "Nova campanha", rótulo de exemplo, aviso sobre o tampo, a caixa do link recém-criado, o estado de gravação da ficha do agente (contorno cheio quando há problema), o marcador do arquivo vazio, token oculto, borda da névoa, seleção. A exceção é o picote: tracejado manila-line de 2px que divide a ficha em partes destacáveis, com recortes semicirculares reais de 11px nas duas bordas (máscara, não desenho por cima).

## Components

### Componentes reutilizáveis (`src/components/`)

Cada padrão de interface existe uma vez só. Tela nova usa estes componentes; não recria a cópia local.

- **`PageHeader`** (+ `PageTitle`, no mesmo arquivo): título de página (Page Title) com `<title>` "Título · DiceNode" na aba do navegador, um espaço para abas e busca e as ações à direita. Margem de 24px embaixo. `PageTitle` sozinho dá o título da aba em telas sem cabeçalho (mesa, ficha, tela dos jogadores, ficha de acesso).
- **`PageTabs`:** a escolha segmentada sobre o tampo (abas do Catálogo e do Arquivo), por link com `aria-current`.
- **`Cabinet`** (+ `CabinetDrawer`, `CabinetTrigger`): o gaveteiro de fichas, a escolha de parte no celular (≤760px). O gatilho é uma frente de gaveta grafite com a plaquinha de papel (ícone e nome em Courier caixa-alta 11px, moldura manila-line), a contagem em estêncil e "Trocar"/"Partes" com o ícone de grade; abre um diálogo com as gavetas em duas colunas num fundo desk-deep afundado, cada uma com plaquinha, contagem no canto e puxador manila; a atual sai 3px para fora, em manila com puxador ink. No Catálogo substitui as `PageTabs`.
- **Ficha do agente no celular (≤760px):** em cima de tudo, "← Todas as fichas" e "Para a lixeira" como dois botões de contorno com ícone, um em cada canto (abaixo de 390px viram "Fichas" e "Lixeira"), e logo abaixo a faixa do agente compacta em três linhas (retrato de 60px ao lado do nome em 22px e da classe; NEX em estêncil 24px e o estado de gravação; Patente, Campanha e Jogador numa linha sob um filete manila-line), visível em todas as partes. Embaixo, uma parte por vez, trocada por uma barra fixa no pé da tela (desk-deep, 58px mais a área segura, sombra para cima): Status (atributos, vitais, condições e defesas), Perícias, Combate, Habilidades e Mais, cada botão com ícone de 21px sobre o nome em Courier caixa-alta 9,5px, manila-muted; o atual fica manila com filete de 3px em cima. Mais lista Rituais, Inventário e Descrição como sanfona (`details`): faixas de papel de 54px com ícone, nome em Franklin 800 16px e chevron, manila quando abertas, e o conteúdo abre logo abaixo, sem trocar de tela. A ficha abre em Status; a rolagem de dados sobe para cima da barra. Na tabela de perícias, o seletor de Treino e o campo Outros têm o valor centralizado (seta própria do seletor, 8px, à direita). No celular o retrato e o token têm o mesmo tamanho (60px) e o aviso "usa o retrato" some (o contorno tracejado já diz). A linha do NEX fica embaixo do retrato, com o estado de gravação à direita. Os atributos são o próprio número em estêncil, editável ao tocar, com um traço tracejado embaixo; o foco acende o fundo de papel.
- **`SplitView`:** lista + detalhe. `layout="index"` (`minmax(220px, 300px) | 1fr`, a lista presa) ou `"wall"` (`1.25fr | minmax(400px, 1fr)`, o detalhe preso). A coluna presa fica sticky sob a barra e vai até o fim da tela (`100dvh - var(--shell-bar) - 40px`), com rolagem própria. Abaixo de 860px de largura disponível (container query) vira uma coluna: com `open` troca entre lista e detalhe e mostra o link "← volta" em manila; sem `open` empilha, com a lista limitada a `min(50dvh, 420px)`. `pinned={false}` (assistente) troca a altura de tela por `min(60dvh, 440px)`.
- **`IndexList`:** a lista de escolha (só o Catálogo usa): cada linha tem o nome em Franklin 700 16px e, embaixo, o detalhe que a tela passar (`getDetail`) em Franklin 500 14px ink-soft, com filete paper-rule; a atual em ink cheio com texto paper. A busca fica fora dela, com quem a usa. ↑ ↓ Home End andam pela lista e a escolhida rola para a vista. Modo link (`getHref`, `aria-current`) ou escolha (`onSelect`, `radiogroup`). `paper` põe a lista num cartão de papel liso.
- **`SearchField`:** campo de busca com × para limpar e Esc. Tom `paper` (material de campo) ou `desk` (desk-deep com base manila-line de 2px, sobre o tampo).
- **`Notice`:** a caixa tracejada manila-line com texto manila-text sobre o tampo, com `role` de status ou alerta e "Tentar de novo" (`onRetry`) e outras ações.
- **`EmptyState`:** a folha vazia: papel pautado com sombra de cartão, título em Card Name, texto e ação; numa coluna flex, cresce até o fim dela.
- **`TextButton`** (`textButtonClass` para links): o link-botão Courier 700 13px sublinhado, 2px no hover, em ink sobre o papel ou manila sobre o tampo.
- **`IconButton`:** botão só de ícone (28px, ícone 15px, hover paper-field), sempre com `label`, que vira `aria-label` e dica.
- **`NumberField`:** número em texto com `inputMode`, algarismos tabulares e alinhado à direita. Guarda o texto enquanto se digita (apagar não vira 0), aceita vírgula, ↑ ↓ somam o passo, Enter confirma, Esc desfaz a digitação. Por padrão grava ao sair do campo (um passo de desfazer); `live` grava a cada número válido dentro dos limites; ao sair, prende nos limites ou volta ao valor anterior. Com `stepLabel` (escolhido pelo usuário, M3) ganha − e + de tinta dos lados (30px, 44px no toque; "Baixar …" e "Subir …"), que gravam na hora, e o número fica centrado em 7ch. Vale para o homebrew, "Patente e limites" e o custo dos filtros do Catálogo; vitais, atributos, tabelas de perícias e os painéis da mesa ficam só com o campo.
- **`Stepper`:** − e + de tinta (30px, 44px no toque), desabilitados em paper-edge, com o valor entre eles. Só no NEX da ficha; todo outro número é `NumberField`.
- **Acrescentar** (escolhido pelo usuário, J1 e K2): todo botão que põe coisa nova numa lista é `Button tone="ink"` com `IconPlus` e diz "Criar …" (Criar criatura, Criar objeto, Criar ataque, Criar agente, Criar campanha, Criar <tipo>). Pegar do livro ou da coleção vem ao lado em contorno ("Arma do livro", "Condição do livro", "Trazer da coleção"). Anotar um valor não é acrescentar: "Anotar resistência", "Temporários". Ficam com desenho próprio a orelha "Criar campanha" da gaveta, o "+" das abas de cena e "Criar homebrew" (contorno) no Catálogo comum.
- **Janelas:** no meio da tela só para confirmar e para perguntas curtas (convite, jogar ou mestrar, atalhos, guardar na conta, "Trazer…"); criar e editar o que a ficha guarda abre no próprio cartão, sempre em 460px; a gaveta lateral (`side`) para escolher do livro e para os filtros do Catálogo; `wide` (680px) só para ver uma imagem grande.
- **`TextField`:** o campo rotulado; `optional` acrescenta "(opcional)" ao rótulo, senha ganha o olho de mostrar/ocultar e o erro do campo aparece embaixo dele.
- **Material de campo** (`components/components.module.scss`, `fieldPaperField`, escolhido pelo usuário, B1): texto Franklin 500 15px/1.5 em ink, miolo paper-field, sem contorno dos lados, só a base ink de 2px; o foco clareia o miolo (só `background-color`, para não apagar a seta das listas) com anel ink. Todo campo sobre o papel compõe esta classe e só define o tamanho, inclusive na entrada, nas configurações, na busca e nos painéis da mesa. Ficam fora só os títulos editáveis (nome da criatura no Arquivo, nome no homebrew) e o chip de atributo da tabela de perícias.
- **`Select`** (`components/FormControls.tsx`): a única lista suspensa. Recebe `options` (`{value, label}`); um valor que não está na lista aparece como primeira opção. 40px de altura; `compact` deixa 30px (painéis da mesa, ficha de mão, membros). A seta e a lista aberta vêm da regra global do `base.scss`. O ESLint o trata como `select` (`jsx-a11y.components`).
- **Dica e erro** (`sheetMuted` e `sheetError` em `components.module.scss`, escolhidos pelo usuário, F2): dica em Franklin 500 15px/1.5 ink-soft (até 64ch); erro em Franklin 700 15px ink com um quadradinho de tinta "!" de 18px à frente (escondido do leitor de tela). Valem em todo o papel: ficha, Arquivo, homebrew, painéis da mesa, tela dos jogadores, `TextField` e `ConfirmDialog`. Não crie outra classe de dica ou erro.
- **`PickMany`** (`components/FormControls.tsx`, escolhido pelo usuário, A1): a única escolha de várias opções. Cartões de tocar em grade (`auto-fill`, mínimo 112px, 6px entre eles), papel de campo com contorno ink, nome em Franklin 800 14px e, embaixo, um detalhe opcional em Courier caixa-alta 10px; marcado em ink cheio; `muted` em ink-soft com contorno paper-edge; desabilitado tracejado. Recebe `chosen` e `onToggle`. Vale para homebrew, filtros do Catálogo, perícias do assistente e proficiências aprendidas. Escolha de uma opção só continua no `Choice` (escolhido pelo usuário, G1).
- **`SearchPick`** (`components/SearchPick.tsx`, escolhido pelo usuário, C3 e I3): a busca para escolher uma coisa de uma lista (Partir do livro, Trazer da coleção, Trazer uma habilidade). `SearchField`, filtro opcional no `Choice` (`has(item, valor)`, grupos podem se sobrepor) e a lista com rolagem própria: cada linha tem o nome em Franklin 700 16px e o detalhe embaixo em Franklin 500 14px ink-soft, separadas por filete paper-rule. Tocar abre a leitura logo abaixo da linha (fundo paper-field, texto Franklin 15px e o botão de pegar), e a linha aberta fica em ink cheio; tocar de novo fecha. ↑ ↓ Home End andam entre as linhas. A gaveta do catálogo da ficha (`CatalogDrawer`) continua com o cartão inteiro.
- **`Tags`** (`components/Tags.tsx`, escolhido pelo usuário, D3): a única etiqueta. Plaquinha de campo: Franklin 600 14px ink sobre paper-field, com a base ink de 2px; a que a pessoa pôs à mão e pode tirar tem a base tracejada e um × de 24px ("Tirar …" ou o verbo do lugar, como "Esquecer …"). `Tag` é a mesma plaquinha avulsa, ao lado de um nome ("Só nesta mesa"). Vale para as perícias da origem e da classe no assistente, as proficiências da ficha e as condições do token na mesa.
- **`toastUndo(mensagem, desfazer)`:** o aviso com "Desfazer" sublinhado à direita, para o que se apaga na mesa.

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
- **Hover só com mouse:** toda regra `:hover` fica dentro de `@media (hover: hover)`, para o toque não deixar o estado preso. O que só aparece no hover (a lixeira do ladrilho da biblioteca) fica sempre visível em tela de toque.
- **Pressionar:** uma regra só em `base.css`, de especificidade zero, baixa botões e links HTML para opacidade 0.75 enquanto pressionados (desabilitados não); as marcas do mapa (`g` do SVG) ficam fora, para o token não clarear durante o arrasto.

### Logo (selo de arquivo)

Um selo de arquivo em traço (`currentColor`, sem preenchimento, juntas arredondadas, viewBox 64): anel externo, anel interno tracejado e um d20 desenhado como hexágono com triângulo dentro. A variante compacta tira o anel tracejado e engrossa os traços (anel 4, hexágono 3.6, triângulo 3.4, contra 3 / 2.6 / 2.6) para ler em tamanho de favicon.

- **Composição:** selo (1.75em da palavra) + "Dice" "Node" em Wordmark, gap 0.45em, alinhados ao centro.
- **Tom desk** (padrão, sobre o grafite): palavra paper, "Node" e selo manila.
- **Tom paper** (sobre o papel): palavra e selo ink, "Node" ink-soft.
- **Usos:** barra da entrada (18px), ficha de acesso (15px, tom paper, link para /), barra do editor (15px, link para /, anel de foco manila de 2px a 4px; no celular só o selo) e rodapé da entrada (15px).
- **Ícones e compartilhamento:** o favicon SVG é o selo compacto manila sobre o quadrado grafite arredondado; os PNGs (32, apple-touch, 192, 512, maskable 512) e a imagem de compartilhamento (1200×630) são renderizados a partir de SVG/HTML de autoria, com a proveniência embutida. `theme-color` e o fundo do manifesto são desk.

### App Shell (barra do app)

A barra da área logada: logo (link para as campanhas), links Campanhas / Arquivo / Fichas / Catálogo / Lixeira / Configurações em Label manila-text, e à direita "Mesa rápida" (botão plain), o nome da conta (Courier 13px manila-muted, reticências a 220px) e "Sair" (plain). Fundo desk opaco (o conteúdo não aparece por baixo ao rolar) com filete desk-line embaixo. O link da página atual fica manila com sublinhado manila de 2px na base da barra; hover só clareia a cor. O título de página (Page Title) leva a ação principal à direita, como "Nova campanha".

**Campanha aberta no mural.** A campanha em uso vem do endereço (`/campanhas/:id`, `/campanhas/:id/membros` ou `?campanha=<id>`) e o navegador lembra a última em `dicenode:campanha-aberta`; ela fecha em `/campanhas`, em "Fechar campanha" ou quando some de `GET /campaigns`. Com ela aberta, o post-it Campanhas dá lugar a um post-it manila largo (as duas colunas, 72px, inclinado −1°) com "campanha aberta" em Courier 11px ink-soft e o nome em Kalam 16px; tocar abre um menu de papel (Courier 14px/34px, item realçado em ink) com "Trocar para <campanha>", "Todas as campanhas" e "Fechar campanha". Embaixo vêm as partes dela como post-its: Mesa (amarelo), Agentes (verde), Bestiário (rosa, só para quem mestra a campanha), Homebrew (lilás, leva ao Catálogo com `fonte=homebrew`) e Membros (areia); depois um filete tracejado paper a 35% sem título e Catálogo (com a campanha), Lixeira e Configurações. O post-it marcado segue a rota (`currentNote`): Homebrew no Catálogo com `fonte=homebrew`, Catálogo sem ele. Recolhido, o post-it largo vira um de 46px com as iniciais da campanha em Kalam (`initialsOf`) e o nome na etiqueta; no celular ele tem 150px e o tracejado some.

### Gaveta de campanhas

As campanhas são pastas num fichário: um rebaixo desk-deep a 75% (raio 6px, sombra de gaveta) com as pastas empilhadas a 4px.

- **Aba:** cada campanha é uma orelha saliente (até 560px) com número de caso em estêncil 15px, nome em Record Name e resumo datilografado (Courier 12px manila-muted: mesa e última mudança), sobre uma borda de pasta de 12px em largura total. As orelhas escalonam por índice (0 / 18% / 36%; 0 / 6% / 12% no celular).
- **Estados:** fechada em folder com borda folder-edge; hover em folder-edge. A aba é um link para a página da campanha (`/campanhas/:id`); a pasta não abre mais no lugar.
- **Criar campanha:** uma aba fantasma tracejada (Label manila-muted, contorno manila-line) fecha a gaveta e se abre ali mesmo numa pasta em branco com o formulário; criar campanha não usa diálogo.
- **Carregando:** três abas folder a 60% de opacidade.

### Página da campanha

`/campanhas/:id` (o post-it Mesa). Page Title com o nome, a descrição como dica e, à direita, Editar e Mover para a lixeira (mestre) ou Sair da campanha (membro que não criou), em botões plain. Embaixo, uma folha pautada (até 1040px) com duas seções:

- **Mesa:** a prévia na prancheta (16:5, grade de 26px em rule a 22%, contorno board-edge, 26px até o nome). O mestre vê a cena dos jogadores do retrato salvo em `SceneCanvas` (`audience="players"`, `cover`, sem ponteiro); o jogador vê só a grade, porque a API entrega o retrato só ao mestre e o mapa pode esconder coisas. Depois o bloco de título da mesa: nome em Card Name, "Abrir a mesa" (ink) + Renomear e Mover mesa para a lixeira (links) para o mestre, "Entrar na mesa" (ink, tela dos jogadores) para o jogador.
- **Grupo:** os agentes da campanha na moldura de retrato do mural do arquivo (iniciais, nome e "NEX n%"), cada um levando à ficha; para o mestre, "Convidar" (link com ícone) leva a Membros.

`/campanhas/:id/membros` (o post-it Membros) é uma folha com Membros e, para o mestre, Convites.

### Folha pautada

O papel da área logada (`sheet*` em `components.module.scss`): paper com `--paper-ruling`, padding e gap de 26px. Títulos de seção em Label sobre filete ink de 2px; linhas de lista com altura mínima de 52px, nome em Franklin 800 15px e meta em Courier ink-soft, ações empurradas para a direita (convites: quem e "vale até" em duas linhas); papel do membro em Label ink-soft, trocado num select nativo do mesmo material do campo (32px). Ações dentro da folha são links-botão sublinhados em ink (Courier 700 13px; 2px no hover). O link de convite criado aparece numa caixa tracejada ink com o campo só leitura e "Copiar". Sobre o tampo, avisos são caixas tracejadas manila-line com texto manila-text; a folha vazia é papel pautado com sombra de cartão e título em Card Name. A Lixeira é uma folha na largura da coluna; Configurações é uma coluna de 640px centrada no tampo, com o título alinhado à folha. Ambas com sombra de cartão.

### Dialogs

Papel pautado (460px, padding 26px, sombra de cartão) sobre um véu desk-deep a 72%; título em Card Name, ações alinhadas à direita com gap de 10px. `Dialog` serve a formulários curtos (editar campanha, nome da mesa, "Guardar na conta" da mesa rápida, com dois `TextField` e cancelar outline / guardar ink); `ConfirmDialog` serve a toda ação destrutiva, com cancelar outline e confirmar ink. Abrem e fecham só por opacidade em 180ms.

### Convite

A página `/convite/:token` usa a ficha de acesso com uma lista de detalhes (rótulos em Label ink-soft numa coluna de 120px, valores em Courier 14px na pauta, nome da campanha em Record Name). Sem sessão, oferece as opções de entrar; com sessão, aceitar, e um aviso neutro quando a conta não confere com a dica de e-mail.

### Abas de tipo

Escolha segmentada sobre o tampo (Criaturas e tokens / Objetos no arquivo, os tipos no catálogo): contorno manila de 1px, Label manila com padding 8px 13px, filete manila entre as abas; hover em desk-raised; a atual é manila cheia com tinta ink. A busca ao lado é um campo desk-deep com base manila-line de 2px.

### Mural do arquivo

O lado esquerdo do arquivo: grupos por elemento (Sangue, Morte, Conhecimento, Energia, Medo, Real, Sem elemento, Tokens sem ficha), cada um com a bolinha do elemento, o nome em Courier 700 11px maiúsculo na cor do elemento (manila-text sem elemento) e a contagem em estêncil manila-muted.

- **Retrato:** moldura branca de foto em paper (116px, padding 7px 7px 6px; 100px no celular) com sombra de retrato e inclinação alternada; dentro, o token sobre a prancheta (96px de altura, anel de 3px na cor do elemento, imagem recortada em círculo ou iniciais Courier na cor do anel); embaixo o nome em Franklin 800 12px preso a duas linhas e o VD em estêncil ink-soft ("sem ficha" quando não há).
- **Estados:** hover endireita e sobe 3px; o aberto fica reto com contorno manila de 3px a 3px de distância; foco manila.
- **Objetos:** a mesma moldura com a arte contida sobre a prancheta.
- **Escopo da campanha:** quem mestra alguma campanha vê no cabeçalho as abas "De onde" (Coleção e uma por campanha mestra), gravadas em `?campanha=`. Na campanha somem a busca, "Criar criatura" e "Importar…" do cabeçalho; o corpo é o bestiário dela com "Trazer da coleção" e "Criar criatura"/"Criar objeto" (plain) e, no mural, a fita "só aqui" (ink, Courier 700 11px, presa no canto do retrato) em tudo que não está ligado à coleção. Criatura ligada mostra só retrato, nome, "VD · da sua coleção" e "Editar só nesta campanha" (ink), "Tirar da campanha" (outline) e "Abrir na coleção" (link). Campanha que a conta só joga não vira escopo.

### Página da criatura

O livro aberto à direita do mural: papel liso (padding 24px 28px 26px, sombra de cartão), na ordem: o retrato em escala real numa placa de prancheta com a grade do mapa (176px, células de 44px; 200px para objetos), a linha do nome (Sheet Name, meta datilografada "elemento · VD · quadros" e o estado de gravação à direita), estatísticas numa grade de quatro colunas (VD, Elemento em duas, PV; Defesa, Deslocamento, PE e SAN ou PD), com rótulo Label sobre campo paper-field, número em estêncil 22px e os campos de uma linha alinhados pela base; campo opcional vazio mostra "—"; logo abaixo, a escolha de recursos (PE e SAN / PD), atributos, ataques com botões de tinta Teste e Dano e a leitura da rolagem logo acima deles, perícias (o ícone de dado rola), as seções de texto (resistências, ações, habilidades, notas do mestre) e, por último, a aparência do token. Seções com título Label sobre filete ink de 2px. A aparência põe o token numa placa de prancheta com grade de 30px (a grade é um mapa de verdade, não decoração) ao lado dos controles de papel.

### Leitura da rolagem (`RollReadout`)

O resultado de qualquer rolagem fora do editor: faixa ink com texto paper; rótulo em Courier 700 maiúsculo, total em estêncil 34px, cada dado em estêncil 18px numa caixa de filete paper-edge (mínimo 30×30px); o dado que contou é invertido (paper com tinta ink), os descartados ficam a 45% e riscados; o modificador em estêncil 18px. Na ficha do agente ela atraca em largura total na borda de baixo (sombra de cartão, botão de fechar 32px com ícone X e contorno paper-edge) e a página reserva 88px; na página da criatura fica em linha, acima dos ataques.

### Ficha do agente

- **Lista:** cartões de papel pautado (padding 26px 20px, altura mínima 156px, seis pautas) com tudo em linhas de 26px: o nome em Franklin 800 20px, linha datilografada da classe e origem, jogador e campanha, e "mexida …" na última; o NEX em estêncil 30px na linha de base do nome.
- **Faixa do agente:** manila com tinta ink e sombra de cartão (padding 16px 22px). Pendurada no canto superior esquerdo dela, a 18px da borda, ficam duas abas de pasta, Retrato e Token (Courier 700 11px maiúsculo, 26px, raio de aba): a escolhida é manila e se funde com a faixa, a outra é folder com texto manila-text; trocar de aba troca a imagem da faixa toda. A imagem é o quadro de 88px (64px a ≤600px): o retrato é quadrado (paper, contorno ink de 2px, sombra dura manila-line), o token é redondo com anel manila-line. Sem imagem, as iniciais em estêncil 34px; o token sem imagem própria mostra o retrato esmaecido com contorno tracejado e "usa o retrato"; a linha dessa legenda fica sempre reservada (12px), para a faixa não mudar de altura ao trocar de aba. Depois, o nome (Sheet Name), "classe · origem · trilha" em Courier 700 13px, o NEX em estêncil 38px entre botões ink de − e + (subir ou descer o NEX soma ou tira do atual de PV, PE, SAN e PD o mesmo que o máximo mudou), os fatos Patente / Campanha / Jogador e o estado de gravação tracejado.
- **Três zonas** (grade `minmax(280px, 320px) | 1fr | 1.15fr`, gap 18px, medida pelo container `sheet`, para valer também dentro do diálogo da mesa): à esquerda a coluna de estado (Atributos, Vitais, Condições e Defesas, nessa ordem), no meio a tabela de Perícias, à direita as partes em abas. A ≤1100px de container as abas descem para a largura toda; a ≤720px tudo vira uma coluna.
- **Cartões:** o mesmo `PaperCard` da mesa (padding 14px 16px 12px, filhos em grade com 8px entre eles), com título Label sobre filete ink de 2px e, à direita do título, uma contagem ou qualificador no Label ink-soft ("2 treinadas", "o que protege"), escolhido pelo usuário (E1). O nome de poder, ritual ou habilidade vai em Franklin 800 14px; o elemento do ritual é um rótulo Courier 700 11px maiúsculo na cor do elemento.
- **Vitais** (versão B, escolhida pelo usuário entre quatro): cada recurso numa linha de rótulo com a sigla (Courier 700 13px), o nome (Courier 11px ink-soft) e, alinhados à direita, "atual / máximo" em estêncil 24px ink com o máximo em 14px ink-soft (os dois editáveis com um clique; o máximo vira um ajuste sobre o da classe, que continua subindo com o NEX) e, quando há temporários, a etiqueta "+5" manila tracejada que abre o diálogo para mudar só uma parte. Abaixo de um quarto do máximo o número vira paper sobre ink. Embaixo, a fila −5 −1, barra e +1 +5: botões paper-field de 34×34px com contorno ink e estêncil 14px (hover em ink cheio) e a barra de 34px, livre de texto, com contorno ink sobre paper-field. A barra mostra o atual numa cor lisa por recurso (PV ink, PE manila-line, SAN e PD carbon) e, logo depois, os temporários hachurados manila-line/manila; com temporários a escala vira o maior entre o máximo e atual + temporários, para os dois caberem. Clicar ou arrastar na barra põe o atual naquela fração (um `input type="range"` invisível por cima, que também anda pelas setas); o foco contorna a barra. Toda perda, pelos botões, digitando ou pela barra, gasta primeiro os temporários e só depois o atual. Embaixo de tudo, "Temporários" (outline, ícone +) troca as barras pelo formulário com um número por recurso, e, ao lado, "Fim da cena" (outline, ícone de borracha, com a legenda "Zera os temporários" embaixo) zera todos e aparece quando há algum. Sem classe, o contorno da barra fica tracejado.
- **Atributos:** o pentágono de Ordem numa grade 3×3 (`agi` em cima, `for`/`int` no meio, `pre`/`vig` embaixo, centro vazio, gap 22px 18px), com o desenho por trás em SVG: o pentágono em traço ink de 2px ligando as cinco caixas e raios tracejados de 1px até o centro; caixas paper-field de contorno ink com a sigla Label, o valor em estêncil 30px, o nome em Courier 12px ink-soft e o passo − / + em ink. Mudar VIG ou PRE sobe o atual dos vitais junto com o máximo.
- **Condições:** cartão entre Vitais e Defesas, com um cartão único por condição em efeito (etiqueta "Condição", nome, o grupo do livro embaixo; aberto, o efeito do livro). "Machucado" (PV na metade ou menos) e "Morrendo" (PV 0) entram sozinhos com a nota "Automática: vem dos PV."; as outras vêm de "Condição do livro" (outline, ícone de livro), que abre a gaveta com as 38 condições do livro, e saem por "Tirar". Vazio: "Nenhuma condição."
- **Defesas:** um livro-caixa, sem campos de digitar: cada linha tem o nome em Franklin 800 15px, embaixo de onde o número vem em Courier 11.5px ink-soft ("10 base + 2 Agilidade + 7 Colete leve"; "reação: Defesa 19 + 5 Reflexos"; "reação: resistência a dano igual ao bônus de Fortitude") e o valor à direita em estêncil 28px; a Defesa em paper sobre ink. A Defesa soma só o que a ficha tem: proteções vestidas e o "+N de/em Defesa" escrito nas melhorias dos itens em uso. Resistências são etiquetas: as tiradas do texto das melhorias em uso ("resistência a Sangue 10") ficam tracejadas com a origem embaixo; as anotadas à mão ficam com contorno cheio e ×; embaixo, só o botão "Anotar resistência" (outline), que abre no cartão o formulário com "Contra" e "Valor". Vazio: "Nenhuma. As de proteções e itens em uso aparecem sozinhas."
- **Perícias:** uma tabela (`table-layout: fixed`, cabeçalho em Label ink-soft sobre filete ink, linhas sobre paper-rule): Perícia (tocar no nome rola; cadeado = só com treino, barra de peso = penalidade de carga, ícones de 13px em ink-soft com o nome escrito para leitor de tela; ao lado, a sigla do atributo é um seletor sem seta, Courier 700 10px, que ganha contorno no hover: trocar o atributo de uma perícia vale só para ela, fica gravado e a sigla vira manila com contorno ink até voltar ao padrão), Dados ("2d20", ou "2d20 pior" com atributo 0; some a ≤480px de container), Treino e Outros em campos paper-field de largura total, Total em estêncil 16px. As treinadas em Courier 700 com total em ink, as outras em 400 com dados e total em ink-soft. Acima, "Só as treinadas" (toggle de contorno ink) e a legenda com os mesmos ícones por extenso.
- **Partes em abas** (`Tabs` do Base UI): Combate, Habilidades, Rituais, Inventário, Descrição, em abas de papel de contorno paper-edge sobre paper-field (a escolhida, `aria-selected`, em paper com contorno ink, fundida ao cartão de baixo), rótulo Label ink-soft e contagem em estêncil 12px quando há algo. Toda aba que guarda coisas começa pela barra de adicionar: "Criar …" (ink, ícone +, abre o formulário no cartão) e "… do livro" (outline, ícone de livro, abre a gaveta). Tudo que a ficha lista é o mesmo cartão (ver "Cartão único"): Combate lista os ataques (resumo: perícia · crítico · tipo · alcance; ação rápida: Teste e Dano como botões de rolar do mesmo tamanho (32px, mínimo 68px) "1d20+5"; aberto: Teste, Dano, Crítico, Tipo, Alcance, Extra, as anotações, Editar e Tirar) e as Proficiências em `Tags` (as aprendidas à mão tracejadas, com ×). Habilidades é a linha do tempo por NEX ("Trilha Aniquilador · Trocar trilha" e uma faixa por NEX com o NEX em estêncil 19px numa coluna de 52px), cada ganho um cartão; a vaga sem escolha fica tracejada com "Escolher trilha" ou "Escolher poder" como ação rápida; embaixo, "Próximo, no NEX 45%: …". Rituais lista cartões com "2º círculo · 3 PE · Medo" no resumo e, no ritual criado, os dados normal, discente e verdadeiro como rolagem rápida; aberto: Execução, Alcance, Área, Alvo, Duração, Resistência, o texto e as versões em blocos destacados (etiqueta "Discente" manila e "Verdadeiro" ink, com o custo em estêncil embaixo, e o efeito ao lado, começando com maiúscula). Inventário mostra a barra de adicionar com um ⓘ à direita ("Patente e limites", aberto no cartão, com Prestígio e Crédito editáveis, Patente, Limite de crédito e a tabela de categorias I–IV, limite da patente contra o que está na mochila) e, logo abaixo, a Carga sempre à vista (rótulo Label, barra de 10px com contorno ink e o "5/5" em estêncil 20px; acima do limite tudo vira paper sobre ink com "sobrecarregado"); cada item é um cartão com "categoria I · 2 espaços · ×2 · Defesa +5 · melhorias" no resumo, "Vestida" ou "Em uso" como ação rápida (tracejado; pressionado em ink cheio) e, aberto, os fatos, as melhorias com o texto, "Pôr melhoria" (abre a gaveta do livro para aquele item), Editar e Tirar. Descrição são os quatro textos em duas colunas.

### Cartão único e gaveta do catálogo

- **Cartão único** (`characters/EntryCard.tsx`, pedido do usuário: um cartão para tudo, e que se entenda de relance): ataque, ritual, item, habilidade, poder, trilha, melhoria e condição usam a mesma peça, na ficha e nas gavetas. Contorno ink de 1px, sem filete lateral. A cabeça é um botão (abre e fecha, `aria-expanded`, seta de 20px que gira) com o selo do tipo (quadrado de 44px no material do tipo com ícone de 24px; 38px em cartão estreito; com imagem, o selo vira a foto; `aria-hidden`), o nome em Franklin 800 17px e, embaixo, o tipo em Label 12px, o elemento (bolinha de 10px e o nome em Franklin 700 com a cor do elemento misturada 50% com ink) e o resumo em Franklin 500 14px ink-soft. À direita, fora do botão, as ações rápidas; os botões de rolar dizem o que rolam (legenda em Label 11px em cima: Teste, Dano, Extra, Normal, Discente, Verdadeiro, Dados; o dado em estêncil 17px embaixo). Aberto, um filete ink separa a cabeça do corpo liso: primeiro os dados em blocos com o rótulo em cima (Label 12px ink-soft) e o valor embaixo (Franklin 700 16px, primeira letra maiúscula), cada bloco com filete ink de 1px no topo, em quantas colunas couberem (mínimo 128px); depois a descrição e o resto (Franklin 500 15px/1.55, até 68ch). Pedido do usuário: em todo cartão, as informações em cima e a descrição embaixo. A foto fica à direita presa por um clipe desenhado (em cartão estreito vai para cima do texto); clicar abre a imagem num diálogo. Embaixo, um rodapé de papel com as ações do cartão à esquerda e, sempre à direita, Editar (outline, lápis) e Remover (ink, lixeira; pela regra da tinta que destrói), que vêm de `onEdit` e `onRemove`. Remover tira na hora e mostra o aviso com Desfazer (`removeWithUndo` em `SheetCards.tsx`). Pendente (vaga a escolher) é tracejado e sem fundo, e o selo também.
- **Cada tipo tem um material, nunca uma cor de elemento:** classe, ataque e arma em ink; trilha em manila; origem em manila-line; poder em carbon; item, proteção, munição e modificação em ink-soft; condição em paper-edge com texto ink. Ritual, maldição e item amaldiçoado usam a cor do elemento só no filete esquerdo, porque aí a cor marca o elemento.
- **Gaveta do catálogo** (`characters/CatalogDrawer.tsx`, `Dialog` com `side`): presa à direita, 640px ou a tela toda, altura da janela, acima da barra do site (z-index 20), entra deslizando 32px (sem deslizar com movimento reduzido). Em cima, sobre paper, o título, uma frase do que a escolha faz, a busca, o filtro segmentado (`Choice`: proficiência, círculo, classe/gerais) e a contagem "x de y" em estêncil; embaixo, sobre desk-raised, a lista de cartões únicos (fechados; o nome abre o texto) rolando sozinha. Escolher fecha a gaveta. O que ainda não abriu mostra o cadeado e "NEX 25%" no lugar do botão; arma fora das proficiências da classe avisa por dentro do cartão. Com o catálogo vazio, a frase de cima avisa que o servidor precisa ser atualizado.
- **Formulário no cartão** (`characters/CreateForm.tsx` dentro do `InlineEditor`, escolhido pelo usuário, L3 e N3): "Criar …", "Editar", "Temporários", "Anotar resistência", "Patente: …" e "Aprender proficiência" trocam a lista do próprio cartão pelo formulário, sem janela por cima. Título em Franklin 800 20px; quando há tipos, o `Pick` "Tipo" em cima (Item, Arma, Proteção, Munição, Amaldiçoado) troca os campos. Os campos são os mesmos controles do homebrew (`FormControls`): texto, número com − e +, sugestões (dados, multiplicador, execução, alcance, tipo de dano), botões para poucas opções (categoria, círculo, elemento com a bolinha) e lista; numa grade `auto-fill` de 200px, com texto longo, sugestões, botões, melhorias e imagem na linha toda. O essencial vem à vista e o resto em "Mais detalhes" recolhido. Embaixo, sobre filete ink de 2px, "Salvar" (ink) e "Cancelar" (outline); o que grava na hora (patente, proficiências) tem só "Pronto". Abrir põe o foco no primeiro campo, Esc cancela e fechar devolve o foco ao botão que abriu. Melhorias é um fieldset: as escolhidas do livro aparecem como linhas paper-field com contorno ink e filete esquerdo de 5px (na cor do elemento, se for maldição), nome em Franklin 800 14px e o texto cortado em 3 linhas; as em branco viram dois campos (nome e efeito). Embaixo, "Escolher do livro" (ink) abre a gaveta "Melhorias do livro" filtrada pelo tipo do item, com o filtro Modificações/Maldições, e "Melhoria em branco" (outline).

### Assistente de criação

Refeito a pedido do dono a partir das maquetes de celular (variantes 0-B, 1-A, 2-C, 3-A, 4-D em papel claro e 5-E com foto; desenho em `docs/superpowers/specs/2026-11-13-ficha-nova-design.md`). Coluna única de até 720px, igual no celular e no computador.

- **Moldura:** cinco bolinhas de 30px ligadas por um fio de 2px (manila-line; manila-muted entre as feitas), com o nome em Courier caixa-alta 10px embaixo. A atual é manila com número ink, as feitas manila-muted com ✓, as futuras só contorno; tocar numa feita volta para ela. O pé fica preso no fim da tela (desk-deep, sombra para cima): Voltar só com a seta (tom plain), o aviso em Courier 12px manila-muted no meio e Continuar ink à direita ("Criar a ficha" na última). Só Origem, Classe e o nome travam; Atributos e Perícias só avisam ("Sobram N pontos. Pode seguir e distribuir depois.", "Faltam N perícias. Pode escolher depois na ficha.").
- **Origem:** busca grafite (nome ou perícia, pelo `searchBy`) e uma lista em papel; cada linha tem o nome em Franklin 800 16px e as perícias em Courier 12px ink-soft. Tocar abre a linha em manila com as perícias em `Tags`, a descrição, o poder e "Escolher …" (ink), que escolhe e já passa para a Classe. A escolhida ganha ✓ e um filete ink de 4px à esquerda.
- **Classe:** cada classe é um cartão em relevo, como as gavetas do gaveteiro (grafite com filete manila-line e sombra de 3px, só o nome em Courier caixa-alta 12px; levanta 2px no hover). O que está sendo lido fica manila e puxado 3px para fora; a classe escolhida ganha ✓. Ler e escolher são separados, como na Origem: a tela abre na primeira classe, tocar num cartão troca a leitura e "Escolher …" (ink) fica no fim da página da classe e já passa para os Atributos. Enquanto nenhuma foi escolhida, um bilhete de post-it amarelo em Kalam com a mão apontando diz "Toque numa classe para ler sobre ela. Para ficar com ela, use o botão no fim da página.", e os cartões dão dois pulinhos de 5px em sequência ao abrir (só sem movimento reduzido). Embaixo, a página da classe em papel: nome em 26px, frase em 600, o primeiro parágrafo, três caixas com PV, PE e SAN base em estêncil 28px ("+ VIG", "+ PRE", "fixo"), e Perícias, Proficiências e "No NEX 5%" com subtítulos Courier sobre filete ink de 2px.
- **Atributos:** cartão de papel com a regra em Courier, o contador em estêncil 34px e o pentágono da ficha, com o número editável em cada vértice (0 a 3, valor impossível volta ao sair do campo).
- **Perícias:** a etapa inteira em papel. A faixa manila "Seu agente sabe" fica presa no alto, com o que a origem e a classe dão em chips tracejados, as escolhidas em chips ink com × e "Faltam N" ou "Pronto" em estêncil. Cada escolha da classe é um grupo com legenda Courier sobre filete ink, com as perícias nos cartões do `PickMany` (a sigla do atributo como detalhe); a que a origem já dá fica desabilitada, tracejada. As livres têm busca.
- **Agente:** nome e jogador num cartão de papel; "Assim fica a ficha" mostra a faixa manila com o retrato de 64px (tracejado até ter foto; tocar põe ou troca), nome, classe e origem e o NEX, e embaixo os vitais e o pentágono só de leitura. Campanha e história ficam em sanfonas de papel.

### Movimento (Motion)

Pedido do dono: animações de polimento por todo lado e ícones animados. A biblioteca é o **Motion** (`motion`, versão 14.7.1 fixa), completo (componentes `motion.*`, sem `LazyMotion`, pedido do dono), com `MotionConfig reducedMotion="user"`: com movimento reduzido, deslocamentos e giros somem e só a opacidade muda. A mesa (`features/tabletop`) não usa Motion, por causa das metas de desempenho.

- **Ícones animados (CSS puro, pedido do dono, no modelo do Mini Kraken):** todo ícone do Tabler anima quando o botão, link, aba ou rótulo que o contém recebe hover ou foco por teclado, só com mouse fino e sem movimento reduzido (`styles/_icon-motion.scss`, global, pela classe `tabler-icon-<nome>` que o Tabler já põe). As animações usam as propriedades `translate`, `rotate` e `scale` (não `transform`), então somam com giros que o ícone já tenha (a seta do cartão aberto). Cada ícone tem um movimento que diz o que ele faz, em 0,5–0,75s com a curva de mola `cubic-bezier(0.34, 1.56, 0.64, 1)`: o dado capota e pisca os pontos, a lixeira levanta a tampa, o lápis rabisca, o cadeado sobe a alça, a porta abre, o olho pisca, a espada golpeia, o escudo apara, o raio pisca, o pentagrama gira uma ponta, o mais e o × giram 90°, as setas empurram para o lado delas, os alertas balançam como sino, o menu encolhe as linhas uma a uma, a lupa varre. Ícone sem animação própria faz o "assentar" (encolhe e volta passando um pouco). Ícone novo do Tabler entra no mapa do arquivo com um movimento próprio.
- **Onde há ícone:** botões de ação que fazem algo reconhecível (importar, copiar, duplicar, travar, mostrar, restaurar, pôr no ar, mover, tentar de novo) e as abas de página (`PageTabs` recebe `icon`; cada parte do catálogo tem o seu em `KINDS`, e o Arquivo usa caveira e caixa) levam um ícone do Tabler antes do texto, com `aria-hidden`. Botões genéricos (Cancelar, Salvar, Continuar, Criar a ficha) e o envio de formulários de login ficam só com texto.
- **Rolagem:** a doca sobe 18px ao aparecer e desce ao fechar; cada dado cai girando (mola, 50ms entre eles) e o total pousa como carimbo (de 1,8× a 1×, girando de −10°).
- **Cartão da ficha:** abrir e fechar anima a altura e a opacidade (280ms).
- **Catálogo:** a leitura entra subindo 14px com um giro de −0,5° a cada item; as linhas novas da lista entram da esquerda; as contagens dos filtros trocam como odômetro; a pilha de trilhas sai e as pastas voam em leque com mola (70ms entre elas), voltando em ordem inversa ao guardar; o memorando de requisitos balança o alerta e revela as frases uma a uma.

### Catálogo

Pedido do dono do projeto: achar uma coisa pelo que ela faz, no meio da sessão, sem lembrar o nome (spec em `docs/superpowers/specs/2026-11-12-catalogo-design.md`).

Abas de tipo (`PageTabs`, com a contagem de cada parte em estêncil 12px) sobre o tampo; embaixo, três colunas: filtros (210–240px), resultados (o `IndexList` do `SplitView`) e a leitura. Busca e filtros ficam no endereço (`q`, um parâmetro por grupo, `custo`); abrir um resultado leva a query junto, trocar de aba não.

- **Coluna de filtros** (`CatalogFilters.tsx`): papel liso com sombra de cartão, presa e da altura da tela. Cada grupo é um `fieldset` com o rótulo Courier 12px ink-soft sobre filete ink de 1px. As opções são os cartões de tocar do `PickMany` (escolhido pelo usuário, A1), com a bolinha do elemento ao lado do nome e a contagem embaixo dele ("18 resultados", "nenhum"; escolhido pelo usuário, H1). A contagem diz quantos resultados a opção dá com a busca e os outros grupos aplicados; com zero, o cartão fica ink-soft com contorno paper-edge, mas continua clicável. Dentro de um grupo as opções somam; entre grupos, restringem. O custo dos poderes é o `Choice` Qualquer / Sem custo / Até… e, com Até, um `NumberField` com − e + de 1 a 10 PE (custo lido do texto por `powerCost.ts`; variável conta em todo "Até"). "Limpar filtros" (`TextButton`) aparece quando há algo ligado. Classes, Patentes e Regras não têm coluna.
- **Resultados:** em papel, a busca ("Nome ou o que faz…", procura no nome e em todo o texto do item) com a linha "12 poderes · Combatente · Até 2 PE" (Franklin 14px ink-soft) e um filete ink de 2px; cada linha mostra o nome, o essencial do tipo (bolinha + elemento em `color-mix` 50% com ink, círculo e custo no ritual; classe e custo no poder; dano, crítico e categoria na arma) e, quando a busca bateu no texto, o trecho com as palavras marcadas em manila 75%. Vazio: "Nada com esses filtros." e "Limpar".
- **Leitura:** papel liso, sem pauta. Nome Franklin 800 32px, a linha "TIPO" (Courier 12px) + o essencial, e um filete ink de 2px. Os dados em blocos (rótulo Courier 12px ink-soft em cima, valor Franklin 700 17px, filete ink de 1px no topo, quantas colunas couberem); o texto embaixo em Franklin 500 16px/1.6 na largura inteira; seções com título Courier 12px sobre filete ink de 2px; a fonte (livro e página) no pé, em Courier 12px. Classe: PV, PE, SAN e PD em caixas paper-field com o número em estêncil 30px, perícias e proficiências em blocos, cada habilidade num bloco paper-field, as trilhas guardadas numa pilha de pastas manila fechada (orelha "TRILHAS" em Courier, o número em estêncil 44px, "trilhas de <classe>" e "Abrir as pastas →"; as duas pastas de trás são sombras deslocadas que se abrem um pouco no hover). Ao clicar, a pilha vira um leque de pastas clicáveis que entram uma a uma (70ms de intervalo, caindo de leve e girando −4°; paradas com movimento reduzido), cada uma com a orelha numerada em estêncil no canto esquerdo (escalonar as orelhas foi testado e rejeitado pelo dono). Cada pasta: nome Franklin 800 18px, a primeira habilidade em Courier 12px, três linhas da descrição e "Abrir trilha →"; "Guardar as pastas" fecha. O foco vai para a primeira pasta ao abrir e volta à pilha ao guardar, e a "Progressão por NEX" num `details` fechado. Ritual: versões Discente e Verdadeiro em cartões lado a lado, com o custo extra em estêncil sobre ink e "Requer Nº círculo" em Courier quando o livro diz. Trilha: os requisitos num memorando "Antes de escolher" (paper-field, contorno ink com filete esquerdo de 6px, ícone de alerta), uma frase por linha numerada em estêncil (`sentencesOf`), e a régua de NEX (a única régua da tela). Patente: a carreira em cinco caixas-link com barras de tinta.
- **Homebrew da campanha:** com `?campanha=`, o Catálogo traz o livro e o homebrew dela misturados, as abas de tipo levam a query junto, aparece a aba Itens (depois de Armas, só com campanha); o homebrew fica misturado ao livro, sem escolha de fonte. **Tipos de homebrew:** arma, item, melhoria, poder, ritual, condição, origem, classe e trilha, nas nove abas da página de Homebrew (sempre à vista, com a contagem, inclusive zero). Poder escolhe "De qual classe" (Todas, livro ou campanha). Classe nova começa com as linhas de NEX de 5% a 99% vazias, ou parte de uma classe do livro, que copia tudo, inclusive a tabela; o editor (segunda versão; escolhas do dono: mistura 2, perícias 9 e PE/PD 10) começa pela chave larga "PE e SAN | PD (Determinação)" (dois botões com `aria-pressed`, ink no escolhido, Courier 12px maiúsculo) com a linha de explicação; a chave só troca os blocos de vida que aparecem (PV, PE e SAN ou PV e PD; borda ink, nome em estêncil 22px, inicial e por NEX no `NumberField` com − e +, atributo em lista), e a classe guarda as duas fórmulas. Perícias treinadas e proficiências são cartões de tocar (`PickMany`: nome em Franklin 800 14px e o atributo em Courier 10px, ink quando escolhido), com "N escolhidas · toque para marcar" à direita do rótulo. "Perícias livres" é um cartão paper-field com a explicação, o `NumberField` com − e + e "+ Intelecto". As habilidades são a lista "O que o agente ganha · abra um NEX para mexer" (`NexGroups`): uma linha por NEX (estêncil 18px e o resumo em Franklin 14px ink-soft; uma aberta por vez, aberta em paper-field com borda ink); aberta, cada item tem o NEX entre − e + numa moldura ink, o nome em Franklin 800, a marca manila "habilidade" ou "regra", ✎ (nome e descrição no item) e lixeira; embaixo, "Acrescentar no X%" com botões grandes (as habilidades desta classe, os quatro ganhos da regra, "Trazer de outra classe", "Escrever uma nova", que cria "Nova habilidade" e abre o ✎). Habilidade fora de todo NEX fica na linha "Sem NEX". "Trazer" abre a janela "Trazer uma habilidade" (`BringAbilityDialog`, sobre o `SearchPick`): busca, `Choice` Todos/Classes/Trilhas/Homebrew, linhas com "<dono> · livro|homebrew" embaixo do nome; tocar abre a descrição e "Trazer para <nome>" (ou "Já está no banco") logo abaixo, e com algo digitado aparece "Escrever \"…\" como nova" no fim; o que se traz entra no NEX de onde se abriu. A trilha usa a mesma lista com 10, 40, 65 e 99, sem ganhos da regra; cada NEX tem uma habilidade e mover para um NEX ocupado troca as duas. Classe, origem ou trilha usada por algum agente da campanha não se apaga: o aviso diz quem usa. No assistente e na escolha de trilha, o que é da campanha leva a etiqueta "Só nesta mesa" (`Tag`) ao lado do nome. **Página de Homebrew** (post-it Homebrew, `fonte=homebrew`, variação 1 escolhida pelo dono): título "Homebrew" com o nome da campanha embaixo, "Criar <tipo da aba>" (ink) à direita do título e as nove abas de tipo embaixo do título. Sem filtros nem busca: a lista é de cartões de papel separados (`IndexList cards`, com o ícone do tipo num quadrado ink à esquerda do nome e da linha) e a leitura fica ao lado (`HomebrewBrowser`). Tipo sem homebrew (aba vazia 2 escolhida pelo dono): folha pautada centrada (`HomebrewEmpty`, até 62vh) com "Nenhum <tipo> nesta campanha" em Franklin 800 28px, "Deseja criar?" em Courier 15px ink-soft, "Criar <tipo>" (ink) e "ou comece de um <tipo> do livro" com a busca curta do livro (`SearchPick`, até 6 linhas); o jogador vê só "Quando o mestre criar, aparece aqui e nas gavetas da sua ficha." O homebrew leva a marca manila "HB · <campanha>" (Courier 700 11px maiúsculo) na linha e na leitura. **Criar na folha (criar 4 escolhida pelo dono, gravação B):** "Criar <tipo>" grava na hora "Novo <tipo>"/"Nova <tipo>" e abre a folha dela ao lado da lista, em edição (`HomebrewSheetEditor`, endereço com `editar=novo`; "Editar" usa `editar=1`). Sem janela e sem escolher tipo. Topo da folha, sobre filete ink de 2px: "Partir do livro" (outline, abre a busca do livro numa janela e troca todos os valores), o status em Courier 11px maiúsculo ("Salvando…", "Salvo", "Dê um nome para salvar"), "Excluir" (outline, só na entrada recém-criada; apaga) e "Salvar" (ink; grava o pendente e volta à leitura). Cada mudança grava sozinha 600 ms depois (`useDebouncedSave`, `PATCH` em fila por `scope`). Corpo (`HomebrewFormBody`): o nome em Franklin 800 24px sem caixa com "Pôr imagem" ao lado (arma, item, poder, ritual), o subtipo do item em `Choice`, os campos do tipo (o que tem poucas opções é botão ou lista; números no `NumberField` com − e +) e "Mais detalhes" recolhido. No Catálogo comum, "Criar homebrew" (outline), "Copiar e ajustar" (outline, em qualquer entrada do livro de um tipo de homebrew) e "Editar" levam à mesma folha na página de Homebrew; a leitura de um homebrew ganha "Editar" (ink) e "Apagar" (outline, com `ConfirmDialog`). Todo diálogo fica na camada 20; o aberto por último fica por cima.
- **Abaixo de 1124px** de largura a coluna de filtros some e o botão "Filtros · N" (contorno) aparece ao lado da busca, abrindo a mesma coluna num `Dialog` lateral com "Ver N resultados". Abaixo de 860px lista e leitura se alternam, com "← Tipo" para voltar.

### Navigation (abas de cena)

Abas de pasta penduradas na barra superior, sobre o mapa, com cantos de 6px embaixo e sombra de cartão. Inativa: folder com borda folder-edge e texto manila-text; ativa: manila com tinta ink e 4px a mais de altura em cima. O número da cena vai em estêncil. A cena ao vivo leva a barra stamp de 3px colada na borda de baixo, de ponta a ponta e recortada pelos cantos da aba, e a marca "• no ar". A aba ativa leva dois botões de ícone de 24px em tinta (lápis para renomear, × para apagar; o × some quando só há uma cena); eles ficam fora do `tablist` no DOM e são presos à aba por CSS anchor positioning, com queda para o lado das abas onde não há suporte. Dois cliques ou F2 numa aba também renomeiam: o nome vira um campo paper-field-focus com base ink, Enter grava e Esc desiste. Apagar mostra o aviso com "Desfazer"; a cena no ar pede confirmação. "Nova cena" é uma aba fantasma tracejada.

### Tool Rail

Bandeja flutuante desk-deep a 92% com filete desk-line e sombra de cartão. Botões quadrados de 46px (42px e 40px nos breakpoints) em desk-raised, ícone de 22px em manila-muted, atalho de teclado em Courier 11px no canto. Pressionado: manila cheio com ícone ink. Os ícones da interface são do Tabler Icons (`@tabler/icons-react`, traço de 2px; 1.6 na barra e nos painéis).

### Alças de transformar

Com uma coisa só selecionada no mapa (token, objeto ou marca, destravada), quatro quadradinhos de 10px nos cantos e um botão redondo numa haste de 30px acima, em contorno escuro com traço de giz, em tamanho constante na tela e girando junto com a caixa. Puxar um canto redimensiona a partir do canto oposto (token sempre quadrado; com grade, em meios quadros); puxar o botão gira de 15 em 15°; Alt solta. As alças somem enquanto algo é arrastado. Cursores: diagonais nos cantos, mão no botão de girar.

### Marcas no mapa (ferramenta Marcar, atalho I)

Para o mestre indicar o que aconteceu na cena (destruído, concluído, explodiu, morreu, pista). A tira de opções mostra os cinco ícones usados há pouco (escolha segmentada, lembrados no navegador), a cor em amostras de cera e, depois de um filete, "Outro ícone…": ao clicar, ele vira ali mesmo o campo de busca e a grade de resultados (papel pautado, 6 colunas, até 60 ícones) abre logo acima, presa àquele canto. Busca por nome em português ou inglês; Enter escolhe o primeiro, Esc fecha. Escolher fecha a busca, zera o texto e põe o ícone na frente dos recentes, já selecionado. Clicar no mapa carimba o ícone do tamanho de um quadro, acima dos tokens, e o seleciona. A marca é um objeto: a Ficha muda a cor (amostras de cera ou cor livre), o tamanho em quadros, a rotação, o espelhamento, a opacidade, a camada e se os jogadores veem; apaga com Delete e volta com Ctrl+Z. No mapa ela tem o contorno de legibilidade em board-edge, e os jogadores a veem igual.

### Panel Tray (bandeja de painéis)

Espelho da bandeja de ferramentas na borda direita: botões de 40px (34px no celular) em desk-raised com ícone de 20px em manila-muted e dica com o nome do painel; aberto, o botão fica manila cheio com ícone ink, e tem `aria-expanded` ligado ao painel. Os painéis são cartões de papel (o rótulo do painel é o `aria-label` da região) empilhados na coluna ao lado da bandeja.

### Panels (painéis do editor)

- **Ficha:** muda com a seleção. Um token: nome, tamanho em quadros, cor (amostras de cera mais seletor livre), recursos PV/PE/SAN/PD como atual/máximo, dano e cura, condições em `Tags` removíveis, chaves "Jogadores veem", "Nome embaixo" e "Travado", imagem e moldura, e Duplicar, Pôr na iniciativa, Apagar. Nas mesas da nuvem, uma seção Jogador com "Controlado por": select nativo no material do campo, com "Ninguém" e os membros da campanha; esse dono é o que a tela dos jogadores usa para "Sua vez", "Seu token" e quem pode arrastar. Quando o dono tem fichas na campanha, aparece "Ficha" logo abaixo, no mesmo select, com "A primeira do jogador" e as fichas dele; trocar o dono limpa a ficha. Um objeto: nome, largura e altura em quadros, proporção, rotação de 15 em 15°, opacidade, camada acima ou abaixo dos tokens. Vários: mostrar, ocultar, travar, dano ou cura em todos, pôr na iniciativa, apagar todos. Nada selecionado: uma dica.
- **Dossiê** (só mesas da nuvem, logo depois da Ficha): a ficha da criatura do token, num cartão de papel com o nome da criatura como título e "VD n" na meta. Embaixo, a bolinha do elemento com o rótulo; caixas de número (miolo paper-field, contorno paper-edge, rótulo Courier 700 11px, valor em estêncil 22px, "—" quando vazio) para PV / Defesa / PE / SAN (ou PD) e para os cinco atributos; seções com título Label sobre filete ink de 2px; ataques em linhas (nome Franklin 800 13px, "bônus · dano" em Courier 12px) com os botões ink de 26px Teste e Dano; perícias treinadas como linhas de tocar para rolar (ícone de dado, total em estêncil 15px, hover paper-field); textos em Courier 13px com `pre-line`; "Editar no Arquivo" como link sublinhado em ink. Sem criatura, uma dica ink-soft dentro do cartão. As rolagens vão para o painel Dados.
- **Biblioteca:** tokens e objetos em ladrilhos de 3 colunas (arte sobre a prancheta, nome em Courier 11px), virtualizada para mil itens. Clicar põe no centro da vista; arrastar põe onde soltar. A lixeira de cada ladrilho só aparece no hover ou no foco com mouse; no toque fica sempre visível. Foco do ladrilho: anel ink de 2px. Ladrilhos que vêm do Arquivo da conta levam a etiqueta "Arquivo" (Courier 700 11px maiúsculo, ink-soft, num filete paper-edge) e não têm lixeira: apagam-se no Arquivo.
- **Cena:** nome, duplicar, mover, apagar; mapa (miniatura 16:10, encaixe cobrir/conter/esticar, cor do fundo); grade (tamanho, metros por quadro, cor, força); névoa ("começa coberta", "lembrar o que foi revelado"); luz (escuridão e cor).
- **Camadas:** do topo para o fundo, linhas de 30px na pauta, com olho, cadeado, subir e descer; a linha selecionada tem filete ink de 3px à esquerda e fundo paper-field.
- **Ordem de ação:** pontuação em estêncil editável, nome, remover; próximo e voltar turno, ordenar, encerrar. A vez atual é marcada pelo mesmo filete ink de 3px, nunca por vermelho.
- **Dados:** d4 a d100 em botões de estêncil, expressão livre (2d6+3), "Somar" ou "Maior" (o teste de Ordem), o total em estêncil de 40px e o histórico da sessão.
- **Áudio:** a trilha da cena (toca a da cena no ar, com troca suave), efeitos, link ou arquivo guardado no navegador, e volume geral e mudo deste computador.
- **Forja** (só mesas da nuvem, ícone `anvil-impact` do game-icons, martelo batendo na bigorna, como `IconForge` preenchido no tamanho dos ícones do Tabler): os documentos da campanha para os jogadores lerem no celular. No alto do painel, "Criar novo" em tinta com + abre a biblioteca de modelos da campanha numa aba nova. Sem nada na forja, um `EmptyState` "A forja está vazia" ocupa a largura toda (e, na página da campanha, a altura que sobra da tela) com o texto centralizado explicando o que fica ali e onde os jogadores leem, e a área de soltar embaixo; com documentos, a área de soltar vira uma faixa larga embaixo da grade. O arquivo solto entra direto, vários de uma vez. Antes de subir, imagem PNG, JPEG ou WebP vira WebP (até 4096px no lado maior, qualidade 0,86) quando isso a deixa menor; GIF sobe como veio, para não perder a animação. A API guarda texto e Markdown em gzip e passa o PDF por uma otimização sem perda. A área de soltar (`ForgeDropZone`, sobre `react-drag-drop-files`) é tracejada de 2px na cor do texto (manila-text no tampo, ink no papel), com a seta para a barra do Tabler, "Arraste os arquivos para cá" em Franklin 700 e "ou clique para escolher" em Courier; com um arquivo por cima, a borda fica cheia e diz "Solte para mandar". O diálogo "Importar arquivos" (`ForgeImportDialog`) existe como componente, mas não aparece em lugar nenhum hoje. "Ver como os jogadores" abre a mesma sala de leitura do celular. Tirar passa por `ConfirmDialog`. Mandar, renomear ou tirar avisa as telas dos jogadores pela transmissão (`{type: "forge"}`), e elas recarregam a lista.
- **Forja da campanha** (`/campanhas/:id/forja`, post-it azul com a bigorna no mural da campanha, só para mestres): a mesma forja do painel da mesa, direto no tampo, sem folha em volta: título "Forja", as abas "Meus documentos" e "Biblioteca de modelos" (`PageTabs`) e "Criar novo" à direita, que leva à biblioteca. A biblioteca (`/campanhas/:id/forja/modelos`) usa as ferramentas de navegação do arquivo (busca, Filtros com Categoria e Ordenar por, linha de resultados) sobre a grade 3:4 da forja, com miniaturas de modelo desenhadas em CSS (arte original), etiqueta da categoria e o nome em até duas linhas; por enquanto os cartões ainda não abrem. Jogador que abre qualquer um dos endereços recebe um aviso de que a forja se lê dentro da mesa, pelo botão da forja.

### Paper Controls (controles sobre papel)

Linhas de 26px: rótulo Courier 13px ink-soft à esquerda e controle à direita. Campos de texto e número no material de campo, com 30px de altura; números alinhados à direita com algarismos tabulares e sem setas. Chave quadrada (38×20, contorno ink de 2px; ligada em ink cheio com o quadradinho em paper). Escolhas segmentadas, amostras e trilho iguais aos da tira de opções. Ações secundárias são links sublinhados em ink; ações primárias pequenas são botões ink de 26px (hover ink-hover; desabilitados a 40% e sem hover). Texto e números gravam ao sair do campo ou no Enter, para cada edição virar um passo de desfazer. Vivem em `components/PaperControls` e servem também à aparência do token no arquivo; o campo de número da linha (`NumberInput`) tem 74px pela classe `numberInput` (o `NumberField` é `type="text"`, então seletor de `type="number"` não o alcança), e grades que o põem numa coluna o esticam para preenchê-la.

### Estado de gravação (barra do editor)

Uma etiqueta Courier 400 12px entre o caso e Desfazer, que diz onde a mesa vive. Quieta (manila-muted, contorno tracejado manila-line) quando está tudo guardado: "guardada neste navegador" na mesa rápida, "salva na nuvem" numa mesa da conta. Qualquer outro estado troca o tracejado por contorno manila cheio com texto manila: "enviando para a nuvem…", "mudou em outra sessão", "não salvou · tentando de novo". Só vira botão quando há algo a fazer: "esperando envio · enviar agora" e "não subiu · tentar agora" enviam na hora; hover preenche manila com texto ink, foco manila de 2px. Falha e conflito ficam em manila cheio com texto ink. Sem internet, a etiqueta diz "sem internet · sobe quando voltar" e não é botão. A etiqueta fica numa região `aria-live`, e fechar a aba com algo por subir pede confirmação.

### Faixa de conflito

Quando a nuvem tem uma versão mais nova, uma tira de papel pautado (`--paper-ruling`, sombra de cartão, padding 14px 18px) aparece sob a barra com `role="alert"`: título Franklin 800 18px ("Esta mesa mudou em outra sessão"), explicação em Courier 13px e as duas saídas, "Abrir a da nuvem" (outline) e "Manter a minha" (ink), com o texto do andamento no próprio botão e o erro em `FormMessage`.

### Command Palette, Menu e Aviso

- **Comandos (Ctrl+K):** folha de papel a 14% do topo, campo de 52px com base ink, lista de opções Courier 14px em linhas de 34px com o grupo em rótulo; a opção ativa é ink cheio com texto paper. Acha ferramentas, painéis, cenas e ações da mesa; uma expressão de dados vira "Rolar".
- **Menu "Mesa":** papel com sombra de cartão, itens Courier 14px de 34px e realce em ink: comandos, atalhos, exportar e importar JSON, começar mesa nova. Trocar a mesa inteira passa por confirmação, porque não se desfaz.
- **Atalhos (?):** diálogo com teclas em etiquetas de tinta, em dois grupos (teclado, e mouse e toque); teclas alternativas da mesma ação aparecem juntas ("Ctrl+Y ou Ctrl+Shift+Z"), e no Mac Ctrl vira ⌘ e Shift vira ⇧.
- **Aviso:** tira de papel centralizada sob a barra, Courier 700 13px, que some sozinha em 5 s (por exemplo, "virou o mapa desta cena. Ctrl+Z desfaz."). Apagar token, objeto, item da biblioteca ou áudio mostra o aviso com "Desfazer" (`toastUndo`). No celular ele desce para 104px, abaixo da barra de duas linhas.

### Tool Options (tira de opções)

Tira de papel flutuante, sem animação de entrada, que só existe quando a ferramenta tem algo a ajustar: escolhas segmentadas em tinta (contorno ink de 1px, pressionada em ink cheio com texto paper), amostras de cera redondas de 18px com anel ink na escolhida, tamanho em trilho de 2px com polegar de 14px, ações de cena como links sublinhados em ink depois de um filete paper-edge, e dicas em Courier 13px ink-soft. Selecionar e mover a vista não têm tira. O trilho de tamanho mostra o valor em Courier 700 12px ao lado. Ações de cena (cobrir a névoa, apagar desenhos, remover portas) não pedem confirmação porque o Ctrl+Z desfaz; só "Limpar névoa" na cena no ar pede, porque o que os jogadores viram não volta. Apagar a cena no ar também pede.

### Cards / Containers (cartão de papel)

- **Corner Style:** reto.
- **Background:** paper liso. Com `ruled`, pauta paper-rule a cada 26px a partir de 40px do topo, só nos cartões de texto em linhas de 26px (Ordem de ação, Transmissão). Cartões de controles (Ficha, Cena, Camadas, Dados, Áudio, Biblioteca, Dossiê, ficha de mão) ficam lisos: controles de 28 a 42px não cabem na pauta e as duas grades brigariam.
- **Head:** Courier 700 11px em maiúsculas com filete ink de 2px embaixo; meta à direita em ink-soft. Com nome, o título vira Card Name.
- **Shadow Strategy:** sombra de cartão.
- **Internal Padding:** 14px 16px 12px. Os filhos ficam em grade com 8px entre eles (`gap`); quem está dentro não põe margem de cima. Todo cartão de papel é o `PaperCard`: mesa, dossiê, ficha de mão, transmissão e os cartões da ficha do agente.
- **Medidores:** barras de 7px em ink sobre trilho preto a ~9%, sem raio.

### Inputs / Fields

Campo rotulado sobre Base UI Field, para uso sobre o papel.

- **Rótulo:** Courier 700 11px, 0.12em, maiúsculas, ink-soft, 5px acima do campo.
- **Style:** o material de campo, 40px de altura.
- **Focus:** o miolo clareia para paper-field-focus e o anel de foco é ink (2px, offset 1px).
- **Multilinha:** com `rows`, o campo vira textarea no mesmo material, padding 8px 10px, linha 1.5, redimensionável na vertical.
- **Dica:** a dica comum (`sheetMuted`).
- **Opcional:** só o campo opcional é marcado, com "(opcional)" em Courier 400 sem maiúsculas no rótulo.
- **Senha:** um olho de 40px (ink-soft, ink no hover) dentro do campo, à direita, alterna mostrar e ocultar, com `aria-pressed`. Senha nova sai de `NewPasswordFields` (senha, repetição, dica e mínimo de caracteres), conferida antes de enviar para o formulário não se apagar.
- **Erro do campo:** o erro comum (`sheetError`) logo abaixo do campo.
- **Select:** sem a seta do sistema; uma seta de tinta desenhada com dois gradientes em `var(--color-ink)` (regra única em `base.css`), com 26px de folga à direita. Com mouse e suporte a `appearance: base-select`, a lista aberta também é papel: Franklin 500 15px, contorno ink, sombra de cartão, opção ativa em ink cheio com texto paper. No toque fica o seletor nativo do sistema (o do iOS é melhor que um menu web). Em cores forçadas volta a seta nativa.

### Ficha de acesso

A ficha estreita das telas de conta (cadastro, recuperação, troca de senha, retorno do login) e da mesa na nuvem que não abriu ("A mesa não abriu", com o motivo em texto e "Voltar às campanhas" como link): papel liso sobre o tampo com sombra de cartão, sem animação de entrada. Cabeçalho com o logo em tom paper (link para a entrada) e o título da página em Card Name; picote com recortes; corpo com o formulário.

- **Provedores:** "Google" e "Discord" lado a lado, em par de duas colunas de botões outline, sob o divisor "ou entre com".

- **Links no texto:** Courier 700 13px em ink, sublinhado de 1px com offset de 3px; 2px no hover.
- **Divisor "ou":** rótulo Courier 700 11px em ink-soft entre dois filetes paper-edge.
- **Mensagem:** caixa neutra de tinta (ink a 5% de fundo, contorno ink a 25%), Courier 700 13px, ícone de 18px: IconAlertCircle para erro (`role="alert"`), IconMailCheck para aviso (`role="status"`).
- **Convite:** a frase do convite no lede leva um filete ink de 1px à esquerda e peso 700.

### Painel de entrada

O painel de papel preso à direita da entrada (380px; até 460px empilhado): duas partes inteiras pautadas (`--paper-ruling` sobre paper), padding 26px e gap 13px, separadas pelo picote. Em cima "Entrar" (formulário, provedores, criar conta; a frase de convite pendente com filete ink à esquerda); embaixo "Mesa rápida" com uma linha pautada e o botão ink de largura total. As duas ações têm o mesmo peso.

### Seções da entrada

- **Pasta de figura:** recortes da prancheta dentro de uma pasta manila (padding 8px, sombra de pasta) com uma aba de etiqueta datilografada (Courier 700 11px, maiúsculas, raio 6px em cima) que nomeia a figura.
- **Moldura de tela:** a tela dos jogadores em desk-raised com filete desk-line, padding 14px, raio 6px e sombra de pasta, com o selo "No ar" no canto (é a cena que os jogadores veem) e legenda datilografada manila-muted embaixo.
- **Cartões reais:** a ficha do token e a ordem de ação são os mesmos componentes do editor, com dados do exemplo.
- **Fechamento:** cartão de papel inteiro pautado, centrado, com dois botões ink iguais (até 220px cada).
- **Rodapé:** logo e o aviso de marca em Courier 12px manila-muted.

### Player Monitor ("Jogadores veem")

Discreto de propósito: caixa desk-deep a 92% com filete desk-line, título "Jogadores veem" em manila-muted e a tela dos jogadores com filete desk-line, sem moldura manila nem selo; renderiza a mesma cena com audience "players". Legenda com número em estêncil e nome da cena.

- **Ponteiros dos jogadores:** sobre a tela do monitor, cada jogador conectado que aponta no mapa aparece como um anel de giz (raio 7px, traço 2px) com ponto de 2px e o nome em Courier 700 12px giz com contorno de legibilidade de 3px por baixo (`paint-order: stroke`). Tudo em tamanho constante na tela, qualquer que seja o zoom; perto da borda direita da vista o nome passa para a esquerda do anel. Só o mestre vê, e as marcas não capturam o ponteiro.

### Transmissão (console do monitor)

Cartão de papel "Transmissão" logo abaixo do monitor, no mesmo painel, com "n telas" na meta ("1 tela" no singular). Uma linha Courier 13px ink-soft diz por onde a cena sai ("Só neste computador…", "Conectando à transmissão…", "No ar pela internet e neste computador.", ou sem conexão com o servidor); as telas conectadas vêm numa lista Courier 700 13px com filete paper-rule (ou "Nenhuma tela de jogador conectada."); depois as chaves "Seguir minha vista" e, nas mesas da nuvem, "Jogadores controlam os próprios tokens"; e, no fim, links de tinta: "Abrir tela dos jogadores" e, na nuvem, "Copiar link" (vira "Link copiado"). "No ar" aqui é texto de tinta: o carimbo continua só na aba e no botão.

### Tela dos jogadores

O que a TV ou a segunda janela mostra: a prancheta na visão dos jogadores em tela cheia, sem barra nem ferramentas e sem carimbo, porque a tela inteira já é o que está no ar. O texto padrão é giz sobre board-edge.

- **Aba da cena:** aba manila pendurada do topo (cantos de 6px embaixo, sombra de cartão), número em estêncil 17px e nome em Label 13px maiúsculo em ink; não captura o ponteiro.
- **Aguardando:** antes da primeira cena, a prancheta vazia (réguas e grade, cobrindo a tela) em board, com "Aguardando a mesa" em Headline giz, centrado e até 44ch, e a linha de estado em Courier 14px/1.6 chalk-dim (`role="status"`).
- **Sem conexão:** tira de papel centrada a 12px do topo, Courier 700 12px em ink, sombra de cartão.
- **Régua de turno:** em combate (40px em tela baixa, como o celular deitado), uma régua graduada de 56px em board-edge sob o mapa, com filete rule no topo e traços rule a cada 16px nos 8px de cima. Cada combatente é uma marca de largura igual: traço rule de 2×18px à esquerda, número do token em estêncil clamp(15px, 1.4vw, 22px) e nome em Courier maiúsculo clamp(14px, 1.3vw, 20px) com reticências, em chalk-dim. A marca da vez (`aria-current="step"`) fica em giz, com traço de giz e nome em 700. Sob ela corre um traço de giz em SVG (5px, ponta redonda, o mesmo filtro de turbulência e deslocamento das marcas de cera) que desliza para a marca da vez.
- **Gaveta da ficha de mão:** embaixo da tela, em todas as larguras (substitui a orelha lateral). Fechada, é uma barra board-edge de 58px (44px em tela baixa) com filete rule em cima, alça manila-line de 40×4px, a situação em Franklin 800 17px giz ("Sua vez", "Vez de X", "Fora de combate", "Ordem de ação"), "Rodada n" em Courier 13px chalk-dim e o botão "Ficha de mão" com seta para cima (contorno manila-line; abaixo de 400px só a seta, o nome fica para leitores de tela). Tocar ou puxar a barra para cima abre; aberta, vira uma folha por cima do mapa (até 84% da altura, cantos de 14px em cima, sombra para cima, fundo escurecido atrás), com "Recolher" manila cheio; fecha puxando para baixo, tocando fora ou com Esc. Em tela larga a folha aberta tem 420px, presa à direita. O mapa não encolhe quando ela abre. Tocar no nome de um token em "Seu token" fecha a gaveta e abre o cartão do token.
- **Ficha de mão:** um `PaperCard` com "Ficha de mão" como `aria-label` e a situação como título: "Sua vez", "Vez de X", "Fora de combate" (ou "Ordem de ação" sem vez definida), com "Rodada n" na meta e o número em estêncil 15px. Dentro: a ordem de ação numerada em Courier 14px na pauta de 26px, com a vez atual em 700 e sublinhado de tinta de 2px (offset 4px); "Seu token" com título Label sobre filete ink, cada token em Franklin 800 14px com a dica datilografada ink-soft (arrastar, travado pelo mestre ou não liberado); depois, só para jogador com conta, "Sua ficha" com o mesmo título Label: a ficha ligada ao token dele (ou a primeira dele na campanha), nome em Franklin 800 17px ao lado do estado de gravação em Courier 12px (em 700 ink quando não salvou), ou, com mais de uma ficha, o select no lugar do nome; uma linha "Defesa · NEX" com os números em estêncil 16px; os mesmos vitais da ficha do agente (estêncil 40px, quatro botões −5 −1 +1 +5) e um botão "Ficha completa" cheio de ink, 38px, Label 12px. Ele abre a ficha inteira num `<dialog>` modal de tela cheia sobre board-edge, com o mesmo editor da página da ficha e um X manila de 40px fixo no canto de cima à direita; Esc ou o X voltam à mesa. A segunda janela local não tem ficha. Embaixo de tudo, "mesa · número e nome da cena" e o estado de conexão em Courier 13px ink-soft.
- **Arrastos ao vivo:** o arrasto do mestre e o de cada jogador aparecem em todas as telas enquanto acontecem (o mestre repassa o do jogador depois de conferir). Cada "move" leva a revisão do snapshot sobre o qual foi desenhado, e uma tela ignora "moves" mais velhos que o snapshot que já tem; ao soltar, o mestre espera o documento gravar e manda a posição final, nunca a antiga. Enquanto o dedo arrasta, a vista do jogador fica parada.
- **Mover e controlar:** o mapa tem cursor de mira e foi feito para o dedo. Tocar num token abre o cartão dele; arrastar um token próprio destravado move (o alvo de toque tem no mínimo 26px de raio); arrastar o chão olha em volta e a pinça dá zoom, e aí aparece "Voltar à vista do mestre" (manila, 40px, centrado a 64px do topo). Dar um token ao jogador em "Controlado por" já é a permissão de jogá-lo: mover, mudar PV/PE/SAN/PD do próprio token e o tamanho. O console do monitor tem "Jogadores controlam os próprios tokens" (ligado por padrão) para travar tudo de uma vez; "Travado" no token impede mover e redimensionar, mas não a vida. O mestre confere cada pedido (dono, cena no ar, travas) antes de aplicar.
- **Cartão do token:** folha de papel presa embaixo no celular (até 62% da altura, sombra para cima) e cartão de 380px no canto em tela larga. Cabeçalho com a bolinha da cor, nome em Franklin 800 19px sobre filete ink de 2px e X de 40px; uma linha Courier ink-soft diz o que dá para fazer (ou o cadeado e o motivo). Recursos em linhas de 44px: rótulo Label, valor em estêncil 26px "atual/máx" e os botões ink −5 −1 +1 +5 de 44px; "Tamanho" em quadros com − e +. Token ligado a uma ficha do jogador mostra os vitais da própria ficha (como a ficha de mão); token dos outros é só leitura. No celular em pé, abrir um token que ficaria sob o cartão desliza o mapa para ele aparecer em cima.
- **Tela cheia:** um botão quadrado de 36px no canto de cima à direita, desk-deep a 88% com ícone manila-muted a 70% (inteiro no hover), entra e sai da tela cheia; enquanto a tela está conectada, ela não apaga (wake lock).
- **Botão da forja** (mesas da nuvem): botão manila de 44px com a bigorna, fixo a 10px do topo e 54px da direita (ao lado da tela cheia), sombra de cartão; um selo ink redondo com o número de documentos novos desde a última vez que este aparelho abriu a forja (guardado em `dicenode-forja-visto:<mesa>`, pela data do servidor). Abre a sala de leitura: `<dialog>` de tela cheia sobre board-edge, barra fixa com "Forja" em estêncil manila-text (ou "Voltar à forja" em contorno manila-line) e o X manila de 40px; cada documento é um cartão de papel inteiro tocável (ícone do tipo num quadro paper-edge de 44px, título Franklin 800 16px, "tipo · tamanho · quando" em Courier 12px ink-soft, etiqueta "Novo" em ink). Na leitura, uma barra de zoom (− porcentagem em estêncil 18px +, "Ajustar"; botões de 40px em contorno manila-line) sobre a área que rola: pinça com dois dedos, dois toques ou Ctrl + roda aproximam mantendo o ponto entre os dedos parado, e um dedo passeia pela página aproximada; PDF e imagem crescem em largura (até 400% e 600%), e o PDF é redesenhado mais nítido a cada meio passo de zoom (no máximo 4096px por página); texto e markdown crescem a letra (80% a 220%) e quebram a linha de novo. PDF em páginas de canvas (pdf.js, carregado só quando abre um PDF, cada página desenha ao chegar perto da tela), imagem na largura toda, texto em Courier 14px num cartão de papel e markdown em Franklin 15px no papel, sem HTML cru; "Abrir o arquivo" leva ao arquivo original.
- **Sessão vencida:** a tela diz "Sua sessão expirou" e oferece "Entrar de novo", em vez de tentar reconectar para sempre.
- **Reduced-motion:** o giz da régua e a orelha perdem a transição.

### Board (prancheta)

SVG em tela cheia com réguas (letras e números em rule sobre board-edge), o mapa importado (WebP de até 4096px, guardado à parte e encaixado por cobrir, conter ou esticar), grade, planta, objetos e tokens na ordem das camadas, escuridão (a 60% para o mestre, inteira para os jogadores), marcas de cera (filtro de deslocamento), névoa, tokens ocultos e, por cima, o rascunho do gesto em andamento (traço, área, porta ou medida, que mostra "N quadros · M m" em giz com contorno de legibilidade no meio da linha, em tamanho constante na tela). Arrastar um token ou objeto move só o nó do SVG e grava uma vez ao soltar, na grade; se ele estiver selecionado, a seleção inteira vai junto. Arrastar o mapa vazio com Selecionar desenha a caixa de seleção (tracejado de giz; Shift soma); o botão do meio, o direito, Espaço ou a ferramenta de mover movem a vista; soltar uma imagem no mapa troca o mapa da cena; a roda aproxima em volta do cursor; no toque, a pinça com dois dedos aproxima e move a vista (`touch-action: none` na prancheta). No canto de baixo à esquerda, a bandeja de zoom no material da Tool Rail: −, a porcentagem em Courier 700 12px, + e "Enquadrar o mapa" (some abaixo de 760px). Com a memória de exploração ligada, o que já foi revelado e voltou a ser coberto aparece em penumbra (a névoa a 42%), não em escuro total. Objetos: a imagem esticada na caixa, com contorno tracejado quando ocultos. Tokens: com imagem, a imagem recortada pela moldura (círculo, quadrado ou sem) com anel na cor do token; sem imagem, disco tokenFill com anel e iniciais na cor do token, número em estêncil com contorno de legibilidade, barra de PV na cor do token. Oculto: anel tracejado e opacidade 0.8.

### Named Rules

**The Hidden Above the Veil Rule.** Na visão do mestre a névoa é um véu (fogMaster a 0.78) com borda tracejada e o rótulo "NÉVOA · OCULTO AOS JOGADORES", e os tokens ocultos são desenhados acima dela para continuarem legíveis. Na visão dos jogadores a névoa é opaca (fogPlayers) e tokens ocultos não são renderizados de forma alguma.

**The One Authored Moment Rule.** Cada superfície tem no máximo um movimento de autoria, e ele sempre mostra um objeto do mundo fazendo o que faz de verdade; a interface em volta só muda de estado. No editor é pôr no ar: a barra da aba entra em scaleX a partir da esquerda e a tela do monitor passa de opacidade 0.2 e desfoque de 3px para nítida. Na entrada é a mesa viva: a cena de exemplo na visão dos jogadores, em que a cada 1100ms um token anda (transform de 900ms) e traços de revelação abrem a névoa à frente dele; com reduced-motion ela fica parada num quadro de repouso. Na gaveta de campanhas é puxar a pasta: a pasta aberta se revela de cima para baixo com clip-path em 320ms. Na tela dos jogadores é o giz da régua de turno, que desliza para a marca da vez em 320ms; a orelha e a ficha de mão só mudam de estado. No arquivo e na ficha do agente o momento é de composição, não de movimento: a página da criatura aberta ao lado do mural, e a leitura da rolagem; nenhum dos dois anima a entrada, e os retratos só mudam de estado. Painéis, seções, títulos e cartões não têm animação de entrada; diálogos só esmaecem em 180ms. Estado usa 180ms, momento usa 320ms, sempre `cubic-bezier(0.16, 1, 0.3, 1)`; Com `prefers-reduced-motion` o momento vira instantâneo (`--duration-moment` em 1ms, animações em 1ms) e nada se desloca (transições só de cor, fundo, borda, opacidade e contorno), mas as mudanças de estado continuam esmaecendo em 180ms, para o retorno de uma ação não sumir.

**The Neutral Error Rule.** Erros são tinta, nunca vermelho de carimbo, que significa só "no ar": na ficha de acesso, a caixa neutra de tinta com ícone; nas folhas e diálogos da área logada, uma linha Courier 700 13px na pauta com `role="alert"`. Uma lista que não carregou (campanhas, arquivo, fichas) mostra o motivo numa caixa tracejada com "Tentar de novo" logo abaixo.

**The Honest Example Rule.** Dados de demonstração sempre se declaram como exemplo (na entrada, o rótulo "mesa de exemplo ao fundo"). A mesa rápida é de verdade e diz onde vive: "guardada neste navegador", e só troca o tom quando não salvou ou quando o navegador não guarda nada. A mesa da conta diz "salva na nuvem" no mesmo tom quieto, e só troca de tom quando a nuvem pede algo.

**The Decision Not Alarm Rule.** Um conflito de versões é uma decisão do mestre, não um alarme: papel pautado com duas saídas de tinta (outline e ink), nunca vermelho de carimbo, que significa só "no ar", nem de cera.

## Do's and Don'ts

### Do:

- **Do** reservar stamp e suas variações para o estado "no ar" (aba ao vivo, botão de pôr no ar).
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
- **Do** usar o componente `Logo` (tom desk sobre o grafite, tom paper sobre o papel) onde a marca aparece, e o selo compacto em tamanhos de ícone.
- **Do** pautar o papel com `--paper-ruling` e separar partes destacáveis com o `Perforation`.
- **Do** confirmar ações destrutivas com `ConfirmDialog` (cancelar outline, confirmar ink).
- **Do** montar folhas da área logada com as classes `sheet*` de `components.module.scss` em vez de recriar linhas, títulos de seção e avisos.
- **Do** marcar elemento só com a cor de `elementColor` (bolinha, anel do retrato, rótulo do ritual).
- **Do** mostrar rolagens fora do editor com `RollReadout` (faixa de tinta, total em estêncil, dado que contou invertido).
- **Do** usar `PaperControls` para os controles sobre o papel, dentro e fora do editor.
- **Do** montar telas com os componentes reutilizáveis (`PageHeader`, `SplitView`, `IndexList`, `Notice`, `EmptyState`, `TextButton`, `IconButton`, `NumberField`, `Stepper`) em vez de copiar o estilo para o módulo da tela.
- **Do** marcar com `handle: { wide: true }` as rotas de trabalho que precisam da coluna de 1440px.
- **Do** mostrar "—" em campo opcional vazio da ficha, nunca um 0 inventado.
- **Do** deixar o estado de gravação quieto (tracejado) quando está tudo salvo, e torná-lo botão só quando há uma ação a tomar.
- **Do** marcar a vez atual com giz sobre a prancheta e com sublinhado ou filete de tinta sobre o papel.
- **Do** desenhar marcas sobre a prancheta (ponteiros, medidas) em giz com contorno de legibilidade e em tamanho constante na tela.

### Don't:

- **Don't** usar o vermelho de carimbo como decoração, cor de título, marcador de vez atual ou destaque de seleção.
- **Don't** colocar um rótulo-sobretítulo acima do nome de um cartão.
- **Don't** criar tema claro nem voltar ao fundo de madeira ou marrom (rejeitado pelo usuário); o tampo é grafite e o calor fica na pasta e no papel.
- **Don't** arredondar botões, cartões ou selos; só abas e pastas (6px), a gaveta (6px) e ferramentas (3px) têm raio.
- **Don't** usar o vermelho de carimbo na área logada nem em ações destrutivas.
- **Don't** usar cor de elemento como fundo, botão, título, estado ou seleção.
- **Don't** inclinar nada além dos retratos do mural.
- **Don't** pintar erro de formulário de vermelho; a mensagem é a caixa neutra de tinta.
- **Don't** pintar o conflito da nuvem de vermelho; é uma faixa de papel com duas saídas de tinta.
- **Don't** renderizar tokens ocultos na visão dos jogadores.
- **Don't** adicionar um segundo momento animado a uma superfície, nem animar a entrada de painéis, seções ou cartões.
- **Don't** preencher o selo, trocar o d20 por outro desenho ou escrever a marca sem o selo.
- **Don't** usar logotipos ou identidade visual oficial de Ordem Paranormal / Ordo Realitas.

### Login social (Google e Discord)

- **Medidor de armazenamento** (`StorageMeter`, dados de `GET /storage`, atualiza a cada minuto e depois de mandar ou tirar documento da Forja): mostra quanto da cota da conta já foi usado, no jeito do medidor de limite de outros apps. Três versões: no pé do mural aberto, "Armazenamento" em Courier caixa-alta 12px, "120 MB de 500 MB" à esquerda e "76% livre" à direita em Franklin 13px e uma barra de 6px manila-text sobre o mesmo tom a 18%; no mural recolhido, "Espaço" com a porcentagem usada em estêncil e uma barra de 4px; só no celular, dentro do menu da conta, a mesma da versão aberta num quadro paper-field com borda paper-edge, em tinta. A partir de 90% o texto da direita vira "Quase cheio" e a barra ganha um contorno; o vermelho de carimbo não aparece. Leitor de tela recebe um `role="meter"` "Armazenamento da conta" com "120 MB de 500 MB usados, 76% livre".

Os botões seguem as regras de marca de cada provedor, e não a paleta do DiceNode: são os únicos lugares com Roboto e com o Blurple. Um por linha, em largura total, os dois com o mesmo tamanho e formato (40px, cantos de 4px, 12px de margem, 10px entre logo e texto, Roboto Medium 14/20px). Google no tema claro das diretrizes "Sign in with Google" (fundo `#FFFFFF`, contorno 1px `#747775`, texto `#1F1F1F`, "Continuar com o Google"); Discord em Blurple `#5865F2` com símbolo e texto brancos ("Continuar com o Discord"). Os logos são os arquivos oficiais, sem nenhuma edição, em `src/assets/brands` (o README de lá diz quais e de onde baixar); sem o arquivo, o botão fica só com o texto. Em Configurações, cada provedor tem o logo de 16px ao lado do nome.
