---
name: DiceNode
description: Mesa virtual para RPG; interface escura de grafite com a manila como cor da marca.
colors:
  bg: "#0b0b0a"
  surface: "#151412"
  raised: "#1e1c19"
  hover: "#2a261f"
  line: "#2c2924"
  line-strong: "#4d4538"
  brand: "#d6c194"
  brand-hi: "#e8d9b8"
  brand-soft: "#d6c19424"
  on-brand: "#1a1610"
  text: "#f4efe4"
  muted: "#a39985"
  disabled-bg: "#171614"
  disabled-text: "#6f675a"
  live: "#c0312a"
  live-soft: "#f2d6cf"
  on-live: "#ffffff"
  danger: "#f0857a"
  print-ink: "#1c1915"
  print-paper: "#ffffff"
  cork: "#4f3b28"
  note-yellow: "#e2cf7c"
  note-rose: "#e8a99a"
  note-green: "#a9c9a4"
  note-blue: "#a6c1da"
  note-lilac: "#cdb8e0"
  note-sand: "#d8d1c0"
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
  numeral:
    fontFamily: "Saira Stencil One, Libre Franklin Variable, sans-serif"
    fontWeight: 400
rounded:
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
  "7": "28px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.brand-hi}"
    textColor: "{colors.on-brand}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-secondary-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.text}"
  button-ghost:
    textColor: "{colors.brand}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-ghost-hover:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.brand-hi}"
  button-danger:
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    height: "40px"
  button-live-on-air:
    backgroundColor: "{colors.live}"
    textColor: "{colors.on-live}"
    rounded: "{rounded.md}"
  button-disabled:
    backgroundColor: "{colors.disabled-bg}"
    textColor: "{colors.disabled-text}"
  icon-button:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    size: "32px"
  icon-button-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.brand}"
  field:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "42px"
    padding: "0 12px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "16px"
  tab:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    rounded: "{rounded.pill}"
    height: "36px"
  tab-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.text}"
  tab-current:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
  tag:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.brand}"
    rounded: "{rounded.sm}"
  tag-neutral:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
  notice:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
  list-row-hover:
    backgroundColor: "{colors.hover}"
    rounded: "{rounded.sm}"
  list-row-current:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.brand}"
  popup:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
---

# DiceNode: Grafite (B1)

## Overview

O DiceNode é uma mesa virtual para RPG (foco em Ordem Paranormal). O mestre monta e conduz a sessão; os jogadores veem a cena projetada. O visual é a direção **B1 "Grafite"**: uma interface escura e moderna, quase preta, em que a **manila (`#d6c194`) é a cor da marca**. Ela marca a ação principal, a aba atual, o foco e os destaques. Não há papel claro em tela nenhuma: ficha, Arquivo, Catálogo, diálogos e menus são superfícies escuras em camadas.

Todas as superfícies do app são **Operate** (o mestre e os jogadores fazem uma tarefa): precisão, contraste e hover que aparece valem mais que ornamento. A entrada (`/`) é **Persuade**, com a mesa de exemplo em tela cheia, mas usa os mesmos tokens e componentes.

Três coisas definem o sistema:

1. **Hover que aparece.** Todo elemento clicável muda de forma perceptível no hover (fundo, borda ou cor), sempre dentro de `@media (hover: hover)`.
2. **Uma escala só.** Cor, tipo, espaço, raio e sombra vêm dos tokens de `src/styles/base.scss`. Tela nenhuma escreve cor, fonte ou raio solto.
3. **Componentes arredondados e com fundo.** Botões, campos, cartões, abas e menus têm raio e superfície; nada é mais quadrado ou transparente sobre o fundo.

Ficam do mundo anterior, por decisão do dono: o mural de post-its em cortiça (navegação), o selo de arquivo como logo, o Saira Stencil nos números e o vermelho reservado para "no ar".

## Colors

