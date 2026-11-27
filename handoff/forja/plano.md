# Forja: modelos editáveis e editor de documentos — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a aba Modelos da Forja abre modelos em camadas num editor de tela cheia (layout Fole). O documento salvo guarda a imagem e as camadas, fica como rascunho até o mestre mostrar aos jogadores e pode ser editado de novo.

**Architecture:**
- **API Go:** `forge_documents` ganha arquivo de camadas, ids das imagens usadas, visibilidade e revisão. Listar esconde os rascunhos de quem não é mestre, e mudanças visíveis avisam a mesa ativa pelo `live.Hub`.
- **Web:** o motor do Fabric fica em módulos sem React (`utils/forge/editor/`), e a tela lê o estado por `useSyncExternalStore`. Regras puras (formato de camadas, recortes, estado de gravação) têm Vitest.

**Tech Stack:** Go + Gin + pgx; React 19 + react-router 8 + TanStack Query + zod + SCSS Modules; `fabric` 7.4.0, `jspdf` 4.2.1, `@fontsource/*` 5.3.0.

**Spec:** `docs/superpowers/specs/2026-11-27-forja-editor-design.md` (ler junto). Protótipo de referência: `docs/superpowers/mockups/2026-11-27-forja-modelos/index.html`, variante 3. Ele usa Fabric 5.3.1; a portabilidade para a 7 é parte de cada tarefa.

## Global Constraints

- **Git:** nada de `git add`, commit ou branch (regra do dono). Cada tarefa termina com verificação, não com commit. No fim, a tarefa 13 gera os scripts `.migration/`.
- **Comentários:** nenhum no código, nem em configuração. Na API, só as anotações `// @...` do swag.
- **Texto:** interface em pt-BR com acentuação certa; erros da API em pt-BR.
- **Versões exatas:** `fabric@7.4.0`, `jspdf@4.2.1`, `@fontsource/special-elite@5.3.0`, `@fontsource/im-fell-english@5.3.0`, `@fontsource/old-standard-tt@5.3.0`, `@fontsource/unifrakturmaguntia@5.3.0`, `@fontsource/caveat@5.3.0`, `@fontsource/rye@5.3.0`.
- **Pacote separado:** Fabric, jsPDF e essas fontes só entram nos pedaços carregados por `lazy`/`import()` da Forja.
- **Código do web:** entrada não confiável validada por zod; tipos em `src/types/`; estilos em `src/styles/`; componentes conforme a regra de pastas do `CLAUDE.md`.
- **Visual:** tokens do `base.scss` e componentes que já existem (`IconButton`, `OptionsMenu`, `Tooltip`, `NumberField`, `Select`, `Tag`, `TextButton`, `Button`). Vermelho de carimbo só para "no ar". Toda UI passa pela skill `impeccable` antes de editar.
- **Limites:** documento de no máximo 2400 px no lado maior; histórico de 80 passos; 200 documentos por campanha (rascunhos contam); `MaxAssetBytes` por arquivo.
- **Caminhos fixos:** `public/forge/<arquivo>` com os 15 nomes da tabela da spec. Nunca renomear.
- **Formato salvo:** `{ v: 1, width, height, templateId, objects }`. `src` só pode ser `/forge/...` ou `asset:<uuid>`; `data:` é recusado nas duas pontas.

## Review Focus

1. **Jogador vendo rascunho por um caminho lateral** (rota da mesa, prévia "Ver como os jogadores", `designUrl`). Esperado: nunca. Testes na tarefa 2 (escopo da mesa) e verificação na tarefa 12 (prévia).
2. **Documento salvo com imagem que não carrega** (asset apagado ou falha de rede). Esperado: o documento abre com aviso e a camada vazia, sem derrubar o resto. Teste na tarefa 5 (`resolveSources` com url faltando).
3. **Falha ao salvar** (rede, 409 ou arquivo grande demais). Esperado: a tela fica como está e o estado continua "não salvo". Edição feita durante o salvamento não se perde no "salvo". Teste na tarefa 6 (`saveReducer`).
4. **`data:` entrando no arquivo de camadas** por imagem colada, arrastada ou importada. Esperado: o front troca por `asset:` antes de salvar, e a API recusa se chegar. Testes nas tarefas 2 e 5.
5. **Texto ainda em edição na hora de salvar ou exportar.** Esperado: sai da edição antes, e o texto digitado entra na imagem e nas camadas. Verificação manual na tarefa 9.

---

## API (`dicenode-api`)

### Task 1: Banco, entidade e repositório

**Files:**
- Create: `database/migrations/00019_forge_design_and_sharing.sql`
- Modify: `entities/forge.go`, `repositories/forgerepo/forgerepo.go`, `repositories/forgerepo/postgres.go`, `repositories/assetsrepo/assetsrepo.go`, `repositories/assetsrepo/postgres.go`

**Interfaces:**
- **Produces, entidade:** `entities.ForgeDocument` ganha:
  - `DesignPath *string` (`json:"-"`)
  - `DesignAssetIDs []string` (`json:"-"`)
  - `Shared bool` (`json:"shared"`)
  - `Revision int` (`json:"revision"`)
  - `Editable bool` (`json:"editable" db:"-"`)
  - `DesignURL *string` (`json:"designUrl,omitempty" db:"-"`)
