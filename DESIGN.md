---
name: DiceNode
description: Mesa virtual para RPG; interface preta e neutra com um roxo elétrico como única cor.
colors:
  bg: "#080808"
  surface: "#121212"
  raised: "#1b1b1b"
  hover: "#090909"
  hover-raised: "#0e0e0e"
  line: "#262626"
  line-strong: "#474747"
  brand: "#b026ff"
  brand-dark: "#8d1ecc"
  brand-ink: "#c051ff"
  brand-soft: "#b026ff26"
  on-brand: "#ffffff"
  text: "#f5f5f5"
  muted: "#a3a3a3"
  disabled-bg: "#161616"
  disabled-text: "#6b6b6b"
  live: "#c0312a"
  live-soft: "#f2d6cf"
  on-live: "#ffffff"
  danger: "#f0857a"
  print-ink: "#1c1915"
  print-paper: "#ffffff"
typography:
  page-title:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.35
  body-long:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.2
  small:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.35
  touch-input:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.35
  lead:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  heading-touch:
    fontFamily: "Libre Franklin Variable, Libre Franklin, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
  numeral:
    fontFamily: "Saira Stencil One, Libre Franklin Variable, sans-serif"
    fontWeight: 400
  numeral-md:
    fontFamily: "Saira Stencil One, Libre Franklin Variable, sans-serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1
  numeral-lg:
    fontFamily: "Saira Stencil One, Libre Franklin Variable, sans-serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.brand-dark}"
    textColor: "{colors.on-brand}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.hover-raised}"
    textColor: "{colors.text}"
  button-ghost:
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.text}"
  button-danger:
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
  button-live-on-air:
    backgroundColor: "{colors.live}"
    textColor: "{colors.on-live}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "16px"
  selected:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
  nav-item-current:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
---

# DiceNode: Tinta e roxo

## Overview

O DiceNode é uma mesa virtual para RPG (foco em Ordem Paranormal). O mestre monta e conduz a sessão; os jogadores veem a cena projetada. O visual é **"Tinta e roxo"** (2026-11-28): preto puro e neutro, branco e **um roxo elétrico (`#b026ff`) como única cor**. A B1 anterior (grafite quente com manila e mural de post-its) foi abandonada: o manila parecia nota, o fundo tingido de amarelo não deixava nenhuma cor nova combinar e a cortiça e os post-its competiam com tudo.

Todas as superfícies do app são **Operate**: precisão, contraste e hover que aparece valem mais que ornamento. A entrada (`/`) é **Persuade**, mas usa os mesmos tokens e componentes.

Quatro coisas definem o sistema:

1. **O roxo só aparece em ação e seleção.** Botão principal, controle marcado, anel de foco e, em tom suave, a coisa selecionada. Números, links, barras e títulos ficam em branco ou cinza.
2. **Todo hover escurece**, nunca clareia. Sobre quase-preto escurecer sozinho some, então o controle com borda também leva a borda para `--muted`.
3. **Seleção é tom suave**: fundo `--brand-soft`, borda `--brand` de 1px por dentro, texto `--text`, ícone `--brand-ink`. Nunca um bloco cheio de cor.
4. **Uma escala só.** Cor, tipo, espaço, raio e sombra vêm dos tokens de `src/styles/base.css`.

Ficam: o selo de arquivo como logo, o Saira Stencil nos números e o vermelho reservado para "no ar". Saíram: cortiça, post-its, Kalam e o manila.

## Colors

Todos em `:root` no `base.css`. O teste `src/tests/unit/styles/tokens.test.ts` lê o bloco e exige 4,5:1 nos pares de texto.

### Marca

- **`--brand` #b026ff:** fundo do botão primário e de controle marcado (interruptor, caixa, rádio), anel de foco e a borda da seleção. Texto branco em cima: 4,60:1. Como anel: 4,36:1 sobre `--bg`, 4,07:1 sobre `--surface`.
- **`--brand-dark` #8d1ecc:** hover do primário (roxo 20% mais escuro); branco em cima 6,58:1.
- **`--brand-ink` #c051ff:** o roxo como **texto ou ícone** sobre escuro (5,23:1 em `--surface`, 4,81:1 em `--raised`): ícone da página atual, ícone do aviso, sublinhado de link no hover.
- **`--brand-soft` #b026ff26:** fundo do tom suave. `--text` em cima 15,3:1; `--brand-ink` 4,66:1.
- **`--on-brand` #ffffff:** texto sobre `--brand`.

