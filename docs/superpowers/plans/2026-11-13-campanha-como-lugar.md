# Campanha como lugar de tudo + homebrew — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pasta da campanha vira o lugar de agentes, bestiário e homebrew, com abas por papel, criatura da coleção ligada (cópia só na campanha ao editar) e homebrew do mestre nas gavetas da ficha.

**Architecture:** API Go: colunas `campaign_id`/`source_id` em `creatures`, `campaign_id` em `token_library_items`, tabela de ligação `campaign_creatures`, homebrew como `catalog_entries` com `campaign_id`, rotas sob `/campaigns/:id/...` com checagem de papel por `membersRepo.Role`. Web: abas na `CampaignFolder` por rota `/campanhas/:campaignId/:part`, catálogo da ficha buscado com o `campaignId` da ficha, homebrew pelo `CreateDialog` existente.

**Tech Stack:** Go (gin, pgx, goose), React 19 + TanStack Query + zod + Base UI, Vitest, Playwright com MSW.

**Spec:** `dicenode-web/docs/superpowers/specs/2026-11-13-campanha-como-lugar-design.md`

## Global Constraints

- Nada de git (branch, add, commit). No fim, um `.migration/issue-campanha.ps1` em cada repositório com a mensagem em inglês, Conventional Commits sem escopo.
- Sem comentários no código. Texto da interface em pt-BR, com nomes comuns de site (sem metáfora de mural).
- Migração nova: `dicenode-api/database/migrations/00007_campaign_bestiary_homebrew.sql`; a API precisa ser reiniciada para rodar.
- Integração Go só em banco separado: `TEST_DATABASE_URL=postgres://postgres:1234@localhost:5432/dicenode_test?sslmode=disable` (o teste apaga `users`).
- Testes web rodam a partir de `C:/` maiúsculo. Vitest só para regra pura; suíte enxuta.
- Erros da API em português sem acento, no padrão de `usecases/errors.go`; o web traduz pelo `code`.
- Dependência nova: nenhuma.

## Review Focus

1. Jogador chama rota de mestre (`POST /campaigns/:id/homebrew`, `/bestiary/...`) → 403 `forbidden` com `ErrNotCampaignMaster`; quem não é membro → 404. Teste na Task 2 e Task 3.
2. Mestre liga criatura de outra conta (id alheio) → 404, nada ligado. Teste na Task 2.
3. Coleção (`GET /bestiary`, `GET /library/tokens`) depois de "Editar só nesta campanha" → a cópia não aparece. Teste na Task 1/2.
4. Ficha de agente com poder/ritual de homebrew apagado → a ficha abre e mostra o nome guardado. Coberto pelo `contentRef` existente; conferir no e2e da Task 10.
5. Editar a cópia da campanha no web → a lista do Bestiário pessoal não ganha a cópia (cache). Teste de regra na Task 5 (`cacheKeyFor`).

---

### Task 1: Migração e coleção sem itens de campanha

**Files:**

- Create: `dicenode-api/database/migrations/00007_campaign_bestiary_homebrew.sql`
- Modify: `dicenode-api/entities/creature.go`, `dicenode-api/entities/library.go`, `dicenode-api/repositories/bestiaryrepo/postgres.go` (`creatureColumns`, `List`), `dicenode-api/repositories/libraryrepo/postgres.go` (colunas do token e do objeto, `ListTokens`, `ListObjects`), `dicenode-api/contracts/catalog.go` (`oneof` ganha `item`)
- Test: `dicenode-api/integration_test.go`

**Interfaces:**

- Produces: `entities.Creature.CampaignID *string` (`json:"campaignId"`), `entities.Creature.SourceID *string` (`json:"sourceId"`), `entities.TokenLibraryItem.CampaignID *string` (`json:"campaignId"`), `entities.ObjectLibraryItem.CampaignID`/`SourceID`; tabela `campaign_creatures(campaign_id, creature_id, created_at)`; kind `item` no catálogo.

- [ ] **Step 1:** Migração (Up/Down goose):
  - `creatures`: `campaign_id uuid references campaigns(id) on delete cascade`, `source_id uuid references creatures(id) on delete set null`.
  - `token_library_items` e `object_library_items`: `campaign_id uuid references campaigns(id) on delete cascade`; `object_library_items` também `source_id uuid references object_library_items(id) on delete set null`.
  - `campaign_objects (campaign_id, object_id references object_library_items on delete cascade, created_at, primary key (campaign_id, object_id))`.
  - `campaign_creatures (campaign_id uuid not null references campaigns on delete cascade, creature_id uuid not null references creatures on delete cascade, created_at timestamptz not null default now(), primary key (campaign_id, creature_id))`.
  - Troca do check de `catalog_entries.kind`, agora com os 11 tipos atuais mais `item`.
  - Índice único `catalog_entries_campaign_slug on (campaign_id, kind, slug) where campaign_id is not null`.
