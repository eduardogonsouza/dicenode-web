Implemente o "Visual B1: paleta, hover e kit de componentes" no repositório `dicenode-web` anexado a esta sessão (React 19 + Vite + react-router 8 + TanStack Query + zod + SCSS Modules). Responda sempre em português do Brasil.

Leia antes de começar, todos dentro de `dicenode-web`:
- `handoff/visual-b1/spec.md`: o design aprovado. Leia inteiro.
- `handoff/visual-b1/plano.md`: o plano de implementação, com 15 tarefas em 4 fases. Faça na ordem, uma de cada vez, sem começar a próxima com a verificação falhando.
- `handoff/visual-b1/prototipo.html`: o comparativo aprovado. A direção escolhida é a coluna **B1 · Grafite**; as outras colunas são só referência. Os valores de cor da spec saem dela.
- `handoff/visual-b1/CLAUDE.md`: cópia do `CLAUDE.md` do projeto, que fica fora do git. Leia inteiro: são as regras e as decisões do projeto, e valem como se estivesse na raiz. Onde ele falar do visual antigo (papel, Courier, `PaperCard`, tons antigos do `Button`), a spec manda.
- `handoff/visual-b1/DESIGN.md`: cópia do `DESIGN.md` do projeto, também fora do git. Descreve o visual **antigo** (tampo, pasta manila, papel pautado): use como referência do que existe hoje e das regras que continuam valendo (uso de cada componente, "Cartão único", lista de "Movimento"), nunca como direção visual. Onde ele divergir da spec, a spec manda.

## Como trabalhar

**Execução:**
- Use as skills do superpowers se estiverem disponíveis: `superpowers:subagent-driven-development` (preferido) ou `superpowers:executing-plans`.
- Para toda mudança de interface, use a skill `impeccable` se existir. Se não existir, siga direto as regras de qualidade da spec (contraste, hover, foco, toque, cores forçadas) e pule os passos de `impeccable detect`, registrando isso no relatório final.
- Se essas skills não existirem, siga o plano passo a passo do mesmo jeito.

**Branch e commits:**
- Trabalhe na branch `issue/visual-b1`, que já existe no GitHub com a pasta `handoff/` (`git fetch origin && git checkout issue/visual-b1`). Não crie outra branch.
- A seção "Fluxo git" do `CLAUDE.md` (não commitar, gerar `.migration/`) vale para as sessões locais do dono, não para esta: aqui siga as regras de branch e commit deste arquivo.
- Onde o plano diz "Anotar arquivos mudados (sem commit)", **faça um commit** com os arquivos da tarefa, mensagem curta em português (por exemplo "visual: tokens B1 e teste de contraste"). Um commit por tarefa; nunca um commit que misture tarefas.
- Dê push da branch depois de cada tarefa.
- Não pule hooks (`--no-verify`) nem faça force push.

**Pull request: não abra.**
- Não abra PR, nem pelo botão da sessão, nem por `gh api`. Não faça merge. Não mexa em `dev` nem em `main`.
- O dono revisa a branch `issue/visual-b1` e faz o merge ele mesmo.

**Fora do escopo aqui:**
- Tarefa 15, passo 7 (script `.migration/`): não se aplica; os commits da branch substituem o script.

**Verificação:**
- Antes de cada commit, rode `npx tsc -b`, `npx eslint .`, `npx prettier --check .` e os testes Vitest da tarefa (`npx vitest run src/tests/unit/color src/tests/unit/styles` a partir da Tarefa 1).
- Se o Vitest do projeto inteiro falhar com "Cannot read properties of undefined (reading 'config')", é um problema conhecido: rode só os arquivos da tarefa e registre no relatório.
- **Sem API:** não há `.env`, então `npm run local`/`dev`/`start` não conectam. Para ver a interface, use `npx vite` (sem API só a mesa rápida `/guest` funciona) e os E2E, que simulam a API com MSW (`src/tests/e2e/*.spec.ts`, helpers em `src/tests/e2e/support.ts`).
- **Capturas:** as specs de `.impeccable/review/shots/` citadas no plano não existem neste clone. Escreva um spec Playwright descartável fora do repositório (por exemplo em `/tmp/shots/`) que reaproveita `mockApi` e as fixtures de `src/tests/e2e/`, abre as telas da tarefa a 1440×900 e 390×844 e salva PNGs. Olhe as imagens antes de fechar cada tarefa.
- **Navegador:** o `playwright.config.ts` usa `channel: "chrome"`. Tente `npx playwright install --with-deps chrome`; se não der, use Chromium só no spec descartável e não altere o `playwright.config.ts`. Sem navegador nenhum, siga sem capturas e sem E2E e registre no relatório.
- **Impressão (Tarefa 2, passos 1 e 5):** gere o PDF da ficha com a API simulada da `src/tests/e2e/characters.spec.ts` (`page.pdf()` em Chromium headless) antes e depois da Tarefa 2 e compare. Guarde os PDFs fora do repositório.