### Neutro (as camadas)

- **`--bg` #080808** fundo e miolo dos campos; **`--surface` #121212** cartão, painel, barra lateral, diálogo; **`--raised` #1b1b1b** controle secundário, campo sobre superfície, aviso.
- **`--hover` #090909 / `--hover-raised` #0e0e0e:** fundo de hover sobre `--surface` / `--raised` (mais escuros). Sobre `--bg`, o hover usa `#000000`.
- **`--line` #262626 / `--line-strong` #474747:** divisória e borda de **todo controle interativo** (2,0:1 sobre `--surface`).
- **`--text` #f5f5f5 / `--muted` #a3a3a3:** 17,2:1 e 7,4:1 sobre `--surface`.
- **`--disabled-bg` #161616 / `--disabled-text` #6b6b6b:** desativado (isento de contraste).

### Semânticas

- **`--live` #c0312a, `--live-soft` #f2d6cf, `--on-live` #fff:** só "no ar".
- **`--danger` #f0857a:** ação destrutiva, só texto e contorno (6,9:1 ou mais).
- **`--print-ink` / `--print-paper`:** só na impressão da ficha.
- Cores dos elementos de Ordem (sangue `#e0374a`, morte `#8d8d8d`, conhecimento `#e9ad4f`, energia `#7b4fe0`, medo `#3aa76d`): ponto, ícone ou borda de etiqueta; **nunca fundo cheio de botão ou de área clicável** (Energia seria lida como ação). Exceção pedida pelo dono em 2026-12-29: o cartão de ritual tem a borda e um halo interno na cor do elemento (`ElementGlow.tsx`), que somem até o centro voltar à superfície.
- Marcas de terceiros (`--brand-google-*`, `--brand-discord-*`), `--color-carbon` e o palco da mesa (`canvasTheme.ts`) ficam fora deste sistema.

### Named Rules

- **O roxo é raro.** Se uma tela tem mais roxo que botão principal, seleção e foco, algo está errado.
- **O vermelho só significa "no ar".**
- **Hover escurece.** Fundo mais escuro e, com borda, borda em `--muted`. Primário vai para `--brand-dark`.
- **Botão não some no fundo.** Se o fundo do botão é quase o do contêiner, a borda `--line-strong` é obrigatória.

## Typography

- **Libre Franklin** (variável, `--font-sans`) em toda a interface, inclusive rótulos, botões e dados.
- **Saira Stencil One** (`--font-stencil`) só em números: VD, NEX, prazos da lixeira, contagens grandes, vitais e dados.
- **Courier Prime** (`--font-type`) continua carregado só para modelos de documento da Forja e para o texto de documento desenhado na capa da campanha (`utils/campaigns/renderCover.tsx`), nunca para a interface; hoje nenhuma classe de interface o usa.

Escala (`--text-*`): `xs` 12px, `sm` 13px, `md` 14px, `lg` 15px, `xl` 20px, `2xl` 28px. Corpo padrão `500 14px/1.35`; texto longo 15px/1.55 até ~60–70ch.

Passos fora dos `--text-*`, só nestes usos: 16px em campo de toque (zoom do iPhone), 18px no texto de abertura da entrada e das páginas legais, 22px em título de página e nome no celular, e 24px ou 30px em números de estêncil e no nome do agente com toque. Valor novo fora daqui vira token antes de entrar.

### Hierarchy

- **Título de página:** 700, até 28px, `-0.01em`.
- **Título de cartão, diálogo e seção:** 700 20px.
- **Nome em lista:** 600 15px; detalhe 500 14px `--muted`.
- **Rótulo:** utilitário Tailwind em 600, mínimo 12px (`[font:600_var(--text-xs)/1.2_var(--font-sans)]` e afins), **sem caixa-alta e sem espaçamento extra**.

### Named Rules