- [ ] **Step 2:** No teste de integração, subteste da coleção: criar criatura, `UPDATE creatures SET campaign_id=…` direto no pool e esperar que `GET /bestiary` não a liste; o mesmo para token em `GET /library/tokens`.
- [ ] **Step 3:** Rodar `go test -count=1 -run TestIntegration .` com `TEST_DATABASE_URL` → FAIL (a coleção ainda lista a criatura).
- [ ] **Step 4:** Colunas novas nas `*Columns` e `AND campaign_id IS NULL` em `List` (bestiário), `ListTokens` e `ListObjects`.
- [ ] **Step 5:** `go build ./... && go test ./...` e a integração → PASS.

### Task 2: Bestiário da campanha (API)

**Files:**

- Create: `dicenode-api/repositories/campaignbestiaryrepo/{campaignbestiaryrepo.go,postgres.go}`, `dicenode-api/usecases/campaign_bestiary_usecases.go`, `dicenode-api/contracts/campaign_bestiary.go`, `dicenode-api/controllers/campaign_bestiary_controller.go`, `dicenode-api/routes/campaign_bestiary.go`
- Modify: `dicenode-api/main.go` (registrar rotas), `dicenode-api/usecases/errors.go` só se faltar erro
- Test: `dicenode-api/usecases/campaign_bestiary_usecases_test.go`, `dicenode-api/integration_test.go`

**Interfaces:**

- Consumes: Task 1.
- Produces:
  - `type CampaignCreature struct { entities.Creature; Linked bool `json:"linked"` }`.
  - `CampaignBestiaryResponse{Creatures []CampaignCreature; Tokens []entities.TokenLibraryItem; Objects []CampaignObject}`. Os tokens são os apontados por `data->>'libraryItemId'` das criaturas; `CampaignObject` é `entities.ObjectLibraryItem` mais `Linked`.
  - Objetos com as mesmas regras: `LinkObject`, `UnlinkObject`, `CreateLocalObject(campaignID, ownerID, name)`, `DetachObject`; rotas `POST /campaigns/:id/bestiary/objects` `{name}`, `POST|DELETE /campaigns/:id/bestiary/object-links[/:objectId]`, `POST /campaigns/:id/bestiary/objects/:objectId/detach`.
  - Repo `CampaignBestiaryRepository`:
    - `List(campaignID) (CampaignBestiaryResponse, error)`: as ligadas, que são as da coleção do dono em `campaign_creatures`, mais as com `campaign_id = id`.
    - `Link(campaignID, creatureID, ownerID) (found bool, err)`: só com criatura `owner_id = ownerID AND campaign_id IS NULL`; `ON CONFLICT DO NOTHING`.
    - `Unlink(campaignID, creatureID) (found bool, err)`.
    - `CreateLocal(campaignID, ownerID, name) (*entities.Creature, *entities.TokenLibraryItem, error)`: numa transação, cria o token e a criatura com `data = {"libraryItemId": token.id}`.
    - `Detach(campaignID, creatureID, ownerID) (*entities.Creature, *entities.TokenLibraryItem, error)`: numa transação, exige a ligação; copia a criatura (com `source_id`) e o token dela, os dois com `campaign_id` e `owner_id = ownerID`; troca o `libraryItemId` da cópia; apaga a ligação. Devolve `nil, nil, nil` quando não há ligação.
  - Rotas (todas com `requireAuth`):
    - `GET /campaigns/:id/bestiary` → 200
    - `POST /campaigns/:id/bestiary` `{name}` → 201 `{creature, token}`
    - `POST /campaigns/:id/bestiary/links` `{creatureId}` → 204
    - `DELETE /campaigns/:id/bestiary/links/:creatureId` → 204
    - `POST /campaigns/:id/bestiary/:creatureId/detach` → 201 `{creature, token}`
  - Usecases recebem `membersRepo.Role(campaignID, userID)`: `nil` → `ErrCampaignNotFound`; diferente de master → `ErrNotCampaignMaster`.