- **Produces, `forgerepo.ForgeRepository`** (substitui `Rename` e muda `List` e `Delete`):
  - `List(campaignID string, includeDrafts bool) ([]entities.ForgeDocument, error)`
  - `Get(campaignID, documentID string) (*entities.ForgeDocument, error)`: nil quando não existe.
  - `Create(document entities.ForgeDocument, limit int) (*entities.ForgeDocument, error)`: grava também os quatro campos novos.
  - `ReplaceFiles(document entities.ForgeDocument, expectedRevision int) (*entities.ForgeDocument, error)`: troca `storage_path`, `content_type`, `size_bytes`, `design_path` e `design_asset_ids`, e soma 1 em `revision`, só se `revision = expectedRevision`. Retorna nil se não bateu.
  - `Update(campaignID, documentID string, title *string, shared *bool) (*entities.ForgeDocument, error)`
  - `Delete(campaignID, documentID string) (storagePaths []string, err error)`: arquivo e camadas.
  - `ActiveTabletopID(campaignID string) (*string, error)`: a mesa da campanha com `deleted_at IS NULL`.
- **Produces, `assetsrepo.AssetsRepository`:** `CountOwned(assetIDs []string, ownerID string) (int, error)`.

- [ ] **Step 1: Escrever a migração** com `-- +goose Up`/`Down` no mesmo estilo da `00018`:
  - `add column design_path text`
  - `add column design_asset_ids uuid[] not null default '{}'`
  - `add column shared boolean not null default true`
  - `add column revision integer not null default 1`
  - O `Down` remove as quatro colunas.
- [ ] **Step 2: Atualizar a entidade e as consultas do repositório.** O `SELECT` comum preenche as colunas novas. `Editable` é calculado após ler (`DesignPath != nil`). `List` com `includeDrafts=false` filtra `shared`.
- [ ] **Step 3: Somar o tamanho das camadas no espaço usado.** Acrescentar ao `size_bytes` gravado o tamanho do arquivo de camadas: `size_bytes` passa a ser a soma dos dois. Isso mantém `UsedBytes` e `TotalUsedBytes` sem mudança.
- [ ] **Step 4: Proteger as imagens das camadas na limpeza.** Em `DeleteUnreferenced`, acrescentar `AND NOT EXISTS (SELECT 1 FROM forge_documents f WHERE a.id = ANY(f.design_asset_ids))`.
- [ ] **Step 5: Implementar `CountOwned`:** `SELECT count(*) FROM assets WHERE id = ANY($1::uuid[]) AND owner_id = $2`, conferindo o nome real da coluna de dono em `00001_schema.sql`.
- [ ] **Step 6: Verificar.** Rodar `go build ./...` e `go vet ./...`. Esperado: sem erros. As chamadas antigas de `Rename`, `List` e `Delete` quebram aqui e são consertadas na tarefa 2.

### Task 2: Regras da Forja (usecases) com testes

**Files:**
- Modify: `usecases/forge_usecases.go`, `usecases/errors.go`, `contracts/forge.go`
- Create: `usecases/forge_usecases_test.go`

**Interfaces:**
- **Consumes:** tarefa 1.
- **Produces, tipos e erros:**
  - `type ForgeUpload struct { FileName, Title string; Body, Design []byte; Shared bool }`
  - `type AssetOwnership interface { CountOwned(assetIDs []string, ownerID string) (int, error) }`
  - `type ForgeNotifier interface { NotifyForge(campaignID string) }`
  - `ErrInvalidForgeDesign` (mensagem: "arquivo de camadas inválido") e `ErrForgeConflict`.
- **Produces, funções:**
  - `ListForge(forgeRepo, store, userID, scope) (*contracts.ForgeListResponse, error)`: assinatura igual. Jogador recebe só os `shared`; `DesignURL` só é assinado para o mestre.
  - `UploadForgeDocument(forgeRepo forgerepo.ForgeRepository, assets AssetOwnership, usage StorageUsage, store storage.Store, notifier ForgeNotifier, userID string, scope ForgeScope, upload ForgeUpload, quota StorageQuota) (*entities.ForgeDocument, error)`
  - `ReplaceForgeDocument(forgeRepo, assets, usage, store, notifier, userID string, scope ForgeScope, documentID string, body, design []byte, revision int, quota StorageQuota) (*entities.ForgeDocument, error)`
  - `UpdateForgeDocument(forgeRepo, store, notifier, userID string, scope ForgeScope, documentID string, req contracts.UpdateForgeDocumentRequest) (*entities.ForgeDocument, error)`
  - `DeleteForgeDocument(forgeRepo, store, notifier, userID, scope, documentID)`: avisa se o documento era `shared`.
  - `parseForgeDesign(design []byte) (assetIDs []string, err error)`
- **Produces, contrato:** `contracts.UpdateForgeDocumentRequest{Title *string \`json:"title"\`; Shared *bool \`json:"shared"\`}` substitui `RenameForgeDocumentRequest`. Pelo menos um campo é obrigatório.

