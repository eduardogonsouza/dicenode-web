Implemente a "Forja: modelos editáveis e editor de documentos" nos dois repositórios anexados a esta sessão:
- `dicenode-api`: Go + Gin + pgx + Postgres.
- `dicenode-web`: React 19 + Vite + react-router 8 + TanStack Query + zod + SCSS Modules.

Comece descobrindo onde cada repositório foi clonado (`ls` na pasta de trabalho e na pasta pai). Todos os caminhos abaixo são relativos à raiz de cada repositório.

Leia antes de começar, todos dentro de `dicenode-web`:
- `handoff/forja/spec.md`: o design aprovado. Leia inteiro.
- `handoff/forja/plano.md`: o plano de implementação, com 13 tarefas.
  - As tarefas 1 a 3 (seção "API") são no `dicenode-api`.
  - As tarefas 4 a 13 (seção "Web") são no `dicenode-web`.
  - Faça na ordem, começando pela API. Assim o contrato das rotas já existe quando o web for usá-lo.
- `handoff/forja/prototipo.html`: o protótipo aprovado, variante 3 ("Fole"). Dele vêm a lógica do editor, os textos da interface, os atalhos e os dados dos 21 modelos (`TEMPLATES`). Ele usa Fabric 5.3.1; aqui é Fabric 7.4.0, então porte a lógica para a API da série 7.

## Como trabalhar

**Execução:**
- Use as skills do superpowers se estiverem disponíveis: `superpowers:subagent-driven-development` ou `superpowers:executing-plans`, mais `superpowers:test-driven-development`.
- Para toda tela do web, use a skill `impeccable` se existir.
- Se essas skills não existirem, siga o plano passo a passo do mesmo jeito.

**Branches e commits:**
- Em cada repositório, crie uma branch nova a partir de `dev`, com o mesmo nome nos dois (por exemplo `forja-editor`).
- Faça um commit por tarefa, com mensagem curta em português (por exemplo "forja: camadas, rascunho e revisão no banco").
- Dê push das duas branches.

**Pull requests:**
- Abra um PR para `dev` em cada repositório.
- Se o botão de criar PR da sessão não cobrir os dois, abra o que faltar pela API REST: `gh api repos/eduardogonsouza/<repo>/pulls -f title=... -f head=<branch> -f base=dev -f body=...`.
- `gh pr` não funciona nesta sessão, porque o proxy do GitHub recusa GraphQL. Não rode `gh auth login`.
- Cada PR cita o outro.

**Fora do escopo aqui:**
- A tarefa 13, passo 3 (scripts `.migration/`) não se aplica: os commits das branches substituem esses scripts.

**Verificação na API:**
- Antes de cada commit, rode `go build ./...`, `go vet ./...` e `go test ./...`. Tudo tem de passar.
- O passo 7 da tarefa 3 (subir a API e testar com curl) depende de Postgres. Se o ambiente não tiver banco, pule e registre no PR; os testes de `usecases` usam falsificações.

**Verificação no web:**
- Antes de cada commit, rode `npx tsc -b`, `npx eslint .`, `npx prettier --check .` e `npx vitest run src/tests/unit/forge`.
- Se o Vitest do projeto inteiro falhar com "Cannot read properties of undefined (reading 'config')", é um problema conhecido: rode só os arquivos novos e registre no PR.
- As verificações no navegador (tarefas 10 a 12) precisam da API nova com banco. Se não der, faça o que der com `npm run build` e com o editor abrindo um modelo (que não precisa de API), e liste no PR o que ficou sem verificar.

**Imagens (tarefa 4):** baixe as 15 imagens do Wikimedia Commons. Se a rede bloquear o `thumb.wikimedia.org`:
- não invente imagens nem use outras;
- crie `src/utils/forge/credits.ts` com os dados da tabela da spec;
- deixe `public/forge/` sem as imagens;
- escreva no PR do web a lista exata de arquivos que faltam, com as URLs.

