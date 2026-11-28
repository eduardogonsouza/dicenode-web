# Visual B1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** trocar o visual do app inteiro para a paleta B1 "Grafite" (escuro, manila como marca), com hover visível em tudo e um kit de componentes arredondados.

**Arquitetura:** tokens novos no `base.scss`; os tokens antigos de tampo viram apelidos dos novos, e os de papel/tinta são reescritos pela propriedade em que aparecem. Depois o kit de componentes é refeito, cada módulo de estilo passa para os tokens e o kit (apagando o CSS local substituído), e no fim os apelidos saem.

**Stack:** React 19, SCSS Modules (`src/styles/`), Base UI, BlockNote/Mantine, Vitest, Playwright.

**Spec:** `handoff/visual-b1/spec.md` (ler junto; este plano não repete as tabelas de tokens, tons e componentes de lá).

## Restrições globais

- Valores de cor exatamente os da tabela "Tokens › Cor" da spec (`--bg #0b0b0a`, `--surface #151412`, `--raised #1e1c19`, `--hover #2a261f`, `--line #2c2924`, `--line-strong #4d4538`, `--brand #d6c194`, `--brand-hi #e8d9b8`, `--brand-soft #d6c19424`, `--on-brand #1a1610`, `--text #f4efe4`, `--muted #a39985`, `--disabled-bg #171614`, `--disabled-text #6f675a`, `--live #c0312a`, `--live-soft #f2d6cf`, `--on-live #ffffff`). Ajuste de tom só se o teste de contraste da Task 1 falhar, e dentro do B1.
- Sem dependência nova. Libre Franklin já é variável (`@fontsource-variable/libre-franklin`): todos os pesos existem.
- Sem papel claro na tela; Libre Franklin em toda a interface; Saira Stencil só em números; vermelho preenchido só para "no ar".
- Sem comentários no código; texto da interface em pt-BR.
- Estilos só em `src/styles/*.module.scss` e `base.scss`, com aninhamento `&`, como hoje.
- Todo hover dentro de `@media (hover: hover)`; nada depende de hover para funcionar no toque.
- Antes de editar UI, carregar `/impeccable` e ler `reference/craft-floor.md` (regra do dono). Depois de cada task, `impeccable detect --json <arquivos mudados>`.
- Git: nenhum `git add`, commit ou branch (regra do dono). O passo final de cada task é só anotar os arquivos mudados; o script de commits sai na Task 15.
- Vitest só para regra pura (`src/tests/unit/`, mesma estrutura de pastas, import por `@/`); nada de teste de componente.

## Review Focus

1. **Texto sobre fundo tingido** (aviso, etiqueta de número, aba em hover, linha em hover): a pessoa espera ler sem esforço. Coberto pelo teste de contraste da Task 1, que compõe `--brand-soft` sobre cada superfície.
2. **Ficha impressa (Ctrl+P):** a pessoa espera a mesma ficha de tinta sobre branco de hoje. Coberto pela comparação com o PDF de referência na Task 2.
3. **Telas de toque:** ação que hoje só aparece no hover (ou que depende do hover para ser achada) tem de aparecer sem ele. Coberto pela conferência a 390px com toque emulado nas Tasks 8 e 14.
4. **Alto contraste e cores forçadas** (`prefers-contrast: more`, `forced-colors: active`): botões que só se distinguem pelo fundo somem em cores forçadas. Coberto na Task 3 (borda transparente de 1px em todo tom) e na Task 1 (bloco `prefers-contrast` refeito).
5. **Sobras do visual antigo** (nome antigo, Courier, caixa-alta, raio zero esquecidos numa tela pouco visitada): a pessoa espera um app só. Coberto pelo teste de tokens legados da Task 15.

---

## Fase 1 · Tokens

### Task 1: Tokens novos, apelidos e teste de contraste