- [ ] **Step 1: Escrever as falsificações e os testes que falham** em `forge_usecases_test.go`.
  - Falsificações no estilo de `fakeUsers` em `usecases_test.go`: `fakeForgeRepo` (mapa em memória, papel por usuário), `fakeForgeStore` (mapa de caminhos), `fakeUsage` (zero usado), `fakeOwnership` (conjunto de ids por dono) e `fakeNotifier` (guarda as campanhas avisadas).
  - Testes:
    - `TestListForgeHidesDraftsFromPlayersOnBothRoutes`: rascunho e visível criados; jogador por `ForgeScope{CampaignID}` e por `ForgeScope{TabletopID}` recebe 1 documento, `Shared == true` e `DesignURL == nil`; mestre recebe 2, e o rascunho tem `DesignURL != nil`.
    - `TestUploadForgeDocumentWithDesignStartsAsDraftAndRecordsAssets`: `Shared:false`, design com `asset:<uuid do mestre>`; espera `Editable`, `!Shared` e `DesignAssetIDs == []string{uuid}`.
    - `TestUploadForgeDocumentRejectsForeignAssetsAndDataUrls`: asset de outro usuário dá `ErrInvalidForgeDesign`, e `"src":"data:image/png;base64,AAA"` também.
    - `TestUploadForgeDocumentRejectsDesignWithoutImage`: `.txt` com design dá `ErrInvalidForgeDesign`.
    - `TestReplaceForgeDocumentChecksRevision`: `revision` 1 funciona e devolve 2; repetir com 1 dá `ErrForgeConflict`, e o armazenamento continua com os arquivos da revisão 2.
    - `TestUpdateForgeDocumentNotifiesWhenVisibilityChanges`: `Shared` de false para true avisa a campanha uma vez; mudar só o título de um rascunho não avisa.
    - `TestPlayersCannotReplaceOrUpdate`: jogador dá `ErrNotCampaignMaster`.
- [ ] **Step 2: Rodar `go test ./usecases -run Forge`.** Esperado: FAIL (funções e tipos não existem).
- [ ] **Step 3: Implementar `parseForgeDesign`.**
  - O design deve ser UTF-8 válido e JSON objeto com `"v"` numérico.
  - Recusa se algum valor de chave `"src"` começar com `data:`, procurando de forma recursiva em mapas e listas.
  - Os ids saem por `regexp.MustCompile(\`asset:([0-9a-fA-F-]{36})\`)` sobre o texto bruto, sem repetir e em minúsculas.
- [ ] **Step 4: Implementar upload, substituição, mudança e remoção.**
  - **Upload:** com `Design`, exige `file.kind == image`. Confere `CountOwned(ids, userID) == len(ids)`. Grava o design com `compress.Gzip` em `forge/<campanha>/<aleatório>.design.json.gz`, com `ContentType "application/json"` e `Encoding "gzip"`, e conta os dois tamanhos na cota. Se o insert falhar, remove os dois arquivos.
  - **Substituição:** mesma checagem; grava os arquivos novos antes de `ReplaceFiles`. Com nil (conflito), remove os novos e devolve `ErrForgeConflict`; se der certo, remove os antigos. Avisa se `Shared`.
  - **Mudança:** avisa só quando `Shared` muda.
  - **Remoção:** remove todos os caminhos devolvidos.
- [ ] **Step 5: Rodar `go test ./usecases -run Forge`.** Esperado: PASS. Depois `go test ./usecases`: o resto continua passando.

### Task 3: Controlador, rotas, aviso ao vivo e swagger

**Files:**
- Modify: `controllers/forge_controller.go`, `controllers/respond.go`, `routes/forge.go`, `shared/live/hub.go`, `server/server.go`, `docs/` (gerado pelo swag)

**Interfaces:**
- **Consumes:** tarefa 2.
- **Produces, rotas:**
  - `PUT /campaigns/:id/forge/:documentId` e `PUT /tabletops/:id/forge/:documentId`
  - O `PATCH` aceita `{title?, shared?}`.
  - O `POST` aceita os campos multipart `design` e `shared`.
- **Produces, hub:** `(*live.Hub).Notify(tabletopID, direction string, message []byte)`: envia a todos da sala com `Direction == direction`.

- [ ] **Step 1: Criar o hub uma vez e entregar ao controlador.**
  - Em `server.go`, o hub vira uma variável compartilhada por `NewLiveController` e `NewForgeController(pool, cfg, hub)`.
  - O controlador implementa `NotifyForge` com `forgerepo.ActiveTabletopID` e `hub.Notify(id, live.Listener, []byte(\`{"type":"forge"}\`))`. Falha ao achar a mesa só gera log.
- [ ] **Step 2: Ler os campos novos no `Upload`.**
  - `design`: arquivo multipart opcional, até `MaxAssetBytes`.
  - `shared`: `"false"` vira false; qualquer outra coisa ou ausência vira true.
- [ ] **Step 3: Criar `Replace`** com `file`, `design` e `revision` (inteiro) obrigatórios, ligada ao `uploadLimit`.
- [ ] **Step 4: Trocar `Rename` por `Update`** com `UpdateForgeDocumentRequest`. Corpo vazio responde 400 `invalid_request`.
- [ ] **Step 5: Mapear os erros em `respond.go`:**
  - `ErrInvalidForgeDesign` → `400 invalid_forge_design`
  - `ErrForgeConflict` → `conflict`
