# Visual B1: paleta, hover e kit de componentes

Data: 2026-11-28. Comparativo das opções em `handoff/visual-b1/prototipo.html` (colunas B1 e B).

## Intenção

O dono quer três coisas que hoje faltam no app:

1. **Hover que aparece.** Hoje quase não existe, e o que existe é invisível: o botão `plain` vai de `#232427` para `#2c2d31` no hover.
2. **Uma paleta nova a partir da manila (`#d6c194`).** O tampo grafite com manila e papel não dá contraste nem destaque.
3. **Componentes arredondados, modernos e com fundo.** Hoje tudo é quadrado (`border-radius: 0`) e quase nada tem fundo.

Este documento cobre só esses três itens, que juntos formam o sistema visual. Forja, Editor da Forja e a mesa são projetos seguintes, cada um com conversa própria, porque o dono também quer mudar como essas telas funcionam, não só a aparência.

## Decisões do dono

- **Direção B1 "Grafite":** app moderno escuro, com a manila como cor da marca.
- **Sem papel claro em nenhuma tela.** Ficha, Arquivo, Catálogo, diálogos e menus viram superfícies escuras.
- **Libre Franklin em toda a interface.** O Courier em caixa-alta sai de botões e rótulos. O Saira Stencil fica só nos números (VD, NEX, prazos, contagens grandes).
- **O vermelho continua significando só "no ar".**
- **Estilo segue em SCSS Modules**, com tokens completos e um kit de componentes com variantes. Sem Tailwind e sem dependência nova.
- **Migração "apelidos primeiro, nomes depois"** (abaixo).

## Metas

- Todo elemento clicável tem hover visível, foco visível e estado desativado claro.
- Uma escala única de cor, tipo, espaço, raio e sombra. As telas não escrevem cor, fonte ou raio fora dela.
- Os componentes do kit cobrem os padrões repetidos, e as telas param de redesenhar botão, linha, cartão e aba.
- O SCSS das telas encolhe à medida que cada tela passa para o kit.

## Fora do escopo

- O redesenho de estrutura e UX de Forja (`screens/Forge`), Editor da Forja (`screens/ForgeEditor`) e mesa (`TabletopEditor`, `CloudTabletop`, `GuestTabletop`, tela dos jogadores), que fica para os próximos projetos. **Decisão do dono: todas as telas mudam de aparência neste projeto**, inclusive essas: elas recebem os tokens, o kit e o hover como as outras, só sem mexer no layout nem no fluxo.
- As cores do palco (`utils/tabletop/stage/canvasTheme.ts`).
- O tema claro. O app continua só escuro.

## Anti-metas (seria um fracasso mesmo funcionando)

- Hover que só se nota com atenção.
- Duas aparências convivendo no fim (telas no papel antigo ao lado de telas B1).
- Quebrar a impressão da ficha: o `PrintSheet` continua tinta escura sobre branco.
- Vermelho usado para qualquer coisa além de "no ar".
- Texto apagado abaixo de 4,5:1 sobre o fundo em que aparece.

## Abordagens consideradas

1. **Apelidos primeiro, nomes depois (escolhida).** Os tokens novos entram no `base.scss` e os antigos passam a apontar para eles, então o app inteiro muda de uma vez. Depois vêm o kit e, tela por tela, a troca de nomes e a remoção do CSS local. Os apelidos saem no fim. O dono vê o resultado desde o primeiro passo.
2. **Renomear tudo de uma vez.** Fica limpo de saída, mas o diff é enorme e nada aparece até tudo estar revisto.
3. **Migração por componente, com visual antigo e novo convivendo.** Descartada: deixa o app desarmônico por muito tempo, que é justamente o problema.

Também se considerou trocar o SCSS por Tailwind CSS, vanilla-extract ou Panda CSS. O dono ficou no SCSS: o app estiliza muito por estado (382 seletores `data-*`/`aria-*`), o que fica ilegível em classes utilitárias, e a regra do projeto é não trazer dependência que o instalado já resolve.

## Tokens

Ficam em `:root` no `base.scss`. Nomes curtos, sem o prefixo `--color-` dos antigos, para os dois conjuntos não se confundirem durante a migração.