**Files:**
- Create: `src/utils/color/contrast.ts`
- Create: `src/tests/unit/color/contrast.test.ts`
- Create: `src/tests/unit/styles/tokens.test.ts`
- Modify: `src/styles/base.scss` (bloco `:root` das linhas 3-76, `:root` das 179-195, `::selection`, `select`/`::picker(select)`, `prefers-contrast`)
- Modify: `src/styles/_type.scss` (`caps-label`)

**Interfaces:**
- Produces: `contrastRatio(foreground: string, background: string): number` e `blend(top: string, bottom: string): string` (top `#rrggbbaa` sobre bottom opaco, devolve `#rrggbb`), em `@/utils/color/contrast`. Tokens novos em `:root` com os nomes da spec, mais `--danger`, `--text-*`, `--space-*`, `--radius-sm|md|lg|pill`, `--shadow-sm|md|lg`, `--print-ink #1c1915`, `--print-paper #ffffff`.

- [ ] **Step 1: Testes do contraste**

```ts
expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
expect(blend("#ffffff80", "#000000")).toBe("#808080");
expect(blend("#d6c19400", "#151412")).toBe("#151412");
```

- [ ] **Step 2: Teste dos tokens**

`tokens.test.ts` lê `src/styles/base.scss` (`readFileSync` a partir de `process.cwd()`), pega o primeiro bloco `:root` e os pares `--nome: #hex`. Casos, todos `>= 4.5`:
- `--text` e `--muted` sobre `--bg`, `--surface`, `--raised`, `--hover`;
- `--brand` sobre `--bg`, `--surface`, `--raised` e sobre `blend(--brand-soft, --surface)` e `blend(--brand-soft, --raised)`;
- `--text` sobre `blend(--brand-soft, --surface)`;
- `--on-brand` sobre `--brand` e `--brand-hi`;
- `--on-live` sobre `--live`;
- `--danger` sobre `--surface` e `--raised`.

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run src/tests/unit/color src/tests/unit/styles`
Expected: FAIL (módulo e tokens ainda não existem).

- [ ] **Step 4: Implementar `contrast.ts` (luminância relativa do WCAG 2.x) e os tokens**

No `base.scss`:
- tokens novos da spec no `:root`;
- apelidos: `--color-desk`, `--color-desk-deep`, `--color-board`, `--color-board-edge` → `--bg`; `--color-desk-glow`, `--color-folder` → `--surface`; `--color-desk-raised` → `--raised`; `--color-desk-line`, `--color-folder-edge` → `--line`; `--color-manila`, `--color-manila-text` → `--brand`; `--color-manila-muted`, `--color-chalk-dim` → `--muted`; `--color-manila-line`, `--color-rule` → `--line-strong`; `--color-chalk` → `--text`; `--color-stamp`, `--color-stamp-ink` → `--live`; `--color-stamp-light` → `--live-soft`; `--color-stamp-bright` → `--danger`; `--color-on-stamp` → `--on-live`;
- papel e tinta (`--color-paper*`, `--color-ink*`) ficam com os valores de hoje até a Task 2;
- fundo da página: `background: var(--bg)`, sem o degradê;
- `::selection`, `select` (seta em `--text`) e `::picker(select)` (superfície, borda `--line`, `--radius-md`, `--shadow-lg`, opção em hover `--hover`) com os tokens novos;
- `prefers-contrast: more`: `--muted: var(--text)`, `--line: var(--line-strong)`.

`caps-label` passa a: `font: 600 #{max($size, 12px)}/#{$line-height} var(--font-sans)`, sem `letter-spacing` e sem `text-transform`. A assinatura não muda, então os 149 usos continuam compilando.

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/tests/unit/color src/tests/unit/styles`
Expected: PASS. Se um par de contraste falhar, ajustar o tom do token (só `--muted` ou `--danger` devem precisar) e anotar o valor final na spec.

- [ ] **Step 6: Conferir**

Run: `npm run check`. Expected: PASS.
Capturas: `npx playwright test -c telas.config.ts` e `-c playwright.config.ts parte2.spec.ts` dentro de `.impeccable/review/shots`; o tampo e os botões do tampo já aparecem em B1, as folhas ainda claras.

- [ ] **Step 7: Anotar arquivos mudados** (sem commit).

### Task 2: Papel e tinta reescritos pela propriedade; impressão fixada

**Files:**
- Modify: todos os `src/styles/*.module.scss` que usam `--color-paper*`, `--color-ink*`, `--paper-ruling`
- Modify: `src/styles/base.scss` (remover `--color-paper*`, `--color-ink*`, `--paper-ruling` do `:root`)
- Modify: `src/screens/Archive/components/Portrait.tsx` (`--color-chalk` → `--text`)
- Create (descartável, fora do repo): script Node no scratchpad que faz a reescrita

**Interfaces:**
- Consumes: tokens e `--print-ink`/`--print-paper` da Task 1.
- Produces: nenhum uso de `--color-paper*`, `--color-ink*` ou `--paper-ruling` em `src/`.

- [ ] **Step 1: Referência da impressão**

Com `npm run local`, abrir uma ficha (`/fichas/:id`), imprimir para PDF e salvar em `.impeccable/review/print-antes.pdf`.

- [ ] **Step 2: Escrever o script de reescrita**

Para cada declaração, decide pelo nome da propriedade:

| Propriedade | `paper` | `paper-field`, `paper-field-focus` | `paper-edge` | `ink` | `ink-soft` | `ink-hover` |
|---|---|---|---|---|---|---|
| `color`, `fill`, `caret-color`, `text-decoration-color` | `--text` | `--text` | `--muted` | `--text` | `--muted` | `--text` |
| `background`, `background-color` | `--surface` | `--bg` | `--line` | `--brand` | `--raised` | `--brand-hi` |
| `border*`, `stroke`, `box-shadow` | `--line` | `--line` | `--line` | `--line-strong` | `--line` | `--line-strong` |
| `outline*` | `--brand` | `--brand` | `--brand` | `--brand` | `--brand` | `--brand` |

Regras extras:
- num bloco cujo `background` vira `--brand`, o `color` do mesmo bloco vira `--on-brand`;
- `var(--paper-ruling), ` some da lista de fundos;
- **dentro de `@media print` e nas classes usadas por `src/components/PrintSheet.tsx`**, tinta vira `--print-ink` e papel vira `--print-paper`, sem as regras acima.

O script imprime cada declaração que não se encaixou (propriedade fora da tabela, `color-mix`, gradiente) para revisão manual.

- [ ] **Step 3: Rodar o script e revisar a lista de sobras à mão**

- [ ] **Step 4: Conferir que nada sobrou**

Run: `grep -rnE "color-(paper|ink)|paper-ruling" src`. Expected: nenhuma linha.

- [ ] **Step 5: Conferir telas e impressão**

`npm run check` passa. Capturas como na Task 1: nenhuma folha clara, nenhum texto escuro sobre fundo escuro (procurar especificamente ficha, Arquivo, Catálogo, diálogos, menus). Imprimir a mesma ficha e comparar com `print-antes.pdf`: mesma tinta sobre branco.

- [ ] **Step 6: Anotar arquivos mudados.**

---

## Fase 2 · Kit de componentes

Cada task desta fase muda o componente em `src/components/` e o estilo dele em `components.module.scss`, segue os estados da seção "Regras de hover, foco e desativado" da spec e termina com `npm run check`, `impeccable detect` nos arquivos mudados e capturas a 1440px e 390px.

### Task 3: Button, IconButton e TextButton

**Files:**
- Modify: `src/components/Button.tsx`, `IconButton.tsx`, `TextButton.tsx`, `src/styles/components.module.scss` (`.button*`, `.iconButton*`, `.textButton*`)
- Modify: os 85 arquivos que usam `tone=` ou `buttonClass(` (hoje: `ink` 67, `outline` 56, `plain` 20, `live` 2)

**Interfaces:**
- Produces: `type ButtonTone = "primary" | "secondary" | "ghost" | "live" | "danger"`; `buttonClass(tone?: ButtonTone, className?: string): string`, padrão `"secondary"`. O tipo exportado para os chamadores é esse.

- [ ] **Step 1:** Trocar o tipo e o mapa de classes; deixar o `tsc` apontar cada chamador.
- [ ] **Step 2:** Chamadores: `ink` → `primary`; `outline` e `plain` → `secondary`; trocar para `ghost` onde a ação é discreta em barra ou se repete por linha; `danger` em "Excluir de vez", "Excluir minha conta…" e apagar a cena no ar.
- [ ] **Step 3:** Estilos dos cinco tons conforme a spec, raio `--radius-md`, Libre Franklin 600 14px sem caixa-alta, altura mínima 40px (o `--control-height` do toque continua valendo), borda `1px solid transparent` em todos os tons (cores forçadas). `IconButton` com fundo `--raised`, borda `--line`, hover `--hover` e ícone `--brand`. `TextButton` vira fantasma sem sublinhado, mantendo a API (`tone` `ink`/`manila` do `TextButton` vira só um estilo).
- [ ] **Step 4:** `npm run check` passa; capturas mostram os cinco tons nos quatro estados; Tab mostra o foco manila.
- [ ] **Step 5:** Anotar arquivos mudados.

### Task 4: Campos e editor rico

**Files:**
- Modify: `components.module.scss` (`.fieldPaperField` e as 4 classes que o compõem), `characters.module.scss:15`, `TextField.tsx`, `FormControls.tsx`, `NumberField.tsx`, `SearchField.tsx`, `Stepper.tsx`, `src/components/RichEditor.tsx` (`theme="light"` na linha 142), `src/styles/richEditor.module.scss`

- [ ] **Step 1:** `.fieldPaperField` passa a desenhar o campo B1 (fundo `--bg`, borda `--line`, `--radius-md`, foco `--brand`, desativado com os tokens de desativado), mantendo o nome até a Task 15.
- [ ] **Step 2:** `RichEditor` com `theme="dark"` e as variáveis do tema do BlockNote/Mantine apontando para os tokens B1 em `richEditor.module.scss`.
- [ ] **Step 3:** Conferir no toque (390px) que o `font-size: 16px !important` dos inputs continua valendo.
- [ ] **Step 4:** `npm run check`; capturas da ficha (Descrição), Configurações e homebrew.
- [ ] **Step 5:** Anotar arquivos mudados.

### Task 5: Card, Notice, EmptyState e Tags

**Files:**
- Rename: `src/components/PaperCard.tsx` → `src/components/Card.tsx` (30 arquivos importam)
- Modify: `Notice.tsx`, `EmptyState.tsx`, `Tags.tsx`, `components.module.scss` (`.paperCard*` → `.card*`, `.notice*`, `.emptyState*`, `.tags*`)

**Interfaces:**
- Produces: `Card` com as mesmas props do `PaperCard` (inclusive `editor`).

- [ ] **Step 1:** Renomear componente, classes e imports.
- [ ] **Step 2:** Estilos conforme a tabela "Kit de componentes" da spec (Card em `--surface` com `--radius-lg`; Notice em `--raised` com ícone em quadrado `--brand-soft`; EmptyState sem pauta; Tag `--brand-soft`/`--brand` ou neutra).
- [ ] **Step 3:** `npm run check`; capturas da ficha, Lixeira vazia e Catálogo sem servidor.
- [ ] **Step 4:** Anotar arquivos mudados.

### Task 6: PageHeader, PageTabs, KindPicker e Cabinet

**Files:**
- Modify: `PageHeader.tsx`, `PageTabs.tsx`, `Cabinet.tsx`, `components.module.scss` (`.pageHeader*`, `.pageTabs*`, `.cabinet*`)

- [ ] **Step 1:** PageHeader: título Libre Franklin 700 em `--text-2xl`, dica `--muted`, ações à direita. Abas em pílula como na coluna B1 do comparativo (contador em etiqueta), com a aba atual pelo `[aria-selected="true"]`/`aria-current` que o componente já usa. O `KindPicker` não muda (só usa `PageTabs`).
- [ ] **Step 2:** `Cabinet` (celular) com a mesma aparência de pílula.
- [ ] **Step 3:** `npm run check`; capturas de Catálogo, Agentes e ficha a 1440px e 390px.
- [ ] **Step 4:** Anotar arquivos mudados.

### Task 7: Camadas flutuantes

**Files:**
- Modify: `Dialog.tsx` (e `ConfirmDialog`), `OptionsMenu.tsx`, `Tooltip.tsx`, `FilterPopover.tsx`, `Toaster.tsx`, `CommandPalette.tsx` e os estilos deles

**Interfaces:**
- Produces: `ConfirmDialog` aceita `tone?: "primary" | "danger"` para o botão de confirmar (padrão `"primary"`); os chamadores destrutivos da Task 3 passam `danger`.

- [ ] **Step 1:** Superfície `--surface`, borda `--line`, `--radius-lg`, `--shadow-lg`; item de menu com hover `--hover`; item `danger` em `--danger`.
- [ ] **Step 2:** `sonner` e `cmdk` com as mesmas superfícies.
- [ ] **Step 3:** `npm run check`; capturas de um menu, um diálogo de confirmação destrutivo, a paleta (Ctrl+K) e um aviso.
- [ ] **Step 4:** Anotar arquivos mudados.

### Task 8: Listas e cartões clicáveis

**Files:**
- Modify: `IndexList.tsx`, `EntryLine.tsx`, `BrowseCard.tsx`, `EntryCard.tsx` e estilos (`components.module.scss`, `browse.module.scss`)

- [ ] **Step 1:** Linha clicável com `--radius-sm` e hover `--hover`; cartão clicável com borda `--line-strong` no hover; selo e números em estêncil com `--brand-soft`.
- [ ] **Step 2:** Conferir a 390px com toque emulado (Playwright `hasTouch: true`) que nenhuma ação depende de hover para aparecer.
- [ ] **Step 3:** `npm run check`; capturas de Agentes, Bestiário e Campanhas em lista e grade.
- [ ] **Step 4:** Anotar arquivos mudados.

---

## Fase 3 · Telas

Para cada task desta fase, em cada arquivo listado: trocar todo `--color-*` antigo pelo token novo; trocar `font:` solto pela escala `--text-*`; trocar `border-radius: 0`/valores soltos pelos tokens de raio; apagar o CSS local que um componente do kit já cobre e usar o componente na tela; garantir hover em todo elemento clicável que sobrou. Layout e fluxo não mudam. Fim de cada task: `npm run check`, `impeccable detect` nos arquivos mudados, capturas a 1440px e 390px das telas da task, anotar arquivos.

### Task 9: Shell e campanhas

- Modify: `src/styles/pages.module.scss`, `account.module.scss`; telas `AppShell`, `Campaign`, `Campaigns`, `Members`, `Trash`, `Invite`.

### Task 10: Agentes, ficha e assistente

- Modify: `src/styles/characters.module.scss` (3.818 linhas, o maior), `browse.module.scss`; telas `Characters`, `CharacterSheet`, `Wizard`, `Players`.
- Cuidado registrado no `CLAUDE.md`: não criar outra classe chamada `.charactersTable`; o botão de rolar da estrela precisa de seletor mais específico que `.charactersStarPoint button`. A impressão continua igual ao `print-antes.pdf`.

### Task 11: Arquivo, Catálogo e Homebrew

- Modify: `archive.module.scss`, `tokenVariants.module.scss`, `catalog.module.scss`; telas `Archive`, `Catalog`, `Homebrew`.

### Task 12: Perfil, Configurações, auth, legal e entrada

- Modify: `profile.module.scss`, `settings.module.scss`, `auth.module.scss`, `legal.module.scss`, `landing.module.scss`; telas `Profile`, `ProfileEdit`, `Settings`, `SignUp`, `ForgotPassword`, `UpdatePassword`, `VerifyEmail`, `OAuthCallback`, `Legal`, `Landing`.
- A entrada é página de impacto: só aparência (cores, botões, painel), sem mexer na composição nem no `heroLoop`.

### Task 13: Forja e Editor da Forja

- Modify: `forge.module.scss`, `forgeEditor.module.scss`; telas `Forge`, `ForgeEditor`; e o literal `#d6c194` em `src/screens/ForgeEditor/index.tsx:217` passa a ler o token (`getComputedStyle` de `--brand`) ou fica, se for cor do documento e não da interface (decidir lendo o trecho).
- O conteúdo do documento (`utils/forge/catalog/`) não muda: é desenho do mestre, não interface.

### Task 14: Mesa e tela dos jogadores

- Modify: `tabletop.module.scss` (2.271 linhas), `live.module.scss`; telas `CloudTabletop`, `GuestTabletop`; componentes da mesa em `src/components/` (`TopBar`, `ToolRail`, `PanelDock`, `PanelBand`, painéis, `SelectionBar`, `ZoomControls`, `SceneTabs`, `PlayerMonitor`).
- `canvasTheme.ts` não muda. Conferir a 390px com toque emulado (trilho, dock, barra de seleção) e a tela dos jogadores numa segunda janela.

---

## Fase 4 · Fechamento

### Task 15: Apelidos fora, guarda contra sobras, documentação e script

**Files:**
- Create: `src/tests/unit/styles/legacyTokens.test.ts`
- Modify: `src/styles/base.scss` (remover apelidos e `--radius-tab`/`--radius-tool`), `src/styles/_type.scss` (remover `caps-label`), `components.module.scss` (remover `.fieldPaperField` e `sheet*` sem uso)
- Create: `DESIGN.md` (via `/impeccable document`)
- Modify: `CLAUDE.md` (seção "Visual" e as menções a papel, Courier, `PaperCard`, tons antigos do `Button`)
- Create: `.migration/issue-visual-b1.ps1` (via skill `migration-script`)

- [ ] **Step 1: Teste de sobras**

`legacyTokens.test.ts` varre `src/` (`.scss`, `.ts`, `.tsx`, fora de `src/tests`) e falha se achar qualquer um de: `--color-desk`, `--color-folder`, `--color-manila`, `--color-paper`, `--color-ink`, `--color-stamp`, `--color-board`, `--color-chalk`, `--color-rule`, `--radius-tab`, `--radius-tool`, `fieldPaperField`, `caps-label`, `text-transform: uppercase`, `border-radius: 0;`, e `var(--font-type)` fora de `forgeEditor.module.scss` (texto de documento da Forja é a única exceção da spec). Mensagem com arquivo e linha.

- [ ] **Step 2: Rodar e ver falhar** (`npx vitest run src/tests/unit/styles`), já que os apelidos ainda existem.
- [ ] **Step 3: Remover os apelidos e corrigir cada sobra que o teste apontar.** Exceção legítima (por exemplo `border-radius: 0` num canto que precisa ser reto) vira valor explícito de token ou fica fora da lista do teste com o motivo no nome do caso.
- [ ] **Step 4: Rodar e ver passar**; `npm run check` e `npm run test:e2e` passam.
- [ ] **Step 5: Varredura final:** `impeccable detect --json src/styles` sem achado novo de contraste; capturas de todas as specs em `.impeccable/review/shots/`.
- [ ] **Step 6: `DESIGN.md`** a partir do que foi entregue (`/impeccable document`) e atualização do `CLAUDE.md`.
- [ ] **Step 7: Script de commits** com a skill `migration-script` (só escreve o `.ps1`; o dono roda).