- [ ] **Step 6: Escrever as anotações `// @...` nas quatro rotas e regenerar o swagger** com o mesmo comando dos outros (`swag init`, conferindo no `CLAUDE.md` da API).
- [ ] **Step 7: Verificar.**
  - `go build ./... && go test ./...`: PASS.
  - Subir a API local (`GIN_MODE=debug`, `STORAGE_DIR=./storage`). Conferir com curl:
    - `POST` com `design` e `shared=false` devolve `"shared":false,"editable":true,"revision":1`.
    - O `GET` como jogador não lista esse documento.
    - O `PUT` com `revision=1` devolve `"revision":2`.
    - Repetir o `PUT` com `revision=1` dá 409 `conflict`.

---

## Web (`dicenode-web`)

### Task 4: Imagens dos modelos e créditos

**Files:**
- Create: `public/forge/` (15 arquivos), `src/utils/forge/credits.ts`
- Modify: `src/screens/Legal/index.tsx` (página `/creditos`)

**Interfaces:**
- **Produces:**
  - `FORGE_IMAGES: Readonly<Record<ForgeImage, { file: string; page: string; author: string; license: string }>>`
  - `type ForgeImage = "papel-velho" | "fibra" | "pergaminho" | "pautado-amassado" | "kraft" | "pasta-manila" | "couro" | "capa-couro" | "retrato-homem-1" | "retrato-homem-2" | "retrato-mulher-1" | "retrato-mulher-2" | "rua-neblina" | "casa-abandonada" | "cidade-noite"`, em `src/types/forge.ts`
  - `forgeImagePath(image: ForgeImage): string` (`/forge/<file>`)

- [ ] **Step 1: Baixar os 15 arquivos** das URLs da tabela da spec para `public/forge/` com os nomes exatos. Pedir com User-Agent genérico e uma espera entre pedidos, porque o Commons limita a 429. Conferir que são JPEG ou PNG válidos.
- [ ] **Step 2: Ler o autor de cada imagem** na página do Commons e preencher `credits.ts` com página, autor e licença em pt-BR ("Domínio público", "CC0", "CC BY 2.0", "CC BY-SA 2.0", "CC BY-SA 4.0", "Sem restrições conhecidas").
- [ ] **Step 3: Acrescentar a seção "Imagens da Forja" em `/creditos`,** com uma linha por imagem: nome do arquivo, autor, licença com link para a licença e link para a página.
- [ ] **Step 4: Verificar.** Rodar `npm run build`: sem erros. Abrir `/creditos` no navegador e ver as 15 linhas.

### Task 5: Formato das camadas (regra pura)

**Files:**
- Create: `src/utils/forge/design.ts`, `src/tests/unit/forge/design.test.ts`
- Modify: `src/types/forge.ts`

**Interfaces:**
- **Produces:**
  - `forgeDesignSchema` (zod): `{ v: z.literal(1), width: int 1..2400, height: int 1..2400, templateId: z.string().nullable(), objects: z.array(z.record(z.string(), z.unknown())) }`
  - `type ForgeDesign` em `src/types/forge.ts`
  - `parseDesign(raw: unknown): ForgeDesign | null`
  - `collectSources(design: ForgeDesign): string[]`: todo `src`, recursivo, inclusive `clipPath` e `objects` de grupos
  - `assetIdOf(src: string): string | null`
  - `storedDesign(design: ForgeDesign, assetByBlob: ReadonlyMap<string, string>): ForgeDesign`: `blob:` vira `asset:<id>` pelo mapa; `/forge/` e `asset:` ficam; `data:` ou `blob:` sem par lançam `Error("forge-unstored-image")`
  - `resolveSources(design: ForgeDesign, urlByAsset: ReadonlyMap<string, string>): { design: ForgeDesign; missing: number }`: `asset:<id>` vira a url do mapa; sem url, remove a camada de imagem e conta em `missing`

- [ ] **Step 1: Escrever os testes que falham:**
  - `parseDesign` aceita `{v:1,width:800,height:1100,templateId:"procurado",objects:[]}` e devolve null para `v:2`, `width:0` e `width:2401`.
  - `collectSources` acha `src` num objeto com `clipPath` e dentro de `objects` de um grupo.
  - `storedDesign` troca `blob:x` por `asset:<id>`, mantém `/forge/papel-velho.jpg` e lança `forge-unstored-image` para `data:image/png;base64,AA`.
  - `resolveSources` com um asset sem url devolve `missing: 1` e um objeto a menos; os de `/forge/` continuam.
  - `assetIdOf("asset:3F2A...")` devolve o id em minúsculas; `assetIdOf("/forge/a.jpg")` devolve null.
- [ ] **Step 2: Rodar `npx vitest run src/tests/unit/forge/design.test.ts`.** Esperado: FAIL.
- [ ] **Step 3: Implementar.** Usar `ASSET_PREFIX` de `utils/richDoc.ts` e não copiar objetos que não mudam.
- [ ] **Step 4: Rodar o mesmo comando.** Esperado: PASS.

### Task 6: Geometria e estado de gravação (regra pura)

**Files:**
- Create: `src/utils/forge/geometry.ts`, `src/utils/forge/saveState.ts`, `src/tests/unit/forge/geometry.test.ts`, `src/tests/unit/forge/saveState.test.ts`