### Cor (valores do comparativo, coluna B1)

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#0b0b0a` | fundo da página |
| `--surface` | `#151412` | cartão, painel, folha |
| `--raised` | `#1e1c19` | botão secundário, campo sobre superfície, item elevado |
| `--hover` | `#2a261f` | fundo de hover em superfície |
| `--line` | `#2c2924` | borda de repouso |
| `--line-strong` | `#4d4538` | borda no hover e separador forte |
| `--brand` | `#d6c194` | manila: primário, aba atual, foco, destaques |
| `--brand-hi` | `#e8d9b8` | primário no hover |
| `--brand-soft` | `#d6c19424` | fundo tingido (hover fantasma, aviso, etiqueta de número) |
| `--on-brand` | `#1a1610` | texto sobre a manila |
| `--text` | `#f4efe4` | texto principal |
| `--muted` | `#a39985` | texto secundário, dica |
| `--disabled-bg` | `#171614` | fundo desativado |
| `--disabled-text` | `#6f675a` | texto desativado |
| `--live` | `#c0312a` | "no ar" (o antigo `--color-stamp`) |
| `--live-soft` | `#f2d6cf` | texto claro de "no ar" |
| `--on-live` | `#ffffff` | texto sobre o vermelho |
| `--danger` | a definir pelo construtor | ação destrutiva (item `danger` do `OptionsMenu`) sem usar o vermelho de "no ar" |

As cores de post-it (`--color-note-*`), cortiça e marcas de terceiros (`--brand-google-*`, `--brand-discord-*`) continuam como estão.

### Tipo

- Família: `--font-sans` (Libre Franklin) em tudo; `--font-stencil` só para números; `--font-type` (Courier) sai da interface e fica só onde é conteúdo de máquina de escrever (documentos da Forja, se houver).
- Escala de 6 a 7 tamanhos em tokens (`--text-xs` … `--text-2xl`), de 12px a 28px. Os valores exatos ficam com o construtor, partindo dos que aparecem no comparativo (12, 13, 14, 15, 20, 28).
- O mixin `caps-label` (usado 149 vezes) vira o rótulo novo: Libre Franklin 600, sem caixa-alta, na escala. Trocá-lo no `_type.scss` muda os 149 usos de uma vez.

### Raio, espaço, sombra, movimento

- Raio: `--radius-sm` 8px (etiquetas, itens de lista), `--radius-md` 12px (botões, campos, abas), `--radius-lg` 16px (cartões, painéis, diálogos), `--radius-pill` 999px (abas do tipo pílula, contadores). `--radius-tab` e `--radius-tool` saem.
- Espaço: escala de 4px (`--space-1` 4px … `--space-8` 32px ou mais, a critério do construtor).
- Sombra: sobre fundo quase preto a sombra some, então popover, menu, diálogo e dica levam borda `--line` mais sombra forte. As `--shadow-*` antigas viram três: `--shadow-sm`, `--shadow-md`, `--shadow-lg`.
- Movimento: ficam `--ease-out`, `--duration-state` e `--duration-moment`.

## Regras de hover, foco e desativado

- **Todo** botão, link de navegação, aba, linha de lista clicável, cartão clicável, item de menu e botão de ícone tem hover dentro de `@media (hover: hover)`.
- O hover muda pelo menos duas coisas, ou só o fundo quando a troca de fundo é forte (de transparente para `--hover` ou `--brand-soft`). Referências do comparativo:
  - primário: `--brand` → `--brand-hi` e anel `0 0 0 4px var(--brand-soft)`;
  - secundário: `--raised` → `--hover`, borda `--line` → `--line-strong`;
  - fantasma: transparente → `--brand-soft`;
  - aba: `--muted` → `--text`, fundo `--hover`, borda `--line-strong`; aba atual em `--brand` com `--on-brand`;
  - linha de lista: transparente → `--hover`;
  - botão de ícone: `--raised` → `--hover` com ícone em `--brand`.