Todos em `:root` no `base.scss`, com nomes curtos. Um teste (`src/tests/unit/styles/tokens.test.ts`) lê esse bloco e exige 4,5:1 nos pares de texto abaixo.

### Primary
- **`--brand` #d6c194 (manila):** botão primário, aba atual, contorno de foco, seleção de texto, ícone no hover de botão de ícone, número em selo. Sobre `--bg`/`--surface`/`--raised`/`--hover` passa de 8,5:1.
- **`--brand-hi` #e8d9b8:** primário no hover.
- **`--brand-soft` #d6c19424:** fundo tingido (hover fantasma, etiqueta, item atual de lista, ícone do aviso, selo). `--brand` sobre ele passa de 7:1.
- **`--on-brand` #1a1610:** texto sobre manila (10,2:1).

### Neutral (as camadas)
- **`--bg` #0b0b0a:** fundo da página e miolo dos campos.
- **`--surface` #151412:** cartão, painel, folha, diálogo, menu.
- **`--raised` #1e1c19:** botão secundário, campo sobre superfície, item elevado, aviso.
- **`--hover` #2a261f:** fundo de hover sobre superfície.
- **`--line` #2c2924 / `--line-strong` #4d4538:** borda de repouso e borda de hover/separador forte.
- **`--text` #f4efe4 / `--muted` #a39985:** texto principal (13:1 ou mais) e secundário (5,3:1 ou mais).
- **`--disabled-bg` #171614 / `--disabled-text` #6f675a:** desativado (isento de contraste, como no WCAG).

### Semânticas
- **`--live` #c0312a, `--live-soft` #f2d6cf, `--on-live` #fff:** só "no ar" (5,65:1 de `--on-live` sobre `--live`).
- **`--danger` #f0857a:** ação destrutiva, só como texto e contorno (6,7:1 ou mais).
- **`--print-ink` #1c1915 e `--print-paper` #fff:** só na impressão da ficha.

### Fora dos tokens de interface
Post-its (`--color-note-*`), cortiça (`--color-cork*`), marcas de terceiros (`--brand-google-*`, `--brand-discord-*`) e `--color-carbon` (fundo de retrato sem foto) continuam. As cores do palco da mesa vêm de `utils/tabletop/stage/canvasTheme.ts`, fora deste sistema.

### Named Rules
- **O vermelho só significa "no ar".** Preenchido, é o botão/pílula "No ar" e a aba ao vivo. Destrutivo usa `--danger` em texto e contorno, nunca preenchido.
- **Texto secundário não entra em fundo tingido elevado.** `--muted` sobre `--brand-soft` em cima de `--raised` dá 4,45:1; ali use `--text`.
- **Texto sobre post-it é `--on-brand`.** Notas são claras; texto claro some nelas.

## Typography

- **Libre Franklin** (variável, `--font-sans`) em toda a interface, inclusive rótulos, botões e dados.
- **Saira Stencil One** (`--font-stencil`) só em números: VD, NEX, prazos da lixeira, contagens grandes, vitais e dados.
- **Kalam** (`--font-hand`) só nos post-its do mural.
- **Courier Prime** (`--font-type`) continua carregado só para modelos de documento da Forja (texto do documento, não da interface); hoje nenhuma classe de interface o usa.

Escala (`--text-*`): `xs` 12px, `sm` 13px, `md` 14px, `lg` 15px, `xl` 20px, `2xl` 28px. Corpo padrão `500 14px/1.35`; texto longo 15px/1.55 até ~60–70ch.

### Hierarchy
- **Título de página:** 700, até 28px, `-0.01em`.
- **Título de cartão, diálogo e seção:** 700 20px.
- **Nome em lista:** 600 15px; detalhe 500 14px `--muted`.
- **Rótulo:** mixin `label($size, $line-height)` em `styles/_type.scss`: 600, mínimo 12px, **sem caixa-alta e sem espaçamento extra**.