**Interfaces:**
- **Produces, geometria:**
  - `coverCrop(natural: { width: number; height: number }, box: { w: number; h: number }, crop?: readonly [number, number, number, number]): { cropX: number; cropY: number; width: number; height: number; scaleX: number; scaleY: number }`. É o `coverCrop` do protótipo: foco vertical em 0,35 e `crop` como topo, direita, baixo, esquerda.
  - `PORTRAIT = [0.06, 0.08, 0.15, 0.08] as const`
  - `cropArea(rect: { left: number; top: number; width: number; height: number; strokeWidth: number }, doc: { w: number; h: number }): { left: number; top: number; width: number; height: number } | null`: limita ao documento, desconta a borda e devolve null abaixo de 8 px.
- **Produces, estado de gravação:**
  - `type SaveStatus = "new" | "saved" | "dirty" | "saving" | "error" | "conflict"`
  - `type SaveState = { status: SaveStatus; documentId: string | null; revision: number | null; editedWhileSaving: boolean }`
  - `type SaveEvent = { type: "edit" } | { type: "start" } | { type: "success"; documentId: string; revision: number } | { type: "failure"; conflict: boolean } | { type: "loaded"; documentId: string; revision: number }`
  - `saveReducer(state: SaveState, event: SaveEvent): SaveState`
  - `initialSaveState: SaveState` (`status: "new"`)

- [ ] **Step 1: Escrever os testes que falham:**
  - `coverCrop({width:960,height:1560},{w:420,h:470},PORTRAIT)` devolve `scaleX === scaleY` e `cropX >= 960*0.08`, e `cropY + height` não passa de `1560*(1-0.15)`.
  - `cropArea({left:100,top:100,width:502,height:602,strokeWidth:2},{w:800,h:1100})` devolve `{left:100,top:100,width:500,height:600}`; área de 5 px devolve null; retângulo que sai do documento é cortado na borda.
  - `saveReducer` cobre:
    - `edit` depois de `saved` dá `dirty`;
    - `start` dá `saving`;
    - `edit` durante `saving` seguido de `success` dá `dirty`, com `revision` e `documentId` atualizados;
    - `failure` sem conflito dá `error`; com conflito dá `conflict`;
    - `start` com `status:"new"` mantém `documentId: null`.
- [ ] **Step 2: Rodar `npx vitest run src/tests/unit/forge/geometry.test.ts src/tests/unit/forge/saveState.test.ts`.** Esperado: FAIL.
- [ ] **Step 3: Implementar as duas.**
- [ ] **Step 4: Rodar o mesmo comando.** Esperado: PASS.

### Task 7: Modelos em camadas

**Files:**
- Modify: `src/types/forge.ts`, `src/utils/forge/templates.ts`
- Create: `src/tests/unit/forge/templates.test.ts`

**Interfaces:**
- **Consumes:** `ForgeImage` e `FORGE_IMAGES` (tarefa 4) e `PORTRAIT` (tarefa 6).
- **Produces, tipos:**
  - `type TemplateLayer = ImageLayer | TextLayer | RectLayer | CircleLayer | LineLayer | PathLayer`
  - Os campos são os do protótipo (`x, y, w, h, name, lock?, angle?, opacity?, shadow?`). Imagem usa `image: ForgeImage` no lugar de `img`, mais `crop?`, `round?` e `adj?`.
  - `ForgeTemplate` ganha `w`, `h` e `layers: readonly TemplateLayer[]`.
  - `TemplateCategory` mantém as 7 categorias.
- **Produces, dados:** `FORGE_TEMPLATES` com os 21 modelos do `TEMPLATES` do protótipo, com os mesmos ids, nomes, textos e coordenadas. Os ajudantes `bg()` e `stamp()` viram funções do arquivo.

- [ ] **Step 1: Escrever os testes que falham:**
  - Os ids são únicos.
  - Todo `image` existe em `FORGE_IMAGES`.
  - Todo modelo tem `w` e `h` entre 1 e 2400.
  - Todo modelo tem ao menos uma camada de texto.
  - `FORGE_TEMPLATES.length === 21`.
- [ ] **Step 2: Rodar `npx vitest run src/tests/unit/forge/templates.test.ts`.** Esperado: FAIL.
- [ ] **Step 3: Portar os 21 modelos do protótipo.** As funções de ordem, categoria e caminho que já existem no arquivo ficam.
- [ ] **Step 4: Rodar o mesmo comando e `npx tsc -b`.** Esperado: PASS e sem erros de tipo.

### Task 8: Cliente da API e consultas

**Files:**
- Modify: `src/utils/forge/schema.ts`, `src/api/forge.ts`, `src/hooks/forge/queries.ts`, `src/screens/Forge/components/ForgePanel.tsx` (troca de `rename` por `update`)

**Interfaces:**
- **Produces, schema:** `forgeDocumentSchema` ganha `shared: z.boolean().default(true)`, `editable: z.boolean().default(false)`, `revision: z.number().int().default(1)` e `designUrl: z.string().optional()`.
- **Produces, API:**
  - `createForgeDesign(path: string, input: { image: Blob; design: ForgeDesign; title: string }): Promise<ForgeDocument>`: POST com `file` (nome `documento.webp` ou `.png` conforme o tipo do Blob), `design` (Blob JSON), `title` e `shared=false`.
  - `replaceForgeDesign(path: string, documentId: string, input: { image: Blob; design: ForgeDesign; revision: number }): Promise<ForgeDocument>`: PUT.
  - `updateForgeDocument(path: string, documentId: string, patch: { title?: string; shared?: boolean }): Promise<ForgeDocument>`: substitui `renameForgeDocument`.
  - `fetchForgeDesign(url: string): Promise<ForgeDesign>`: `fetch`, `parseDesign` e erro `forge-invalid-design` se vier null.
