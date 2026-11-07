# CLAUDE.md

`dicenode-web` é o front-end do DiceNode: uma mesa virtual de RPG (foco em Ordem Paranormal) para o mestre conduzir a sessão e projetar a cena para os jogadores. Ele substitui o `Things-of-the-mester` e fala **só** com o backend Go.

- **Backend:** `C:\Users\Eduardo\Documents\Projetos\DiceNode\dicenode-api`. Erros chegam como `{error:{code,message,details}}`; 409 com `code: "conflict"` é conflito de revisão.
- **Referência:** `C:\Users\Eduardo\Documents\Projetos\Things-of-the-mester\Things-of-the-mester\src`. É o app antigo: o código sólido dele é copiado e o resto é reescrito. O visual antigo serve só como anti-referência.
- **Plano completo:** `C:\Users\Eduardo\.claude\plans\era-dicenode-web-queria-manter-zany-hickey.md`.

## Comandos

```bash
npm run dev        # Vite
npm run build      # tsc -b && vite build
npm run check      # tsc -b, eslint, prettier --check, vitest
npm run test:e2e   # Playwright no Chrome instalado (channel "chrome"), servidor na porta 4175
npm run format     # prettier --write .
```

## Testes

- **Vitest roda só em `src/domain/**/*.test.ts`.** Não crie testes de componente nem de `data/`; essa é uma decisão do usuário.
- O `e2e/` cobre os fluxos principais no navegador e falha com qualquer erro de console, inclusive 404.

## Arquitetura

```
src/
  app/       main, router, providers, guards, error boundary
  domain/    regras sem UI: mesa (tipos, normalize, cenas, comandos/undo, geometria), dados, Ordem, bestiário, ficha
  data/      api, session, local (IndexedDB), assets, sync, live, audio
  editor/    store, persistence, stage (layers, tools, viewport, fog), panels, inspectors, shortcuts
  features/  auth, campaigns, library, bestiary, characters, invites, settings, trash, player
  ui/        design system
  styles/    tokens.css (do DESIGN.md), base.css
```

**Regras de dependência**

- `domain` não importa React, `data` nem `ui`.
- `data` não importa UI. Avisos ao usuário saem como eventos, e quem os mostra é a UI.
- Cada `features/*` tem as próprias páginas e queries.
- O editor fica dividido por responsabilidade; nada de arquivos-monstro como o `EditorApp` antigo.
- As cores do canvas vêm dos tokens (`editor/stage/canvasTheme.ts`), nunca de valores fixos.

## Modelo da mesa (`domain/tabletop`)

- **O documento é `scenes[]` + `activeSceneId`.** A cena ativa não é mais repetida na raiz, como era no app antigo. Leia a cena por `activeScene()`, `playerScene()` ou `findScene()`, e atualize por `updateScene()`.
- **A `version` continua `2`.** O Go só aceita snapshots com `version` 1 ou 2. O `normalizeTabletopDocument` lê os dois formatos antigos: a projeção na raiz, que é ignorada quando existe `scenes`, e o documento sem `scenes`, cuja raiz vira a "Cena 1". Assim, um JSON exportado pelo app antigo importa direto.
- **Atualizações são imutáveis e por referência.** Um campo que não mudou mantém a mesma referência, e é isso que o diff de persistência e a projeção ao vivo comparam.
- **Undo/redo (`commands.ts`).** Use `patch-token`, `patch-object`, `patch-scene` (qualquer campo da cena; abrir uma porta muda `doors` e `fog` num comando só), `append-fog-stroke` e `append-draw-stroke`. O `structural` é para cenas criadas, removidas ou reordenadas, título e bibliotecas.
- **`initiative` e `playerSceneId` ficam fora do histórico de propósito.** Um Ctrl+Z não deve mudar a ordem de combate nem o que os jogadores estão vendo.
- **Portas e templates têm exatamente dois pontos** (`Segment`). A normalização descarta os que não têm.
- **Leitores de entrada não confiável ficam em `domain/read.ts`.** Não recrie `isRecord`, `clamp` ou `readText` em outro módulo.

## Convenções

- **Sem comentários no código**, inclusive nos arquivos de configuração.
- **Texto da interface em pt-BR**, com acentuação correta.
- **Visual pela skill impeccable.** Depois que existirem, o `PRODUCT.md` e o `DESIGN.md` mandam; uma tela nova herda o mundo visual registrado.
- **ESLint fica na linha 9:** o `eslint-plugin-jsx-a11y` 6.10 não suporta o ESLint 10.
- **Dependência nova só quando a plataforma ou o que já está instalado não resolve.**
- **Variável de ambiente:** só `VITE_API_BASE_URL`. Sem ela, o app roda só em modo convidado (`/guest`), offline.

## Fluxo git

- Uma fase do plano por vez, em `issue/N-resumo` a partir da `dev`. Eu só edito arquivos.
- No fim de cada fase sai um `.migration/issue-N.ps1` (PowerShell, ignorado pelo git) que o usuário roda com `powershell -ExecutionPolicy Bypass -File .migration\issue-N.ps1`.
- `.gitattributes` fixa LF em todos os arquivos.