- Foco: `outline: 2px solid var(--brand); outline-offset: 2px` em tudo (já é o padrão do `base.scss`; os componentes que trocam a cor do contorno para `--color-ink` passam a usar a manila).
- Desativado: `--disabled-bg` e `--disabled-text`, sem hover.
- Telas de toque: nada depende de hover para funcionar.
- O bloco `prefers-contrast: more` do `base.scss` é refeito para os tokens novos (`--muted` → `--text`, `--line` → `--line-strong`).

## Kit de componentes

Todos em `src/components/`, estilos em `components.module.scss`. Os nomes atuais ficam, menos quando indicado.

| Componente | O que muda |
|---|---|
| `Button` | Tons `primary`, `secondary`, `ghost`, `live`, `danger`. Mapa dos antigos: `ink` → `primary`, `outline` → `secondary`, `plain` → `secondary` no tampo, `live` → `live`. Os chamadores são atualizados. Tamanhos `sm` e `md` se houver uso para dois. |
| `IconButton`, `TextButton` | Fundo `--raised` e hover; o `TextButton` vira fantasma em Libre Franklin (o sublinhado sai). |
| `PageHeader` / `PageTitle` | Título em Libre Franklin 700 na escala, dica em `--muted`, ações à direita com `Button`. |
| `PageTabs` (e o `KindPicker`, que só o usa) | Abas em pílula como no comparativo B1, com contador em etiqueta. O `Cabinet` do celular segue a mesma aparência. |
| `Notice` | Superfície `--raised` com borda, ícone em quadrado `--brand-soft`, ações com `Button`. Tons `info` e `warning` se houver uso. |
| `PaperCard` → `Card` | Superfície `--surface`, borda `--line`, raio grande. O modo `editor` continua. O nome muda porque não há mais papel. |
| Campos (`TextField`, `FormControls`, `NumberField`, `SearchField`, `Stepper`, `select` do `base.scss`) | Fundo `--bg` sobre superfície, borda `--line`, raio médio, foco em `--brand`. O `fieldPaperField` sai. A lista do `select` (`::picker(select)`) fica escura. |
| `Tags` / `Tag` | Etiqueta em `--brand-soft` com texto `--brand`, ou neutra em `--raised`. |
| `IndexList`, `EntryLine`, `BrowseCard`, `EntryCard` | Linha e cartão clicáveis com o hover de lista. |
| `Dialog` / `ConfirmDialog`, `OptionsMenu`, `Tooltip`, `FilterPopover`, `Toaster`, `CommandPalette` | Superfície `--surface` com borda e `--shadow-lg`, raio grande. Item de menu com hover de lista; `danger` com o token novo. |
| `EmptyState` | Sai a pauta; vira superfície com o texto e um `Button`. |

O construtor pode juntar ou criar componentes quando o mesmo padrão se repetir em telas (por exemplo uma `ListRow`), seguindo a regra do `CLAUDE.md` de componentes reutilizáveis.

## Migração em fases

1. **Tokens e apelidos.** Tokens novos no `base.scss`. Os antigos de tampo apontam para os novos (`--color-desk` → `--bg`, `--color-desk-raised` → `--raised`, `--color-manila` → `--brand`, `--color-manila-muted` → `--muted`, `--color-manila-line` → `--line-strong`, `--color-stamp` → `--live`, e assim por diante). O fundo da página perde o degradê e vira `--bg`. O `caps-label` vira o rótulo novo.
   - **Papel e tinta não dá para apelidar um a um**, porque `--color-paper` é ao mesmo tempo texto no tampo e fundo das folhas, e `--color-ink` é texto no papel e fundo do botão `ink`. Nesta fase eles são trocados **pela propriedade em que aparecem**: em `color`, `--color-paper` e `--color-ink` viram `--text`; em `background`, `--color-paper` e `--color-paper-field` viram `--surface`/`--bg` e `--color-ink` vira `--brand`; em `border`/`outline`, viram `--line`/`--brand`. O mesmo para `--color-ink-soft` (→ `--muted`) e `--color-paper-edge` (→ `--line`). Os casos que a regra de propriedade não resolver são corrigidos olhando a tela.
   - O `PrintSheet` e o `@media print` ganham cores fixas de tinta e branco, fora dos tokens da tela.
   - Ao fim da fase, o app inteiro está em B1, ainda com os componentes antigos.