- **Produces, hooks:**
  - `useForgeActions` troca `rename` por `update` (mesmo `settle`).
  - `useForgeDesignSave(path: string)` devolve `{ create, replace }` (`useMutation` com `scope: { id: "forge-design" }`, invalidando a lista).
  - `useForgeDocument(path: string | null, documentId: string | null)` devolve o documento da lista.

- [ ] **Step 1: Implementar o schema, as quatro funções da API e os hooks.** Conflito chega como `ApiError` com `code === "conflict"`, como já é tratado nas fichas.
- [ ] **Step 2: Trocar a chamada de renomear em `ForgePanel.tsx`** por `actions.update.mutate({ id, patch: { title } })`.
- [ ] **Step 3: Verificar.** Rodar `npx tsc -b && npx eslint src/api/forge.ts src/hooks/forge src/screens/Forge`: sem erros. Renomear um documento na Forja continua funcionando no navegador.

### Task 9: Motor do editor (Fabric 7, sem React)

**Files:**
- Create em `src/utils/forge/editor/`: `fonts.ts`, `layers.ts`, `adjust.ts`, `history.ts`, `tools.ts`, `crop.ts`, `exporting.ts`, `images.ts`, `store.ts`, `engine.ts`
- Modify: `package.json` (dependências)

**Interfaces:**
- **Consumes:** tarefas 5, 6 e 7; `uploadImage` e `signAssets` de `@/hooks/archive/queries` e `@/api/archive`.
- **Produces, apoio:**
  - `loadDocumentFonts(): Promise<void>`: importa os CSS `@fontsource` e espera `document.fonts.load` para cada família e peso usado.
  - `FONTS`: as nove famílias do protótipo, na mesma ordem.
  - `makeLayer(layer: TemplateLayer): Promise<FabricObject>` e `buildTemplate(template: ForgeTemplate): Promise<{ objects: FabricObject[]; failed: number }>`. Fundo `lock: true` sai com `lockedLayer: true`.
  - `ADJ_DEFAULT` e `applyAdjust(image: FabricImage): void`: os mesmos filtros e escalas do protótipo.
  - `createHistory(canvas: Canvas, max = 80)` devolve `{ snapshot(label: string): void; undo(): Promise<void>; redo(): Promise<void>; jump(index: number): Promise<void>; entries(): readonly string[]; index(): number; reset(): void }`. Guarda `toObject(PROPS)` mais `width` e `height`.
  - `PROPS = ["name","uid","lockedLayer","adj","selectable","evented","hasControls","lockMovementX","lockMovementY","lockScalingX","lockScalingY","lockRotation"]`
  - `ToolId = "select" | "hand" | "crop" | "brush" | "eraser" | "text" | "rect" | "ellipse" | "line" | "picker"`
  - `TOOLS`: rótulos, teclas e dicas do protótipo.
  - `loadImageForCanvas(src: string): Promise<HTMLImageElement>`: com `crossOrigin = "anonymous"` para `/forge/`; `blob:` direto.
  - `uploadCanvasImage(file: File): Promise<{ blobUrl: string; assetId: string }>`: `uploadImage(file, 2400)`, guardando o par `blob:` ↔ `asset:` no mapa do motor.
  - `resolveDesignAssets(design: ForgeDesign, campaignId: string): Promise<{ design: ForgeDesign; missing: number }>`: assina em lote pela campanha, baixa cada um com `fetch` para `blob:` e chama `resolveSources`.
  - `renderDocumentImage(canvas: Canvas, size: { w: number; h: number }): Promise<Blob>`: sai da edição de texto, tira a seleção, usa viewport identidade e WebP 0,92. Se o Blob vier com outro tipo (Safari), refaz em PNG.
  - `exportDocument(canvas, size, format: "png" | "jpg" | "pdf", name: string): Promise<void>`: o jsPDF entra por `import("jspdf")`.
- **Produces, motor:** `createEditorEngine(element: HTMLCanvasElement, options: { campaignId: string; onChange(): void })` devolve `EditorEngine`:
  - `open(source: { template: ForgeTemplate } | { design: ForgeDesign } | { image: File }): Promise<{ missing: number }>`
  - `command(id: EditorCommand): void`: os ids do `CMD` do protótipo, menos `back`, `retry`, `uploadTemplate` e `nextVariant`
  - `setTool(id: ToolId): void` e `setInk(key: InkKey, value: string | number): void`
  - `selectLayer(uid: string)`, `toggleLayer(uid: string, flag: "visible" | "lockedLayer")` e `renameLayer(uid: string, name: string)`
  - `setProperty(prop: PropKey, value: number | string | boolean): void` e `commitProperty(label: string): void`
  - `setAdjust(key: AdjustKey, value: number | boolean): void`
  - `replaceSelectedImage(file: File): Promise<void>`, `addImage(file: File): Promise<void>`
  - `currentDesign(): ForgeDesign`: passa por `storedDesign`
  - `renderImage(): Promise<Blob>`
  - `fit()`, `resize(width: number, height: number)` e `dispose()`
  - `getState(): EditorState`