## Regras do `dicenode-web` (o CLAUDE.md fica fora do git; valem estas)

**Texto e código:**
- Nenhum comentário no código, nem em arquivos de configuração.
- Texto da interface em português do Brasil, com acentuação correta.
- Não refatore nada fora do escopo do plano.

**Estilos:**
- SCSS Modules, todos em `src/styles/`, com as variáveis de `src/styles/base.scss` e aninhamento com `&`.
- Cada classe leva o prefixo do arquivo do componente (por exemplo `buttonRoot`, `noticeActions`).
- As animações de ícone em `styles/_icon-motion.scss` ficam como estão.

**Componentes:**
- Uma pasta por tela em `src/screens/<Tela>/`, com `components/` só do que aquela tela usa.
- O que duas ou mais telas importam vai para `src/components/` (arquivos soltos, sem subpastas).

**Testes:** Vitest só em regra pura (`*.test.ts` em `src/tests/unit/`, mesma estrutura de pastas do código, importando por `@/`). Nada de teste de componente.

**Dependências:** nenhuma nova. Libre Franklin já é variável (`@fontsource-variable/libre-franklin`), então todos os pesos existem.

**Navegador:**
- `localStorage` só por `src/utils/storage.ts`.
- `matchMedia` só por `useMediaQuery` (`src/hooks/browser.ts`).

**Ícones:** só Tabler (`@tabler/icons-react`).

**Lint:** `autoFocus` é proibido pela lint; o ESLint fica na versão 9.

**Armadilhas conhecidas:**
- O palco da mesa é SVG e as cores dele vêm de `src/utils/tabletop/stage/canvasTheme.ts`, que **não** muda neste trabalho. Motion (`motion/react`) nunca entra na mesa.
- `#root` e o `.shell` da mesa têm `isolation: isolate`; não remova, senão menus, dicas e diálogos em portal ficam por baixo.
- O Base UI desta versão marca a aba escolhida com `data-active`, não `data-selected`: no CSS use `[aria-selected="true"]`.
- Em tela de toque (`pointer: coarse`), só `<button>` (menos `role="switch"`) tem no mínimo 44px, e todo `input` é forçado a 16px com `!important` (zoom do iPhone). Campo que precisa de outro tamanho repete o tamanho com `!important` no bloco `pointer: coarse` do próprio módulo.
- Na ficha: não crie outra classe chamada `.charactersTable` (uma vez virou `display: grid` e desmontou a tabela); a regra antiga `.charactersStarPoint button` pinta botões da estrela, então o botão de rolar precisa de seletor mais específico.
- Os botões de rolagem da ficha têm o nome começando pelo texto visível ("Teste 1d20+5 de Faca"), exigência do axe no smoke.

## Ao terminar

- **DESIGN.md e CLAUDE.md (Tarefa 15, passo 6):** edite as cópias **dentro de `handoff/visual-b1/`**, nunca na raiz (na raiz os dois são ignorados pelo git).
  - Reescreva `handoff/visual-b1/DESIGN.md` para o sistema visual entregue, derivado do código final: troque o mundo antigo (tampo, pasta, papel, Courier, carimbo) e os tokens pelos da B1, e acrescente a escala, o kit de componentes, as regras de hover/foco/desativado e quando usar cada tom. Mantenha as seções que continuam verdadeiras (uso de cada componente, "Cartão único", "Movimento"), atualizando nomes como `PaperCard` → `Card`. Use `/impeccable document` se existir.
  - Atualize `handoff/visual-b1/CLAUDE.md`: a seção "Visual", e toda menção a papel, Courier, `caps-label`, `PaperCard`, `fieldPaperField`, tons antigos do `Button` e cores antigas em outras seções.
  - Durante as tarefas, se uma decisão nova merecer registro no `CLAUDE.md`, anote na cópia também.
- **Não apague a pasta `handoff/`.** O dono copia `CLAUDE.md` e `DESIGN.md` de volta para a raiz e apaga a pasta ele mesmo.
- **Relatório final (na conversa, não em PR):**
  - a lista de commits por tarefa;
  - o que não pôde ser verificado (capturas, E2E, impressão, `impeccable detect`) e por quê;
  - os valores de token ajustados por causa do teste de contraste;
  - um resumo do que mudou no `CLAUDE.md`;
  - toda decisão tomada fora do que a spec e o plano dizem.