- [ ] **Step 1:** Teste de usecase com fakes: jogador em `ListCampaignBestiary` → `ErrNotCampaignMaster`; não membro → `ErrCampaignNotFound`; `LinkCampaignCreature` com `Link` devolvendo `found=false` → `ErrCreatureNotFound`.
- [ ] **Step 2:** Rodar `go test ./usecases -run CampaignBestiary` → FAIL (não compila).
- [ ] **Step 3:** Implementar repo, usecases, controller e rotas.
- [ ] **Step 4:** Subteste de integração "campaign bestiary":
  - ligar uma criatura e ver `linked:true`;
  - jogador recebe 403;
  - ligar o id de criatura de outra conta → 404;
  - `detach` → 201, `linked:false`, `sourceId` igual ao original;
  - `GET /bestiary` do mestre continua com uma criatura só;
  - `POST /campaigns/:id/bestiary` cria uma local;
  - `DELETE` do link → 204.
- [ ] **Step 5:** `go test ./...` e a integração → PASS.

### Task 3: Homebrew da campanha (API)

**Files:**

- Create: `dicenode-api/usecases/homebrew_usecases.go`, `dicenode-api/contracts/homebrew.go`, `dicenode-api/controllers/homebrew_controller.go`, `dicenode-api/routes/homebrew.go`
- Modify: `dicenode-api/repositories/catalogrepo/{catalogrepo.go,postgres.go}`, `dicenode-api/usecases/errors.go`, `dicenode-api/controllers/respond.go`, `dicenode-api/main.go`
- Test: `dicenode-api/usecases/homebrew_usecases_test.go`, `dicenode-api/integration_test.go`

**Interfaces:**

- Produces:
  - Repo:
    - `ListCampaign(campaignID) ([]entities.CatalogEntry, error)`
    - `CountCampaign(campaignID) (int, error)`
    - `CreateHomebrew(campaignID, ownerID, kind, name string, data json.RawMessage) (*entities.CatalogEntry, error)`: `slug = id::text`, `source = 'campanha'`.
    - `UpdateHomebrew(campaignID, entryID string, name *string, data json.RawMessage) (*entities.CatalogEntry, error)`
    - `DeleteHomebrew(campaignID, entryID) (bool, error)`
  - Rotas:
    - `GET /campaigns/:id/homebrew`: qualquer membro → `{entries}`
    - `POST /campaigns/:id/homebrew` `{kind, name, data}`: mestre → 201
    - `PATCH /campaigns/:id/homebrew/:entryId` `{name?, data?}`: mestre → 200
    - `DELETE /campaigns/:id/homebrew/:entryId`: mestre → 204
  - Regras:
    - `kind` em `weapon item power ritual`
    - nome com 1 a 200 após trim
    - `data` é objeto JSON de até 16384 bytes
    - até 500 por campanha
  - Erros novos:
    - `ErrHomebrewNotFound` → 404 `homebrew_not_found`
    - `ErrInvalidHomebrew` → 400 `invalid_homebrew`
    - `ErrHomebrewFull` → 409 `homebrew_full`

- [ ] **Step 1:** Teste de usecase: `kind: "class"` → `ErrInvalidHomebrew`; `data: []` → `ErrInvalidHomebrew`; jogador → `ErrNotCampaignMaster`; contagem 500 → `ErrHomebrewFull`.
- [ ] **Step 2:** `go test ./usecases -run Homebrew` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Integração:
  - o mestre cria uma arma; o jogador lista e recebe 1;
  - o jogador tenta criar e recebe 403;
  - `GET /catalog?campaignId=` do jogador inclui a entrada com `source: "campanha"`;
  - PATCH troca o nome;
  - DELETE → 204.
- [ ] **Step 5:** `go test ./...` e a integração → PASS.

### Task 4: Imagens dentro da campanha (API)

**Files:**

- Modify: `dicenode-api/repositories/assetsrepo/{assetsrepo.go,postgres.go}`, `dicenode-api/usecases/assets_usecases.go`, `dicenode-api/controllers/asset_controller.go`, `dicenode-api/routes/assets.go`
- Test: `dicenode-api/integration_test.go`

**Interfaces:**

- Produces:
  - `POST /campaigns/:id/assets/sign` `{assetIds}`: o mesmo corpo e resposta de `/assets/sign`.
  - Só assina os assets cujo `owner_id` é membro da campanha, e quem pede precisa ser membro (senão 404).
  - Repo: `ListByIDsForCampaign(ids []string, campaignID, userID string) ([]entities.Asset, error)`.