### Named Rules
- **Nada em caixa-alta.** `text-transform: uppercase` não existe no app.
- **Monoespaçada não é fantasia.** O Courier saiu de botões, rótulos e dados.

## Layout

- Espaço em passos de 4px (`--space-1` 4px … `--space-12` 48px).
- Shell logado: mural de post-its à esquerda (em cima no celular), conteúdo à direita; `.main[data-wide]` faz o último filho crescer.
- `SplitView` (`index` e `wall`) e `IndexList` resolvem lista + detalhe com a coluna presa até o fim da tela.
- Celular (≤760px): `PageTabs` vira `Cabinet`, a ficha mostra uma parte por vez (barra no pé), ações de cabeçalho em largura toda.
- Toque (`pointer: coarse`): `<button>` (menos `role="switch"`) com no mínimo 44px; todo `input` em 16px com `!important`.

## Elevation & Depth

Sobre fundo quase preto a sombra quase some, então a profundidade vem do **degrau de superfície** (`bg` → `surface` → `raised` → `hover`) mais **borda**. Toda camada flutuante (popover, menu, diálogo, dica, aviso, paleta) leva borda `--line` e sombra forte.

- `--shadow-sm` `0 1px 3px #00000099`: selos sobre foto.
- `--shadow-md` `0 10px 24px #000000b3`: dica, cartões presos no mural.
- `--shadow-lg` `0 24px 56px #000000d9`: diálogo, menu, popover, paleta, aviso, gaveta.
- Fundo de diálogo: `#000000b3`.

Sem sombra dura deslocada (`4px 4px 0`) e sem barra numa lateral só de caixa arredondada.

## Shapes

- `--radius-sm` 8px: etiquetas, itens de lista, botões de ícone, selos, segmentos.
- `--radius-md` 12px: botões, campos, abas de cartão, avisos, controles segmentados.
- `--radius-lg` 16px: cartões, painéis, diálogos, menus, folhas.
- `--radius-pill` 999px: abas de página, contadores, pílula "no ar".
- Bordas de 1px. Exceções legítimas de canto reto, registradas no teste de sobras: o reset dos controles no `base.scss` e a moldura quadrada do token no Arquivo.

## Components

Todos em `src/components/`, estilos em `src/styles/components.module.scss` (prefixo do componente em cada classe).

### Regras de estado (valem para todo componente)
- **Hover** dentro de `@media (hover: hover)`, mudando pelo menos duas coisas ou trocando o fundo de forma forte: primário `--brand` → `--brand-hi` com anel `0 0 0 4px --brand-soft`; secundário `--raised` → `--hover` e borda `--line` → `--line-strong`; fantasma transparente → `--brand-soft`; aba `--muted` → `--text` com fundo `--hover`; linha de lista transparente → `--hover`; botão de ícone `--raised` → `--hover` com ícone `--brand`; cartão clicável com borda `--line-strong`.
- **Foco:** `outline: 2px solid var(--brand); outline-offset: 2px` em tudo (global no `base.scss`).
- **Desativado:** `--disabled-bg` e `--disabled-text`, sem hover, `cursor: not-allowed`.
- **Toque:** nada depende de hover para aparecer.
- **Cores forçadas:** todo tom de botão tem borda de 1px (transparente quando não aparece), para não sumir.

### Button (`Button.tsx`, `buttonClass(tone, className)`)
Tons `primary`, `secondary` (padrão), `ghost`, `live`, `danger`. 40px (ou `--control-height` no toque), Libre Franklin 600 14px, raio `md`.
- **Quando usar:** `primary` para a ação principal da área (uma por grupo: "Criar …", "Salvar", "Abrir a mesa"); `secondary` para as demais ações e para tudo sobre o fundo; `ghost` para ações de pouca ênfase repetidas por linha ou em barras ("Duplicar ficha", "Restaurar" de ajuste); `danger` só para o destrutivo ("Excluir de vez", "Excluir minha conta…", apagar a cena no ar); `live` só para pôr no ar (com `aria-disabled` vira o "No ar" preenchido).
- Acrescentar é sempre "Criar …" em `primary` com `IconPlus`; pegar do livro vem ao lado em `secondary`.