- **Nada em caixa-alta.** `text-transform: uppercase` não existe no app.
- **Monoespaçada não é fantasia.** O Courier saiu de botões, rótulos e dados.

## Layout

- Espaço em passos de 4px (`--space-1` 4px … `--space-12` 48px).
- Shell logado: barra lateral de ícones (232px aberta, 64px recolhida) à esquerda e conteúdo à direita; `.main[data-wide]` faz o último filho crescer. No celular não há barra lateral: uma barra flutuante no pé (ver Navegação).
- De 761 a 1100px a barra lateral começa recolhida; a escolha da pessoa fica guardada no aparelho.
- Lista + detalhe é uma grade de colunas na própria tela (`ArchiveSplit`, `EntryIndex`), com a leitura ao lado e, no celular, em página própria.
- Celular (≤760px): `PageTabs` vira `Cabinet`, a ficha mostra uma parte por vez (barra no pé), ações de cabeçalho em largura toda.
- Toque (`pointer: coarse`): `<button>` (menos `role="switch"`) com no mínimo 44px; todo `input` em 16px com `!important`.

## Elevation & Depth

Sobre fundo quase preto a sombra quase some, então a profundidade vem do **degrau de superfície** (`bg` → `surface` → `raised` → `hover`) mais **borda**. Toda camada flutuante (popover, menu, diálogo, dica, aviso, paleta) leva borda `--line` e sombra forte.

- `--shadow-sm` `0 1px 3px #00000099`: selos sobre foto.
- `--shadow-md` `0 10px 24px #000000b3`: dica e barra flutuante do celular.
- `--shadow-lg` `0 24px 56px #000000d9`: diálogo, menu, popover, paleta, aviso, gaveta.
- Fundo de diálogo: `#000000b3`.

Sem sombra dura deslocada (`4px 4px 0`) e sem barra numa lateral só de caixa arredondada.

## Shapes

- `--radius-xs` 4px: cantos internos de peças pequenas (enchimento de barra, tecla, miniatura desenhada).
- `--radius-sm` 8px: etiquetas, itens de lista, botões de ícone, selos, segmentos.
- `--radius-md` 12px: botões, campos, abas de cartão, avisos, controles segmentados.
- `--radius-lg` 16px: cartões, painéis, diálogos, menus, folhas.
- Item de menu: `--radius-md` dentro do respiro `--space-1` da caixa (16 − 4), para o realce acompanhar a curva da borda. Todo menu passa por `components/Menu.tsx`.
- `--radius-pill` 999px: abas de página, contadores, pílula "no ar", interruptor, alça de arrastar.
- Bordas de 1px. Exceções legítimas de canto reto, registradas no teste de sobras: o reset dos controles no `base.css` e a moldura quadrada do token no Arquivo.

## Components

Todos em `src/components/`. **Todo componente usa Tailwind no próprio TSX** (migração concluída, decisão do dono em 2026-12-15), com as classes direto no `className` (decisão do dono em 2026-12-23); o que se repete vira um componente pequeno. Não há mais constante de estilo nem `*Classes.ts`; as peças pequenas de uma área ficam em `*Parts.tsx`. Os tokens de `base.css` chegam ao Tailwind pelo tema de `src/styles/tailwind.css`.

### Regras de estado (valem para todo componente)

- **Hover** dentro de `@media (hover: hover)`, sempre **escurecendo**: primário `--brand` → `--brand-dark`; secundário `--raised` → `--hover-raised` com borda `--line-strong` → `--muted`; fantasma transparente → `--hover` com sublinhado `--line-strong` → `--brand-ink`; aba, linha de lista e item de menu → `--hover`; sobre `--bg` o fundo vai a `#000000`; dentro do tom suave o fundo vira `#b026ff40`.
- **Seleção** (aba ativa, item atual, segmento, opção marcada): tom suave (`--brand-soft`, borda `--brand` inset 1px, texto `--text`, ícone `--brand-ink`).
- **Foco:** `outline: 2px solid var(--brand); outline-offset: 2px` em tudo; o offset separa o anel da borda do item atual.
- **Desativado:** `--disabled-bg` e `--disabled-text`, sem hover.
- **Toque:** nada depende de hover; botão com mínimo de 44px.
- **Cores forçadas:** todo tom de botão tem borda de 1px.