- [ ] **Step 1:** Integração: o jogador assina o asset do mestre pela campanha e recebe 1 URL; quem não é membro recebe 404; asset de alguém de fora da campanha → 0 URLs.
- [ ] **Step 2:** Rodar → FAIL. **Step 3:** Implementar. **Step 4:** Rodar → PASS.

### Task 5: Base do web (tipos, API, queries, cache)

**Files:**

- Modify:
  - `dicenode-web/src/features/archive/schema.ts`: `campaignId` e `sourceId` opcionais, nulos por padrão.
  - `dicenode-web/src/features/archive/mutations.ts`
  - `dicenode-web/src/features/archive/queries.ts`
  - `dicenode-web/src/features/characters/{api.ts,queries.ts,useCharacterSheet.ts}`
  - `dicenode-web/src/features/campaigns/queries.ts`
- Create:
  - `dicenode-web/src/features/campaigns/bestiary/{api.ts,queries.ts}`
  - `dicenode-web/src/features/campaigns/homebrew/{api.ts,queries.ts}`
  - `dicenode-web/src/features/archive/cacheKey.ts`
- Test: `dicenode-web/src/features/archive/cacheKey.test.ts`

**Interfaces:**

- Produces:
  - `archiveKeys.campaign(campaignId) = ["archive", "campaign", campaignId]`
  - `cacheKeyFor(item: {campaignId?: string | null}, collectionKey: readonly unknown[]): readonly unknown[]`: devolve a chave da campanha quando há `campaignId`.
  - `useCacheWriter.put` usa `cacheKeyFor`, e numa chave de campanha invalida em vez de escrever.
  - Bestiário:
    - `useCampaignBestiary(campaignId)` → `{creatures: CampaignCreature[]; tokens: TokenItem[]}`
    - `linkCreature(campaignId, creatureId)`, `unlinkCreature`, `detachCreature(campaignId, creatureId) → {creature, token}`, `createCampaignCreature(campaignId, name) → {creature, token}`
  - Homebrew:
    - `useHomebrew(campaignId)` → `CatalogEntry[]`
    - `createHomebrew(campaignId, {kind, name, data})`, `updateHomebrew(campaignId, id, patch)`, `deleteHomebrew(campaignId, id)`; chave `["homebrew", campaignId]`
  - Catálogo:
    - `useOrdemCatalog(campaignId?: string | null)` com a chave `["catalog", campaignId ?? "base"]`
    - `listCatalog(campaignId?)` com `?campaignId=`
    - `useSheetSource` passa `character.data?.campaignId`, e o catálogo só busca depois da ficha.
  - Imagens: `AssetScope` (contexto React em `archive/assetScope.tsx`, valor `campaignId | null`); `useAssetUrls` lê o contexto e, com campanha, assina por `/campaigns/:id/assets/sign` (chave `["assets", campaignId, ...ids]`). A ficha de agente com campanha, as partes da pasta e a mesa da campanha envolvem o conteúdo no `AssetScope`.

- [ ] **Step 1:** Teste `cacheKeyFor`: `{campaignId: null}` devolve a chave da coleção; `{campaignId: "c1"}` devolve `["archive","campaign","c1"]`.
- [ ] **Step 2:** `npx vitest run src/features/archive/cacheKey.test.ts` → FAIL.
- [ ] **Step 3:** Implementar o que está em Produces.
- [ ] **Step 4:** Vitest → PASS; `npx tsc -b` limpo.

### Task 6: Abas da pasta e convite

**Files:**

- Modify:
  - `dicenode-web/src/app/router.tsx`: `/campanhas/:campaignId/:part`, com o mesmo `CampaignsPage`.
  - `dicenode-web/src/features/campaigns/CampaignFolder.tsx`
  - `dicenode-web/src/features/invites/InvitePage.tsx`: navega para `/campanhas/${id}/meu-agente`.
  - `dicenode-web/src/features/pages.module.scss`
- Create: `dicenode-web/src/features/campaigns/folderParts.ts`
- Test: `dicenode-web/src/features/campaigns/folderParts.test.ts`

**Interfaces:**