### IconButton e TextButton
- **`IconButton`:** 32px, fundo `--raised`, borda `--line`, raio `sm`; hover `--hover` com ícone `--brand`. Sempre com `label` (vira `aria-label` e dica).
- **`TextButton`:** fantasma em Libre Franklin 600 13px, sem sublinhado; tons `ink` (texto) e `manila` (marca); hover `--brand-soft`.

### Campos (`TextField`, `FormControls`, `NumberField`, `SearchField`, `Stepper`, `select`)
Material único `fieldBase` (`components.module.scss`), composto por todo campo: fundo `--bg`, borda `--line`, raio `md`, Libre Franklin 500 15px, cursor `--brand`; hover borda `--line-strong`; foco com anel manila e borda transparente; desativado com os tokens de desativado. `SearchField` tem o × num quadradinho com hover. `Stepper` e o − / + do `NumberField stepLabel` são botões de ícone. A lista do `select` (`::picker(select)`) é superfície com raio `md`, sombra `lg` e opção em hover `--hover`. O editor rico (BlockNote/Mantine) roda no tema escuro com as variáveis `--bn-*` apontando para os tokens (`richEditor.module.scss`).

### Card (`Card.tsx`, antigo `PaperCard`)
Superfície `--surface`, borda `--line`, raio `lg`, 16px de respiro; cabeça com o título (600 14px, ou 700 20px com `title`) e filete `--line`. `editor` troca o corpo pelo formulário (`InlineEditor`), nunca em janela.

### Cartão único (`EntryCard.tsx`)
Ataque, ritual, item, habilidade, poder, trilha, melhoria e condição usam a mesma peça, na ficha e nas gavetas: superfície com borda `--line` e raio `md`, cabeça clicável (hover `--hover` e borda `--line-strong`) com o selo do tipo (44px, raio `sm`, material do tipo: classe/ataque em `--raised`, trilha em `--brand`, origem em `--line-strong`, poder em `--color-carbon`, item e condição em `--hover`), nome em 700 17px e resumo em `--muted`. Aberto, os dados em blocos com rótulo em cima e a descrição embaixo; ações no pé sobre `--raised`. Toda entrada que a pessoa pôs na ficha tem Editar e Remover (com Desfazer).

### Notice, EmptyState, Tags
- **`Notice`:** superfície `--raised`, borda, raio `md`, ícone (`IconInfoCircle`, ou `IconAlertTriangle` em `alert`) num quadrado `--brand-soft`; ações com `Button`. Altura limitada ao conteúdo.
- **`EmptyState`:** superfície com borda e raio `lg`, selo do ícone em quadrado `--brand-soft`, título 700 20px, texto `--muted` e um `Button`. `bare` tira a superfície.
- **`Tags` / `Tag`:** etiqueta raio `sm`, 600 13px. `Tag` em `--brand-soft`/`--brand` (ex.: "Só nesta mesa"); a lista `Tags` usa a neutra (`--raised`, borda `--line`).

### PageHeader, PageTabs, Cabinet
- **`PageHeader`:** título 700 até 28px, dica `--muted`, ações à direita.
- **`PageTabs`** (e `KindPicker`): pílulas com contador em etiqueta; atual em `--brand` com `--on-brand`.
- **`Cabinet`** (celular): gatilho `--raised` raio `md`; gavetas em grade 2 colunas, cada uma um bloco `--raised` com hover, a atual em `--brand`.
- **`Choice`** (`PaperControls`): controle segmentado sobre `--bg` com borda e raio `md`; segmentos raio `sm`, o escolhido em `--brand`.