### Button (`Button.tsx`, `buttonClass(tone, className)`)

Tons `primary`, `secondary` (padrão), `ghost`, `live`, `danger`. 40px (ou `--control-height` no toque), Libre Franklin 600 14px, raio `md`.

- **Quando usar:** `primary` para a ação principal da área (uma por grupo: "Criar …", "Salvar", "Abrir a mesa"); `secondary` para as demais ações e para tudo sobre o fundo; `ghost` para ações de pouca ênfase repetidas por linha ou em barras ("Duplicar ficha", "Restaurar" de ajuste); `danger` só para o destrutivo ("Excluir de vez", "Excluir minha conta…", apagar a cena no ar); `live` só para pôr no ar (com `aria-disabled` vira o "No ar" preenchido).
- Acrescentar é sempre "Criar …" em `primary` com `IconPlus`; pegar do livro vem ao lado em `secondary`.

### IconButton e TextButton

- **`IconButton`:** 32px, fundo `--raised`, borda `--line-strong`, raio `sm`; hover `--hover-raised` com borda `--muted`. Sempre com `label`.
- **`TextButton`:** fantasma em Libre Franklin 600 13px; hover `--hover`.

### Campos (`TextField`, `FormControls`, `NumberField`, `SearchField`, `Stepper`, `select`)

Material único de todo campo (`FieldInput` e `FieldTextarea`, em `src/components/FieldInput.tsx`): fundo `--bg`, borda `--line-strong`, raio `md`, Libre Franklin 500 15px, cursor `--brand`; borda `--line-strong`, hover `--muted` e fundo `#000000`; foco com anel roxo e borda transparente; desativado com os tokens de desativado. `SearchField` tem o × num quadradinho com hover. `Stepper` e o − / + do `NumberField stepLabel` são botões de ícone. A lista do `select` (`::picker(select)`) é superfície com raio `md`, sombra `lg` e opção em hover `--hover`. O editor rico (BlockNote/Mantine) roda no tema escuro com as variáveis `--bn-*` apontando para os tokens em `RichEditor.tsx` e o CSS do BlockNote importado na camada `vendor` em `src/styles/richEditor.css`.

### Card (`Card.tsx`, antigo `PaperCard`)

Superfície `--surface`, borda `--line`, raio `lg`, 16px de respiro; cabeça com o título (600 14px, ou 700 20px com `title`) e filete `--line`. `editor` troca o corpo pelo formulário (`InlineEditor`), nunca em janela.

### Cartão único (`EntryCard.tsx`)

Ataque, ritual, item, habilidade, poder, trilha, melhoria e condição usam a mesma peça, na ficha e nas gavetas: superfície com borda `--line` e raio `md`, cabeça clicável (hover `--hover` e borda `--line-strong`) com o selo do tipo (44px, raio `sm`, material do tipo: classe/ataque em `--raised`, trilha em `--hover-raised`, origem em `--line-strong`, poder em `--color-carbon`, item e condição em `--hover`), nome em 700 17px e resumo em `--muted`. Aberto, os dados em blocos com rótulo em cima e a descrição embaixo; ações no pé sobre `--raised`. Toda entrada que a pessoa pôs na ficha tem Editar e Remover (com Desfazer).

### Símbolo de ritual (`RitualSymbol.tsx`)

Traço branco de 56px no `MagicCard` e no `EntryCard` (48px no celular e no Catálogo), desenhado por `sigilOf` (`utils/ordem/sigil.ts`) a partir do nome: mesmo nome e elemento, mesmo símbolo em toda tela, com uma moldura por elemento. É arte própria; os símbolos do livro não entram, porque a licença da comunidade libera os nomes dos rituais e não as imagens. Imagem enviada pela pessoa (`imageAssetId`) toma o lugar do desenho, e um símbolo escolhido (`symbol`, `elemento:Nome`) vale mais que os dois. A escolha é feita no `SymbolPicker.tsx`, uma janela com os símbolos dos rituais do livro, filtrados por elemento.