- **Produces, estado:** `EditorState = { tool, ink, doc: { w, h }, zoom, layers: LayerRow[], selection: SelectionInfo | null, history: { entries: string[]; index: number }, cropSize: string | null, hint: string, dirtyTick: number }`, em `src/types/forge.ts`.
  - `dirtyTick` sobe a cada passo do histórico depois de `open`.
  - `store.ts` expõe `useEditorState(engine)` com `useSyncExternalStore`.

- [ ] **Step 1: Instalar** `npm i -E fabric@7.4.0 jspdf@4.2.1 @fontsource/special-elite@5.3.0 @fontsource/im-fell-english@5.3.0 @fontsource/old-standard-tt@5.3.0 @fontsource/unifrakturmaguntia@5.3.0 @fontsource/caveat@5.3.0 @fontsource/rye@5.3.0`.
- [ ] **Step 2: Portar a lógica do protótipo para os módulos acima,** com a API da série 7: importações nomeadas (`Canvas`, `FabricImage`, `Textbox`, `Rect`, `Circle`, `Ellipse`, `Line`, `Path`, `PencilBrush`, `ActiveSelection`, `Point`, `filters`), `loadFromJSON` e `clone` com Promise, `canvas.bringObjectForward`/`sendObjectBackwards`/`bringObjectToFront`/`sendObjectToBack`, e `FabricObject.ownDefaults` para as alças. Sem DOM fora do canvas recebido.
- [ ] **Step 3: Sair da edição de texto antes de tirar o design ou a imagem.** `currentDesign()` e `renderImage()` chamam `exitEditing()` no texto ativo antes de serializar (Review Focus 5).
- [ ] **Step 4: Verificar.** Rodar `npx tsc -b && npx eslint src/utils/forge/editor`: sem erros. `npx vitest run src/tests/unit/forge` continua passando.

### Task 10: Tela do editor (layout Fole), rota e gravação

**Files:**
- Create em `src/screens/ForgeEditor/`: `index.tsx` e, em `components/`: `MenuBar.tsx`, `ToolOptions.tsx`, `ToolPalette.tsx`, `EditorPanels.tsx`, `LayersPanel.tsx`, `PropsPanel.tsx`, `AdjustPanel.tsx`, `HistoryPanel.tsx`, `StatusBar.tsx`, `SaveControl.tsx`, `ConflictBanner.tsx`, `useCanvasGestures.ts`
- Create: `src/styles/forgeEditor.module.scss`
- Modify: `src/app/router.tsx`

**Interfaces:**
- **Consumes:** tarefas 6, 8 e 9; `useCampaignRoute`, `ForgePlayerNotice`, `useLeaveWarning` e `forgePath`.
- **Produces, rotas** (fora do `AppShell`, com `lazy` e `RequireAuth`, antes do bloco do `AppShell`):
  - `/campanhas/:campaignId/forja/editor` (`?modelo=<id>`, ou `?imagem=1` vindo de "Começar com uma imagem minha")
  - `/campanhas/:campaignId/forja/editor/:documentId`
- **Produces, função:** `forgeEditorPath(campaignId: string, target: { templateId: string } | { documentId: string } | { image: true }): string` em `utils/forge/templates.ts`.

- [ ] **Step 1: Montar a tela no layout Fole com a skill `impeccable`** (Operate). Peças sobre a prancheta em tela cheia, estilo da mesa:
  - barra do topo;
  - opções da ferramenta no centro, abaixo dela;
  - paleta à esquerda;
  - painel com abas à direita (Camadas, Propriedades, Ajustes, Histórico);
  - rodapé com zoom, tamanho, cursor e créditos (`FORGE_IMAGES` dos modelos usados).

  Os textos são os do protótipo. O seletor de variante sai.
- [ ] **Step 2: Abrir conforme a rota.**
  - `?modelo` chama `open({ template })`.
  - `:documentId` lê o `designUrl` do documento, faz `fetchForgeDesign`, `resolveDesignAssets` e `open({ design })`, e dispara o evento `loaded` no `saveReducer`.
  - `?imagem=1` pede o arquivo e chama `open({ image })`.
  - Estados de carregando e erro como no protótipo, com "Voltar aos modelos". Com `missing > 0`, a dica avisa quantas imagens não vieram.
  - Jogador vê `ForgePlayerNotice`.
- [ ] **Step 3: Ligar a gravação.**
  - `dirtyTick` dispara o evento `edit`.
  - "Salvar" com `documentId` nulo chama `create` e depois `navigate(forgeEditorPath(..., { documentId }), { replace: true })`; com documento, chama `replace` com a `revision` do estado.
  - Nome mudado vai por `update` ao sair do campo.
  - Blob acima do limite: mensagem "O documento ficou grande demais para salvar", sem envio.
  - `useLeaveWarning(status === "dirty" || status === "error" || status === "conflict")`.