### Camadas flutuantes
`Dialog`/`ConfirmDialog`, `OptionsMenu`, `Tooltip`, `FilterPopover`, `Toaster` (sonner) e `CommandPalette` (cmdk): superfície `--surface` (dica em `--raised`), borda, raio `lg` (dica `sm`), `--shadow-lg`. Item de menu com hover `--hover`; item `danger` em `--danger`. `ConfirmDialog tone="danger"` para confirmações destrutivas.

### Listas e cartões clicáveis
- **`IndexList`:** linhas raio `sm`, hover `--hover`, atual em `--brand-soft` com o nome em `--brand`; ícone em quadrado `--brand-soft`.
- **`BrowseCard`** (lista e grade, Agentes/Bestiário/Campanhas): superfície com borda e raio `lg`, hover de borda `--line-strong`; selo em estêncil sobre `--brand-soft`; barras de vitais em pílula; ações fora da superfície clicável, visíveis sem hover.
- **`ViewSwitch`** e botão de filtros: segmentado e botão secundário; filtro ativo em `--brand-soft`.

### Mesa (aparência)
Barra, trilho, dock e painéis seguem os mesmos tokens e raios; a aba de cena no ar leva a pílula vermelha "no ar". O palco (SVG) usa `canvasTheme.ts`. Motion nunca entra na mesa.

### Impressão
`PrintSheet` sai em tinta sobre branco: dentro de `.charactersPrint` os tokens de tela são redefinidos para `--print-ink`/`--print-paper`, então qualquer componente aninhado (pentágono de atributos) imprime certo. `@page` A4 em pé.

### Movimento
- **Motion** (`motion/react` 14.7.1) só para estrutura (entrar e sair, altura, leque), com `MotionConfig reducedMotion="user"` e a preferência "Sempre reduzir" (`data-reduce-motion`).
- **Ícones animados** em CSS puro (`styles/_icon-motion.scss`): todo ícone do Tabler anima no hover ou foco do botão, link, aba ou rótulo que o contém, só com mouse fino e sem movimento reduzido, por `translate`/`rotate`/`scale`; cada ícone tem um movimento que diz o que faz (o dado capota, a lixeira levanta a tampa, o lápis rabisca, o mais e o × giram); ícone sem movimento próprio "assenta".
- Transições de estado em `--duration-state` (180ms) com `--ease-out`; momentos em `--duration-moment` (320ms).

## Do's and Don'ts

### Do
- Usar os tokens de `base.scss` e os componentes do kit; apagar a cópia local quando um componente cobre o padrão.
- Dar hover, foco e desativado a todo elemento clicável, com hover dentro de `@media (hover: hover)`.
- Manter uma ação `primary` por grupo e deixar o resto `secondary` ou `ghost`.
- Conferir contraste de 4,5:1 em texto sobre cada fundo em que aparece, inclusive os tingidos.

### Don't
- Não usar papel claro, Courier na interface, caixa-alta nem cantos retos em controles.
- Não usar vermelho preenchido para nada além de "no ar"; destrutivo é `--danger` em texto e contorno.
- Não usar barra numa lateral só de caixa arredondada nem sombra dura deslocada; use fundo tingido, borda inteira ou ícone.
- Não escrever cor, fonte ou raio solto numa tela; se faltar um valor, ele vira token.
- Não depender de hover para mostrar uma ação no toque.
- Não usar logotipos ou identidade visual oficial de Ordem Paranormal / Ordo Realitas.

### Login social (Google e Discord)
Os botões seguem as regras de marca de cada provedor, e não a paleta do DiceNode: são os únicos lugares com Roboto e com o Blurple. Um por linha, em largura total, os dois com o mesmo tamanho e formato (40px, cantos de 4px). Google no tema claro das diretrizes ("Continuar com o Google"); Discord em Blurple `#5865F2` ("Continuar com o Discord"). Os logos são os arquivos oficiais, sem edição, em `src/assets/brands`.