## Regras do `dicenode-api` (ele não tem CLAUDE.md)

- **Comentários:** nenhum no código. A única exceção são as anotações do swag (`// @Summary`, `// @Router` etc.).
- **Mensagens:** as de erro devolvidas ao cliente são em português do Brasil, no estilo de `usecases/errors.go`.
- **Migrações:** em `database/migrations/`, no formato goose dos arquivos existentes. A próxima é a `00019`.
- **Erros:** saem como `{error:{code,message}}` pelo mapa de `controllers/respond.go`; conflito é `409` com `code: "conflict"`.
- **Testes:** no estilo de `usecases/usecases_test.go`, com falsificações em memória (veja `fakeUsers`).
- **Swagger:** regenere com o mesmo comando já usado no projeto.
- **Escopo:** nada de dependência nova.

## Regras do `dicenode-web` (o CLAUDE.md dele fica fora do git; valem estas)

**Texto e código:**
- Nenhum comentário no código, nem em arquivos de configuração.
- Texto da interface em português do Brasil, com acentuação correta.
- Entrada não confiável é validada com zod. Os tipos saem dos schemas (`z.output`) e ficam em `src/types/`; props de componente ficam no próprio componente.

**Estilos:**
- SCSS Modules, todos em `src/styles/`, com as variáveis de `src/styles/base.scss`, aninhamento com `&` e o mixin `caps-label` de `styles/_type.scss` para rótulos em Courier caixa-alta.
- Cada classe leva o prefixo do arquivo (por exemplo `forgeEditorPanel`).

**Componentes:**
- Uma pasta por tela em `src/screens/<Tela>/`, com `components/` só do que aquela tela usa.
- O que duas ou mais telas importam vai para `src/components/` (arquivos soltos, sem subpastas).
- Reaproveite `IconButton`, `TextButton`, `Button`, `OptionsMenu`, `Tooltip`, `NumberField`, `Select` (de `components/FormControls.tsx`), `Tag`, `ConfirmDialog` e `EmptyState`.

**Testes:** Vitest só em regra pura (`*.test.ts` em `src/tests/unit/`, mesma estrutura de pastas do código, importando por `@/`). Nada de teste de componente.

**Dependências:**
- Só as do plano, com versão exata (`npm i -E`): `fabric@7.4.0`, `jspdf@4.2.1` e as seis `@fontsource/*@5.3.0`.
- Elas só podem entrar nos pedaços carregados por `lazy` ou `import()` da Forja; o pacote principal não pode crescer.

**Navegador:**
- `localStorage` só por `src/utils/storage.ts`.
- `matchMedia` só por `useMediaQuery` (`src/hooks/browser.ts`, onde também está `useLeaveWarning`).

**Ícones:** só Tabler (`@tabler/icons-react`).

**Visual:**
- Tema escuro obrigatório.
- O editor segue o estilo da mesa (`TabletopEditor`, prancheta em tela cheia com peças flutuando), não a paleta âmbar do protótipo.
- O vermelho de carimbo (`--color-stamp`) significa só "no ar".

**Lint:** `autoFocus` é proibido pela lint; o ESLint fica na versão 9.

**Escopo:** não refatore nada fora do escopo do plano.

## Ao terminar

- **Texto do CLAUDE.md:** o `CLAUDE.md` do web não está no checkout. Escreva no PR do web o texto da seção "Forja: modelos e editor (2026-11-27)" pedida na tarefa 13, passo 1, para o dono colar.
- **Limpeza:** no último commit do web, apague a pasta `handoff/` inteira.
- **PR da API:** descreva as rotas (`POST` com `design` e `shared`, o `PUT` novo, o `PATCH` com `{title?, shared?}`, os campos novos na resposta), a migração e o que não deu para verificar.
- **PR do web:** liste o que mudou, as decisões que o plano deixou abertas e tudo o que não foi verificado.