- Produces:
  - `type FolderPart = "meu-agente" | "mesa" | "grupo" | "agentes" | "bestiario" | "homebrew" | "membros"`
  - `partsFor(isMaster: boolean): {part: FolderPart; label: string}[]`
    - jogador: Meu agente, Mesa, Grupo, Homebrew
    - mestre: Mesa, Agentes do grupo, Bestiário, Homebrew, Membros e convites
  - `resolvePart(isMaster, requested?: string): FolderPart`: parte inválida ou de outro papel cai na primeira parte do papel.
  - Abas com `PageTabs` (ou `Tabs` do Base UI no estilo das abas da ficha). Cada aba é um link `/campanhas/:id/:part`.
  - Mesa usa `TabletopSection`; Membros e convites usa `MembersSection` e `InvitesSection`.

- [ ] **Step 1:** Teste: `resolvePart(false, "bestiario") === "meu-agente"`, `resolvePart(true, undefined) === "mesa"`, `partsFor(false).map(p => p.part)` igual a `["meu-agente","mesa","grupo","homebrew"]`.
- [ ] **Step 2:** FAIL → **Step 3:** implementar → **Step 4:** PASS; e2e `campaigns.spec.ts` continua passando (ajustar os seletores que mudarem).

### Task 7: Meu agente e Grupo

**Files:**

- Create: `dicenode-web/src/features/campaigns/parts/{MyAgentPart.tsx,GroupPart.tsx}`
- Modify: `dicenode-web/src/features/characters/WizardPage.tsx` (lê `?campanha=` para começar com `campaignId`)

**Interfaces:**

- Consumes: `useCampaignCharacters(campaignId)` (existente), `updateCharacter(id, {campaignId})` (existente), `AssetScope`.
- Produces:
  - Meu agente:
    - o agente da sessão nesta campanha aparece num cartão de lista igual ao de `/fichas`, com link para a ficha;
    - sem agente, "Criar agente" (ink) vai para `/fichas/nova?campanha=<id>`;
    - "Trazer um agente meu" (outline) abre um `Dialog` com os meus agentes de `campaignId === null` e grava `campaignId`.
  - Grupo (jogador) / Agentes do grupo (mestre): os cartões dos agentes da campanha; no Grupo, embaixo, a lista de membros só para ler.

- [ ] **Step 1:** Implementar. **Step 2:** `npx tsc -b` e ESLint limpos. **Step 3:** Captura em computador e celular (spec descartável no scratchpad) e conferir.

### Task 8: Bestiário da campanha (web)

**Files:**

- Create: `dicenode-web/src/features/campaigns/parts/BestiaryPart.tsx`
- Modify:
  - `dicenode-web/src/features/archive/CreatureWall.tsx`: recebe `pathOf(key)` opcional; o padrão continua `entryPath`.
  - `dicenode-web/src/features/archive/CreaturePage.tsx`: aceita `onRemoved?: () => void`. Quando `entry.creature?.campaignId` existe, o botão de excluir diz "Tirar da campanha", apaga a criatura e o token e chama `onRemoved`.

**Interfaces:**

- Consumes: `buildEntries` e `groupEntries` (`archive/entries.ts`) com os tokens e criaturas da campanha; `useCampaignBestiary`; `linkCreature`, `unlinkCreature`, `detachCreature`, `createCampaignCreature`.
- Produces:
  - Rota `/campanhas/:id/bestiario/:entryKey?` (criaturas) e `/campanhas/:id/bestiario/objetos/:objectId?`, com as abas "Criaturas e tokens" e "Objetos" e o mural à esquerda e a página à direita, no mesmo arranjo do Arquivo; objetos ligados mostram a leitura e as mesmas três ações; locais usam o `ObjectPage`.
  - **Entrada ligada:** a etiqueta "Da coleção" e a leitura (`CreatureSheet` só para ler, ou `CreatureDossier`), com três ações:
    - "Editar só nesta campanha" (ink): faz o `detach` e abre a cópia;
    - "Tirar da campanha" (outline);
    - "Abrir na coleção": link para `/arquivo/<key>`.
  - **Entrada local:** o `CreaturePage` normal, gravando pelas rotas existentes.
  - **Barra do topo:** "Trazer da coleção", um `Dialog` com busca (`searchBy`) nas criaturas da coleção ainda não ligadas, e "Nova criatura".

- [ ] **Step 1:** Implementar. **Step 2:** tsc e ESLint. **Step 3:** Captura e conferir que editar a cópia não muda `/arquivo`.

### Task 9: Biblioteca da mesa da campanha

**Files:**

- Modify: `dicenode-web/src/features/cloud/accountLibrary.ts`, `dicenode-web/src/features/cloud/CloudTabletopPage.tsx`