No card de ritual da ficha, `RitualBackdrop.tsx` põe no fundo, a 20% (12% em Conhecimento, pelo contraste) e na cor do elemento, o mesmo símbolo grande cortado no canto de baixo e rabiscos no canto de cima (`utils/ordem/marks.ts`): garras em Sangue, ondas em Morte, escrita em Conhecimento, raios em Energia, rachaduras em Medo. São só essas duas camadas, sempre atrás do texto.

### Marca do elemento (`ElementMark.tsx`)

Todo elemento de Ordem leva um desenho pequeno na sua cor, nunca uma bolinha: garras em Sangue, espiral em Morte, olho em Conhecimento, raio em Energia, círculo rachado em Medo e anel aberto para "Varia" e "Sem elemento". Tem 16px ao lado do nome e 32px no perfil. Opção de filtro ou de formulário que é um elemento leva `element` (`elementOptions`, em `utils/ordem/skills.ts`), e a marca aparece sozinha.

### Notice, EmptyState, Tags

- **`Notice`:** superfície `--raised`, borda `--line-strong`, raio `md`, ícone `--brand-ink` num quadrado `--brand-soft`; ações com `Button`.
- **`EmptyState`:** superfície com borda e raio `lg`, selo do ícone em quadrado `--brand-soft`, título 700 20px, texto `--muted` e um `Button`. `bare` tira a superfície.
- **`Tags` / `Tag`:** etiqueta raio `sm`, 600 13px, `--raised` com borda `--line-strong` e texto `--text`. Nenhuma etiqueta é roxa.

### PageHeader, PageTabs, Cabinet

- **`PageHeader`:** título 700 até 28px, dica `--muted`, ações à direita.
- **`PageTabs`**: pílulas com contador; a atual em tom suave.
- **`Cabinet`** (celular): gatilho `--raised` raio `md`; gavetas em grade 2 colunas, a atual em tom suave.
- **`Choice`** (`PaperControls`): controle segmentado sobre `--bg` com borda e raio `md`; o segmento escolhido em tom suave.

### Camadas flutuantes

`Dialog`/`ConfirmDialog`, `OptionsMenu`, `Tooltip`, `FilterPopover`, `Toaster` (sonner) e `CommandPalette` (cmdk): superfície `--surface` (dica em `--raised`), borda, raio `lg` (dica `sm`), `--shadow-lg`. Item de menu com hover `--hover`; item `danger` em `--danger`. `ConfirmDialog tone="danger"` para confirmações destrutivas. `Dialog framedHead` (900px, cabeça e pé fixos, só o meio rola; no celular vira folha no pé da tela) é para tarefa em etapas, como a importação do C.R.I.S. `Dialog side` (folha lateral, 640px, tela inteira no celular) é para consultar uma lista com a mesa ainda à vista atrás, como "Versões anteriores": dia como rótulo `--muted`, linhas numa lista com borda e raio `md`, hora em Saira Stencil, ação `secondary` por linha e confirmação em `ConfirmDialog`.

**Tutorial (`TableTour.tsx`):** véu `#000000a3` com recorte de raio 18px e contorno `--brand` de 2px no item explicado; balão `--raised`, borda `--line-strong`, raio `lg`, 372px (480px e mais baixo no celular deitado), com partes em tom suave, "Pular" `secondary` e "Avançar" `primary` de 44px. O contorno desliza em `--duration-moment`.

### Listas e cartões clicáveis

- **`EntryIndex`** (Catálogo): linhas raio `md`, hover `--hover`, atual em tom suave.
- **`BrowseCard`** (lista e grade, Agentes/Bestiário/Campanhas): superfície com borda e raio `lg`, hover de borda `--line-strong`; selo em estêncil (`--text`) ou etiqueta neutra; barras de vitais em pílula, em `--text`; ações fora da superfície clicável, visíveis sem hover.
- **`ViewSwitch`** e botão de filtros: segmentado e botão secundário; filtro ativo em tom suave.

### Navegação (`AppShell`)