2. **Kit de componentes.** Cada componente da tabela acima, com hover, foco e desativado. Os chamadores do `Button` passam para os tons novos.
3. **Telas, uma por vez.** Para cada tela do app, sem exceção: trocar os nomes antigos pelos tokens, usar o kit e apagar o CSS local que o kit substituiu, conferindo por captura. Ordem sugerida: shell e mural (`AppShell`), Campanhas e página da campanha, Agentes e ficha, Arquivo, Catálogo e Homebrew, Membros e convites, Perfil e Configurações, Lixeira, auth e páginas legais, entrada (`/`), Forja, Editor da Forja, mesa (barra, trilho, painéis, diálogos) e tela dos jogadores. Na Forja e na mesa muda só a aparência; layout e fluxo ficam como estão.
4. **Fechamento.** Apagar todos os apelidos antigos, inclusive `fieldPaperField` e `sheet*`, escrever o `DESIGN.md` novo a partir do que foi entregue (`/impeccable document`) e atualizar a seção "Visual" do `CLAUDE.md`.

Cada fase termina com `npm run check` passando e com capturas das telas a 1440px e 390px.

## Verificação

- `npm run check` (tipos, lint, prettier, Vitest) e os E2E existentes.
- Capturas antes e depois das telas principais (as specs em `.impeccable/review/shots/` servem de base).
- `impeccable detect` nos arquivos mudados, sem achado de contraste novo.
- Conferência manual do hover em cada componente do kit, com mouse e teclado.
- Impressão da ficha (Ctrl+P) igual à de hoje.

## Decisões tomadas na revisão (escolhas do autor, o dono pode corrigir)

- **`fieldPaperField` e as classes `sheet*`:** na fase 2 elas passam a desenhar o campo e a folha B1 e continuam existindo como apelido enquanto alguma tela as compõe. Saem na fase 4.
- **Forja e mesa:** recebem tokens, kit e hover como as outras telas; o que não muda é estrutura, layout e fluxo.
- **Tons do `Button` nos chamadores:** `ink` → `primary`; `outline` e `plain` → `secondary` (os dois viram um só de propósito, porque a diferença era papel × tampo, que deixou de existir); `ghost` para ações de pouca ênfase em barras e listas, onde hoje há `TextButton` ou `plain` repetido em cada linha; `danger` só para ações destrutivas (Excluir de vez, Excluir a conta, apagar cena no ar), inclusive o botão de confirmar do `ConfirmDialog` nesses casos.
- **`--danger`:** fica na família do vermelho, como já é hoje no item `danger` do `OptionsMenu`, mas só como texto e contorno; "no ar" é o único vermelho preenchido.
- **Contraste:** estados desativados ficam isentos (como no WCAG). `--muted` e o texto em `--brand` sobre `--brand-soft` precisam de 4,5:1 sobre todos os fundos em que aparecem (`--bg`, `--surface`, `--raised`, `--hover`); se não passarem, o tom é ajustado dentro do B1.
- **Impressão:** antes da fase 1 o construtor salva um PDF da ficha impressa como referência. As regras de impressão do `pages.module.scss` só escondem o mural e a barra e não dependem de cor.
- **Fontes:** pesos novos da Libre Franklin podem ser carregados (não é dependência nova). O Courier Prime continua carregado até o projeto da Forja decidir.
- **Editor rico, avisos e paleta:** BlockNote/Mantine passam para o tema escuro do próprio Mantine com as cores B1; `sonner` (`Toaster`) e `cmdk` (`CommandPalette`) entram no kit como superfícies.
- **Testes:** o construtor confere se algum E2E depende de texto em caixa-alta e regenera capturas de referência, se existirem, em cada fase.

## Fica com o construtor

- Os valores exatos da escala de tipo, de espaço e de sombra, e do token `--danger`, mantendo o contraste mínimo.
- Pequenos ajustes de tom nos tokens de cor, se uma tela real mostrar um problema que o comparativo não mostrou, sem sair do B1.
- Se `Button` precisa de dois tamanhos.
- A divisão de cada fase em passos.