- [ ] **Step 4: Faixa de conflito.** "Abrir a versão salva" pede confirmação e recarrega o design. "Salvar a minha por cima" relê a lista, pega a `revision` atual e repete o `replace`.
- [ ] **Step 5: Botão "Mostrar aos jogadores" / "Esconder dos jogadores"** com `update({ shared })`, habilitado só depois do primeiro salvamento. Com o documento visível, a barra diz "Visível para os jogadores".
- [ ] **Step 6: Gestos de toque.** `useCanvasGestures`: pinça com dois dedos para zoom e arrastar, no mesmo esquema do `components/Board.tsx`. Atalhos de teclado e foco iguais aos do protótipo, já corrigidos para botões e abas.
- [ ] **Step 7: Verificar no navegador** (`npm run local` com a API da tarefa 3), num modelo e num documento salvo:
  - editar texto com dois cliques e salvar com o texto ainda em edição (o texto entra);
  - pincel, borracha, recorte, filtros e desfazer;
  - salvar, recarregar a página e continuar editando;
  - exportar PNG, JPG e PDF;
  - provocar conflito com duas abas;
  - desligar a rede e salvar (fica "Não foi possível salvar" e a tela não muda);
  - sair com alteração (aviso aparece);
  - em 400 px de largura, o painel recolhe e a pinça funciona.
  - Sem erros no console, fora os avisos de `textBaseline` do Fabric, se ainda existirem na 7.

### Task 11: Aba Modelos

**Files:**
- Modify: `src/screens/Forge/Templates.tsx`, `src/screens/Forge/components/ForgeTemplateGrid.tsx`, `src/screens/Forge/components/ForgeTabs.tsx`, `src/styles/forge.module.scss`
- Create: `src/utils/forge/editor/thumbnail.ts`, `src/hooks/forge/useTemplateThumbnail.ts`

**Interfaces:**
- **Consumes:** tarefas 7, 9 e 10.
- **Produces:**
  - `renderTemplateThumbnail(template: ForgeTemplate): Promise<string>`: `StaticCanvas`, 520 px no lado maior, JPEG 0,86, com fila de uma por vez e cache em memória.
  - `useTemplateThumbnail(template: ForgeTemplate): string | null`: carrega `thumbnail.ts` por `import()`.

- [ ] **Step 1: Trocar a grade por colunas de alturas variadas** com a skill `impeccable`. Cada cartão leva a miniatura real (proporção `w/h`), nome, categoria e "N textos · M fotos". Clicar navega para `forgeEditorPath(campaignId, { templateId })`. Enquanto carrega, o cartão mostra um esqueleto.
- [ ] **Step 2: Botão "Começar com uma imagem minha"** que navega para `forgeEditorPath(campaignId, { image: true })`.
- [ ] **Step 3: Tirar o "(em breve)"** da aba em `ForgeTabs.tsx`.
- [ ] **Step 4: Verificar.**
  - As 21 miniaturas aparecem; busca e filtro de categoria continuam funcionando; clicar abre o editor certo.
  - `npm run build` mostra Fabric e as fontes num pedaço separado, sem entrar no pedaço principal.

### Task 12: Meus documentos (mínimo)

**Files:**
- Modify: `src/screens/Forge/components/ForgePanel.tsx`, `src/components/ForgeGrid.tsx` (etiqueta), `src/styles/forge.module.scss`

**Interfaces:**
- **Consumes:** tarefas 8 e 10.

- [ ] **Step 1: Ampliar o menu de opções do documento.**
  - Com `editable`: "Editar", que leva a `forgeEditorPath(campaignId, { documentId })`.
  - Para todos: "Mostrar aos jogadores" ou "Esconder dos jogadores" (`actions.update` com `shared`).
  - Os itens atuais ficam.
- [ ] **Step 2: Etiqueta "Rascunho: só você vê"** (`Tag`) no cartão com `shared === false`.
- [ ] **Step 3: "Ver como os jogadores"** passa a abrir o `ForgeShelf` só com `documents.filter((d) => d.shared)`. O botão aparece só se houver algum visível (Review Focus 1).
- [ ] **Step 4: Verificar no navegador com duas contas** (mestre e jogador):
  - o rascunho não aparece para o jogador, nem na Forja dele nem na tela dos jogadores;
  - "Mostrar aos jogadores" faz aparecer na tela do jogador conectado à mesa sem recarregar;
  - "Esconder" faz sumir;
  - "Editar" abre o editor com as camadas.

### Task 13: Documentação e scripts de migração

**Files:**
- Modify: `dicenode-web/CLAUDE.md`
- Create: `.migration/issue-<N>.ps1` em cada repositório

- [ ] **Step 1: Acrescentar a seção "Forja: modelos e editor (2026-11-27)" ao `CLAUDE.md` do web.** Ela cobre:
  - as rotas;
  - o formato `{v:1,...}` com `src` só `/forge/` ou `asset:`;
  - os nomes fixos em `public/forge/`;
  - o motor em `utils/forge/editor/` lido por `useSyncExternalStore`;
  - o rascunho e o aviso `forge` vindo da API;
  - `revision` com 409;
  - `design_asset_ids` na limpeza;
  - Fabric 7.4.0 só no pedaço da Forja.
- [ ] **Step 2: Rodar `npm run check` no web e `go test ./...` na API.** Esperado: tudo passando. Se o Vitest do ambiente falhar com o erro conhecido ("Cannot read properties of undefined (reading 'config')"), registrar e rodar os arquivos de `src/tests/unit/forge/` com `npx vitest run`.
- [ ] **Step 3: Gerar os scripts de commit** com a skill `migration-script`, um para `dicenode-api` e um para `dicenode-web`, agrupando por assunto. Só escrever os arquivos.