**Interfaces:**

- Produces: `useAccountLibrary(enabled = true, campaignId: string | null = null)`. Com campanha, soma os tokens e objetos locais da campanha com `source: "Campanha"`. O `creatureByToken` inclui as criaturas da campanha, e a imagem é assinada por `AssetScope`. A mesa da nuvem passa `data.campaignId`.

- [ ] **Step 1:** Implementar. **Step 2:** tsc; e2e `cloud.spec.ts` → PASS.

### Task 10: Homebrew (web) e gavetas da ficha

**Files:**

- Create:
  - `dicenode-web/src/features/campaigns/homebrew/homebrew.ts` e `homebrew.test.ts`
  - `dicenode-web/src/features/campaigns/parts/HomebrewPart.tsx`
- Modify:
  - `dicenode-web/src/features/ordem/catalog.ts`: `itemData` e `items: ItemDef[]` no `OrdemCatalog`.
  - `dicenode-web/src/types/ordem.ts`: `ItemDef`.
  - `dicenode-web/src/features/characters/SheetPickers.tsx`: `ItemEntry`; etiqueta "Campanha" quando `source === "campanha"`, em todas as `*Entry`.
  - `dicenode-web/src/features/characters/SheetInventory.tsx`: a gaveta "do catálogo" lista armas e itens.
  - `dicenode-web/src/features/characters/sheet.ts`: `catalogItem(def: ItemDef): InventoryItem`.

**Interfaces:**

- Produces:
  - Tipos e conversões:
    - `type HomebrewKind = "weapon" | "item" | "power" | "ritual"`
    - `homebrewData(kind, values: CreatedValues): {name: string; data: Record<string, unknown>}`
    - `homebrewValues(entry: CatalogEntry): CreatedValues`: o caminho de volta, para Editar.
  - Formato do `data` por tipo, igual aos parsers de `ordem/catalog.ts`:
    - `weapon` = `weaponData`
    - `power` = `{classId: "todas", kind: "poder", description}`
    - `ritual` = `ritualData`
    - `item` = `{itemKind: ItemKind, category, slots, defense, element, description}`
    - todos aceitam `imageAssetId` opcional (o `IMAGE_FIELD` do `CreateDialog`), que vai para o item, o poder ou o ritual posto na ficha.
  - Aba Homebrew:
    - cartões por tipo (`WeaponEntry`, `ItemEntry`, `PowerEntry`, `RitualEntry`), com filtro Armas / Itens / Poderes / Rituais;
    - o mestre tem "Criar homebrew" (ink), que abre o `CreateDialog` com as variantes Arma, Item (com `ITEM_VARIANTS`), Poder e Ritual (com `RITUAL_VARIANTS`), e Editar/Remover nos cartões;
    - o jogador só lê.

- [ ] **Step 1:** Teste `homebrew.test.ts`:
  - `homebrewData("ritual", {name:"Eco", circle:"2", element:"medo", …})` dá `data.circle === 2` e `data.element === "medo"`;
  - `homebrewValues` de volta dá o mesmo `circle: "2"`;
  - `homebrewData("power", {name:"Faro", description:"x"})` dá `data.classId === "todas"`;
  - `buildOrdemCatalog([{kind:"item", slug:"s", name:"Colete", source:"campanha", data:{itemKind:"protecao", defense:5, …}}]).items[0].defense === 5`.
- [ ] **Step 2:** FAIL → **Step 3:** implementar → **Step 4:** PASS.
- [ ] **Step 5:** e2e em `campaigns.spec.ts`, um caminho só:
  - o jogador aceita o convite e cai em "Meu agente";
  - o mestre cria uma arma homebrew;
  - a ficha da campanha mostra a arma na gaveta com "Campanha".

### Task 11: Fechamento

**Files:**

- Modify: `dicenode-web/CLAUDE.md`, `dicenode-web/DESIGN.md` (abas da pasta, Bestiário da campanha, Homebrew)
- Create: `dicenode-web/.migration/issue-campanha.ps1`, `dicenode-api/.migration/issue-campanha.ps1`

- [ ] **Step 1:** Web: `npm run check` e `npx playwright test` (todos, menos a performance) → PASS.
- [ ] **Step 2:** API: `go vet ./...`, `go test ./...` e a integração → PASS.
- [ ] **Step 3:** Atualizar a documentação e escrever os scripts com o `git add` dos arquivos e o commit `feat: make the campaign the home of agents, bestiary and homebrew`.