- **Computador, aberta:** coluna de 232px em `--surface`, borda direita `--line`. Topo: selo do logo + "DiceNode". Campanha aberta: cartão (`--raised`, borda `--line`) com iniciais em estêncil, "campanha aberta" e o nome, que abre o `CampaignSwitcher`. Itens de 40px: ícone Tabler 19px + nome, `--muted`; hover `--hover`; **página atual em tom suave**. Pé: `StorageMeter`, conta e "Recolher o menu".
- **Computador, recolhida:** 64px, quadrados de 44px só com ícone, o nome aparece como dica no hover e no foco.
- **Celular (≤760px):** sem barra lateral. Uma **barra flutuante no pé** (`MobileBar`: `--surface`, borda `--line`, raio `lg`, 10px de margem) com quatro itens e "Mais"; com campanha aberta, a Mesa fica no meio; página atual em tom suave. "Mais" abre uma folha (`MoreSheet`) com campanha, o resto das páginas, recentes, perfil, configurações, mesa rápida e sair. Na ficha (`/fichas/:id`) a barra flutuante dá lugar à `SheetBar` (mesmo visual), que ganha o item "Menu" para abrir a mesma folha. A mesa, a Forja em tela cheia e a tela dos jogadores não usam o shell.
- Sem post-its, cortiça, rotação ou alfinete.

### Mesa (aparência)

Barra, trilho, dock e painéis seguem os mesmos tokens e raios; ferramenta e painel ativos em tom suave; a aba de cena no ar leva a pílula vermelha "no ar". O dock mostra todos os painéis com ícone e nome, sem menu "Mais". O topo tem o controle "No ar" com a miniatura do que os jogadores veem. O token selecionado abre um cartão ao lado dele, nunca por cima. O palco (SVG) usa `canvasTheme.ts`. Motion nunca entra na mesa.

### Impressão

`PrintSheet` sai em tinta sobre branco: dentro de `[data-print-sheet]` os tokens de tela são redefinidos para `--print-ink`/`--print-paper`, então qualquer componente aninhado (pentágono de atributos) imprime certo. `@page` A4 em pé.

### Movimento

- **Motion** (`motion/react` 14.7.1) só para estrutura (entrar e sair, altura, leque), com `MotionConfig reducedMotion="user"` e a preferência "Sempre reduzir" (`data-reduce-motion`).
- **Ícones animados** em CSS puro (`src/styles/icon-motion.css`): todo ícone do Tabler anima no hover ou foco do botão, link, aba ou rótulo que o contém, só com mouse fino e sem movimento reduzido, por `translate`/`rotate`/`scale`; cada ícone tem um movimento que diz o que faz (o dado capota, a lixeira levanta a tampa, o lápis rabisca, o mais e o × giram); ícone sem movimento próprio "assenta".
- Transições de estado em `--duration-state` (180ms) com `--ease-out`; momentos em `--duration-moment` (320ms).

## Do's and Don'ts

### Do

- Usar os tokens de `base.css` e os componentes do kit; apagar a cópia local quando um componente cobre o padrão.
- Dar hover (que escurece), foco e desativado a todo elemento clicável, com hover dentro de `@media (hover: hover)`.
- Manter uma ação `primary` por grupo e deixar o resto `secondary` ou `ghost`.
- Conferir contraste de 4,5:1 em texto sobre cada fundo em que aparece, inclusive os tingidos.

### Don't

- Não usar roxo em número, link, barra, título ou ícone solto; não usar bloco cheio de roxo para seleção.
- Não clarear no hover.
- Não usar papel claro, Courier na interface, caixa-alta nem cantos retos em controles.
- Não usar vermelho preenchido para nada além de "no ar".
- Não usar barra numa lateral só de caixa arredondada nem sombra dura deslocada.
- Não escrever cor, fonte ou raio solto numa tela; se faltar um valor, ele vira token.
- Não depender de hover para mostrar uma ação no toque.
- Não usar logotipos ou identidade visual oficial de Ordem Paranormal / Ordo Realitas.

### Login social (Google e Discord)

Os botões seguem as regras de marca de cada provedor, e não a paleta do DiceNode: são os únicos lugares com Roboto e com o Blurple. Um por linha, em largura total, os dois com o mesmo tamanho e formato (40px, cantos de 4px). Google no tema claro das diretrizes ("Continuar com o Google"); Discord em Blurple `#5865F2` ("Continuar com o Discord"). Os logos são os arquivos oficiais, sem edição, em `src/assets/brands`.
