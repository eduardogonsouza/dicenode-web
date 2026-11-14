# Campanha no menu — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A campanha aberta entra no menu como post-its (Mesa, Agentes, Bestiário, Homebrew, Membros), e Agentes, Bestiário e Catálogo passam a mostrar a campanha pelo `?campanha=` em vez de abas dentro da pasta.

**Architecture:** Só web. Escopo da página vem do endereço (`?campanha=<id>`, `/campanhas/:id`); o menu lembra a última campanha em `dicenode:campanha-aberta`. O conteúdo das partes da pasta muda de casa (Bestiário → `ArchivePage`, Meu agente → `CharactersPage`, Homebrew → `CatalogPage`), e um único painel lateral de homebrew serve à lista do Catálogo, à cópia de entrada do livro e à gaveta da ficha.

**Tech Stack:** React 19, React Router (data router), TanStack Query, zod, Base UI (`Dialog`, `Menu`, `ToggleGroup`), CSS Modules SCSS, Vitest, Playwright com mocks de `e2e/support.ts`.

**Spec:** `dicenode-web/docs/superpowers/specs/2026-11-13-campanha-no-menu-design.md`

## Global Constraints

- Nada de git (branch, add, commit, merge). Cada tarefa termina anotando a mensagem de commit; a Task 8 junta tudo em `.migration/issue-campaign-menu.ps1` (inglês, Conventional Commits sem escopo, no molde de `.migration/issue-campaign-home.ps1`).
- O dono precisa rodar `.migration/issue-campaign-home.ps1` (web e API) **antes** da Task 1, senão o trabalho novo entra no commit da etapa anterior (aquele script faz `git add src e2e`).
- Sem comentários no código. Clean code: nomes claros, funções pequenas, sem duplicação.
- Interface em pt-BR com nomes comuns de site; nada de metáfora de mural nos rótulos; nenhum título de grupo no menu ("Jogar", "Mestrar", "Geral").
- API não muda. Dependência nova: nenhuma.
- Parâmetros de endereço exatos: `campanha` (id da campanha), `fonte` (`livro` | `homebrew`; ausente = tudo), `aba` (`mesas`; ausente = meus agentes). Chave do navegador: `dicenode:campanha-aberta`.
- Testes web rodam a partir de `C:/` maiúsculo: `cd "C:/Users/Eduardo/Documents/Projetos/DiceNode/dicenode-web"`. Vitest só para regra pura; e2e só nos fluxos citados na spec.
- Ação destrutiva é tinta e passa por `ConfirmDialog` (The Ink Destroys Rule do DESIGN.md).

## Review Focus

1. `?campanha=` de campanha que não está em `GET /campaigns` (lixeira, saiu, id inventado) → a página mostra o escopo geral e o menu fecha a campanha lembrada. Teste na Task 1 (`resolveOpenCampaign`, `scopeCampaign`).
2. Jogador numa campanha → menu sem Bestiário, Catálogo sem "+ Criar homebrew", sem "Copiar e ajustar", sem "Editar"/"Apagar" no homebrew, gaveta da ficha sem "Criar …". Testes nas Tasks 4, 5 e 7.
3. `/arquivo?campanha=` de campanha que a conta só joga → Coleção, sem a escolha de campanha mostrando opção falsa. Teste na Task 3 (`masteredScope`).
4. Trocar de aba do Catálogo com campanha aberta → o `?campanha=`/`?fonte=` continua no endereço (links do `KindPicker`). Teste na Task 4 (e2e).
5. Linha nova do Catálogo com nome vazio + Enter/Esc → nada abre e nada é salvo. Teste na Task 5 (`NewHomebrewRow` via e2e).

---

### Task 1: Escopo pelo endereço e campanha aberta

**Files:**

- Create: `src/features/campaigns/scope.ts`, `src/features/campaigns/scope.test.ts`
- Create: `src/features/shell/openCampaign.ts`, `src/features/shell/openCampaign.test.ts`

**Interfaces:**

- Produces (`scope.ts`):
  - `CAMPAIGN_PARAM = "campanha"`
  - `withCampaign(path: string, campaignId: string | null): string` — acrescenta `campanha=<id>` com `?` ou `&`; `null` devolve `path`.
  - `scopeCampaign(campaignId: string | null, campaigns: readonly Campaign[] | undefined): Campaign | null`
  - `useCampaignScope(): Campaign | null` — lê `useSearchParams()` + `useCampaigns()` e chama `scopeCampaign`.
- Produces (`openCampaign.ts`):
  - `OPEN_CAMPAIGN_KEY = "dicenode:campanha-aberta"`
  - `campaignIdInUrl(pathname: string, search: string): string | null` — `/campanhas/:id` e `/campanhas/:id/membros` dão o id; senão `?campanha=`.
  - `resolveOpenCampaign(input: { pathname: string; search: string; stored: string | null; campaigns: readonly Campaign[] | undefined }): { campaign: Campaign | null; remember: string | null }` — `remember` é o que gravar (ou `null` para apagar).
  - `useOpenCampaign(): { campaign: Campaign | null; close: () => void }` — usa `useLocation`, `useCampaigns`, `readStored`/`writeStored`/`removeStored`; `close` apaga a chave e navega para `/campanhas`.

- [ ] **Step 1: Write the failing tests**

```ts
describe("withCampaign", () => {
  it("adds the campaign to a bare path", () =>
    expect(withCampaign("/arquivo", "c1")).toBe("/arquivo?campanha=c1"));
  it("joins an existing query", () =>
    expect(withCampaign("/catalogo?fonte=homebrew", "c1")).toBe(
      "/catalogo?fonte=homebrew&campanha=c1",
    ));
  it("keeps the path without a campaign", () =>
    expect(withCampaign("/lixeira", null)).toBe("/lixeira"));
});

describe("scopeCampaign", () => {
  it("finds the campaign the account belongs to", () =>
    expect(scopeCampaign("c1", [ilha])).toBe(ilha));
  it("ignores an id the account does not have", () =>
    expect(scopeCampaign("zz", [ilha])).toBeNull());
  it("is empty while campaigns load", () => expect(scopeCampaign("c1", undefined)).toBeNull());
});

describe("resolveOpenCampaign", () => {
  const base = { search: "", stored: null, campaigns: [ilha, porto] };
  it("opens the campaign in the path and remembers it", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/campanhas/c1" })).toEqual({
      campaign: ilha,
      remember: "c1",
    }));
  it("opens the campaign in the query", () =>
    expect(
      resolveOpenCampaign({ ...base, pathname: "/fichas", search: "?campanha=c2" }).campaign,
    ).toBe(porto));
  it("keeps the remembered campaign on pages without one", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/lixeira", stored: "c1" })).toEqual({
      campaign: ilha,
      remember: "c1",
    }));
  it("closes on the campaign list", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/campanhas", stored: "c1" })).toEqual({
      campaign: null,
      remember: null,
    }));
  it("forgets a campaign that is gone", () =>
    expect(resolveOpenCampaign({ ...base, pathname: "/fichas", stored: "gone" })).toEqual({
      campaign: null,
      remember: null,
    }));
  it("keeps the memory while campaigns load", () =>
    expect(
      resolveOpenCampaign({ ...base, campaigns: undefined, pathname: "/fichas", stored: "c1" }),
    ).toEqual({ campaign: null, remember: "c1" }));
});
```

`ilha`/`porto` são `Campaign` montadas no topo do teste (`id: "c1"`/`"c2"`, `role: "master"`/`"player"`).

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/features/campaigns/scope.test.ts src/features/shell/openCampaign.test.ts`
Expected: FAIL (módulos não existem).

- [ ] **Step 3: Implement `scope.ts` and `openCampaign.ts` with the signatures above**

`useOpenCampaign` grava/apaga a memória num `useEffect` quando `remember` muda em relação ao lido.

- [ ] **Step 4: Run to verify they pass**

Run: o mesmo comando. Expected: PASS.

- [ ] **Step 5: Note the commit** — `feat: read the campaign in scope from the address and remember the open one`

---

### Task 2: Agentes com "Meus agentes / Das minhas mesas"

**Files:**

- Create: `src/features/characters/agentTabs.ts`, `src/features/characters/agentTabs.test.ts`
- Create: `src/features/characters/CampaignAgentEmpty.tsx` (conteúdo de `MyAgentPart`: estado vazio + `BringAgentDialog`)
- Modify: `src/features/characters/CharactersPage.tsx`
- Modify: `src/features/invites/InvitePage.tsx:95` → `navigate(withCampaign("/fichas", campaignId))`
- Test: `e2e/campaigns.spec.ts` (troca o teste do convite)

**Interfaces:**

- Consumes: `useCampaignScope`, `withCampaign`, `CAMPAIGN_PARAM` (Task 1).
- Produces (`agentTabs.ts`):
  - `AGENT_TAB_PARAM = "aba"`, `TABLES_TAB = "mesas"`
  - `splitAgents(records: readonly CharacterRecord[], campaigns: readonly Campaign[], myId: string, scope: Campaign | null): { mine: CharacterRecord[]; tables: { campaign: Campaign; records: CharacterRecord[] }[] }` — `mine`: dono = `myId` (e da campanha do escopo, se houver); `tables`: dono ≠ `myId`, campanha com `role === "master"` (só a do escopo, se houver), na ordem de `campaigns`, sem grupos vazios.
  - `showsTablesTab(campaigns: readonly Campaign[], scope: Campaign | null): boolean`
- Produces (`CampaignAgentEmpty.tsx`): `CampaignAgentEmpty({ campaign }: { campaign: Campaign })`.

- [ ] **Step 1: Write the failing tests**

```ts
it("puts my agents in mine and the players' agents under the tables I master", () => {
  const out = splitAgents([marina, otavio, iara], [ilha, porto], "me", null);
  expect(out.mine.map((r) => r.name)).toEqual(["Marina Reis", "Iara Duarte"]);
  expect(out.tables).toEqual([{ campaign: ilha, records: [otavio] }]);
});
it("narrows both tabs to the campaign in scope", () => {
  const out = splitAgents([marina, otavio, iara], [ilha, porto], "me", porto);
  expect(out.mine.map((r) => r.name)).toEqual(["Iara Duarte"]);
  expect(out.tables).toEqual([]);
});
it("shows the tables tab only to who masters", () => {
  expect(showsTablesTab([porto], null)).toBe(false);
  expect(showsTablesTab([ilha, porto], porto)).toBe(false);
  expect(showsTablesTab([ilha, porto], null)).toBe(true);
});
```

(`ilha` mestre, `porto` jogador; `marina` e `iara` do `me`, `otavio` de outro dono em `ilha`.)

- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/features/characters/agentTabs.test.ts` → FAIL.
- [ ] **Step 3: Implement `agentTabs.ts`.**
- [ ] **Step 4: Run to verify it passes** → PASS.
- [ ] **Step 5: Wire `CharactersPage`**
  - `PageTabs` com "Meus agentes" e "Das minhas mesas" (só se `showsTablesTab`), links que preservam `campanha` e trocam `aba`.
  - Com escopo: linha sob o título "de _nome_ · ver todos" (link para `/fichas`).
  - "Das minhas mesas" sem escopo: um bloco por campanha com o nome dela como título; cartões com `playerName`.
  - Escopo de campanha jogada e `mine` vazio: `<CampaignAgentEmpty campaign={scope} />`.
- [ ] **Step 6: e2e** — reescreve `"a signed-in player accepts an invite and lands on their agent"`: espera `toHaveURL(/\/fichas\?campanha=<id>$/)`, o texto "Você ainda não tem agente nesta campanha" e o link "Criar agente" com `href` `/fichas/nova?campanha=<id>`. Adiciona `"the master sees the players' agents under Das minhas mesas"`: mock de `GET /characters` com um agente de outro dono em campanha mestre; abre `/fichas?aba=mesas` e espera o título da campanha e o nome do jogador.

Run: `npx playwright test e2e/campaigns.spec.ts -g "invite|minhas mesas"` → PASS.

- [ ] **Step 7: Note the commit** — `feat: split agents into mine and the ones at my tables, scoped by campaign`

---

### Task 3: Bestiário com a campanha

**Files:**

- Create: `src/features/archive/CampaignBestiary.tsx` (conteúdo de `parts/BestiaryPart.tsx`)
- Create: `src/features/archive/bestiaryScope.ts`, `src/features/archive/bestiaryScope.test.ts`
- Modify: `src/features/archive/ArchivePage.tsx`
- Test: `e2e/campaigns.spec.ts`

**Interfaces:**

- Consumes: `useCampaignScope`, `withCampaign` (Task 1); `CreatureWall`/`ObjectWall` com `pathOf`; `entryPath`, `objectPath`.
- Produces:
  - `masteredScope(scope: Campaign | null): Campaign | null` — devolve a campanha só se `role === "master"`.
  - `scopeOptions(campaigns: readonly Campaign[]): { value: string; label: string }[]` — `{ value: "colecao", label: "Coleção" }` + uma por campanha mestre (`value` = id).
  - `CampaignBestiary({ campaign, view, entryKey }: { campaign: Campaign; view: "creatures" | "objects"; entryKey: string | null })` — mesmas ações de hoje; caminhos `withCampaign(entryPath(key), id)`, `withCampaign(objectPath(id), id)`, `withCampaign("/arquivo", id)`, `withCampaign("/arquivo/objetos", id)`; sem as abas próprias (as `PageTabs` do `ArchivePage` servem).

- [ ] **Step 1: Write the failing tests** — `masteredScope(player)` é `null`, `masteredScope(master)` é a campanha; `scopeOptions([ilha, porto])` é `[{ value: "colecao", label: "Coleção" }, { value: "c1", label: "O Segredo na Ilha" }]`.
- [ ] **Step 2: Run** `npx vitest run src/features/archive/bestiaryScope.test.ts` → FAIL.
- [ ] **Step 3: Implement `bestiaryScope.ts`.** → PASS.
- [ ] **Step 4: Move `BestiaryPart` to `CampaignBestiary` and wire `ArchivePage`**
  - `Choice` "Mostrar" com `scopeOptions` no `PageHeader`, só quando há campanha mestre; trocar navega para `/arquivo` ou `withCampaign("/arquivo", id)` (mantendo `/objetos` se estiver lá).
  - Com `masteredScope`: as `PageTabs` levam `?campanha=`; o corpo é `CampaignBestiary`; "Nova criatura" e "Importar…" do cabeçalho dão lugar a "Trazer da coleção" e "Nova criatura"/"Novo objeto" do `CampaignBestiary`.
- [ ] **Step 5: e2e** — porta o teste atual de bestiário da campanha (se houver em `e2e/campaigns.spec.ts`/`archive.spec.ts`) para `/arquivo?campanha=<id>`; espera a escolha "O Segredo na Ilha" marcada, a fita "só aqui" numa cópia e "Editar só nesta campanha" numa ligada. Adiciona: `/arquivo?campanha=<id>` com `role: "player"` mostra a Coleção e nenhuma opção de campanha.

Run: `npx playwright test e2e/campaigns.spec.ts e2e/archive.spec.ts` → PASS.

- [ ] **Step 6: Note the commit** — `feat: show a campaign's bestiary inside the Bestiário page`

---

### Task 4: Homebrew no Catálogo (fonte, aba Itens, marca HB, painel, editar)

**Files:**

- Create: `src/features/catalog/source.ts`, `src/features/catalog/source.test.ts`
- Create: `src/features/campaigns/homebrew/HomebrewPanel.tsx`
- Modify: `src/features/catalog/kinds.ts` (spec de item + `kindsFor`), `src/features/catalog/KindPicker.tsx` (`suffix`), `src/features/catalog/Reading.tsx` (leitura de item, marca HB, `actions`), `src/features/catalog/CatalogPage.tsx`
- Modify: `src/features/characters/queries.ts` (`useCatalogEntries(campaignId: string | null = null)`)
- Modify: `src/features/characters/CreateDialog.tsx` (exporta `CreateForm`)
- Modify: `src/features/campaigns/homebrew/homebrew.ts` (+ `homebrewKindOf`), `homebrew.test.ts`
- Test: `e2e/campaigns.spec.ts`

**Interfaces:**

- Consumes: `useCampaignScope` (Task 1); `useHomebrewActions`, `homebrewData`, `homebrewValues`, `variantsForKind`.
- Produces:
  - `source.ts`: `SOURCE_PARAM = "fonte"`; `type Source = "tudo" | "livro" | "homebrew"`; `readSource(params: URLSearchParams): Source`; `bySource(entries: readonly CatalogEntry[], source: Source): CatalogEntry[]` (homebrew = `campaignId !== null`); `firstHomebrewKind(entries: readonly CatalogEntry[]): KindSpec` — a primeira de Armas, Itens, Poderes, Rituais com homebrew; nenhuma → Armas.
  - `kinds.ts`: `ITEM_KIND: KindSpec` (`kind: "item"`, `path: "itens"`, `label: "Itens"`, `singular: "Item"`, linha com subtipo, categoria, espaços e Defesa); `kindsFor(withCampaign: boolean): readonly KindSpec[]` (Itens logo depois de Armas só com campanha); `kindOf(path, withCampaign = false)`.
  - `homebrew.ts`: `homebrewKindOf(catalogKind: string): HomebrewKind | null`.
  - `HomebrewPanel({ campaignId, start, onClose, onSaved }: { campaignId: string; start: HomebrewStart | null; onClose: () => void; onSaved?: (entry: CatalogEntry) => void })` com `type HomebrewStart = { kind: HomebrewKind; values?: CreatedValues; entry?: CatalogEntry }` — `Dialog side`; título "Novo homebrew" ou `Editar ${entry.name}`; sem `entry`, `Choice` "Tipo" (Arma, Item, Poder, Ritual) acima do `CreateForm` com `variantsForKind(kind)`; salva com `create`/`update`; "Criar"/"Salvar" e "Cancelar".
  - `Reading` ganha `actions?: ReactNode` (rodapé da leitura) e mostra "HB · _nome da campanha_" quando `entry.campaignId` (nome vindo de nova prop `campaignName?: string`).

- [ ] **Step 1: Write the failing tests**

```ts
it("keeps only homebrew or only the book", () => {
  expect(bySource([faca, lanca], "homebrew")).toEqual([lanca]);
  expect(bySource([faca, lanca], "livro")).toEqual([faca]);
  expect(bySource([faca, lanca], "tudo")).toEqual([faca, lanca]);
});
it("reads the source from the address", () => {
  expect(readSource(new URLSearchParams("fonte=homebrew"))).toBe("homebrew");
  expect(readSource(new URLSearchParams("fonte=xyz"))).toBe("tudo");
});
it("lands the homebrew shortcut on the first kind that has homebrew", () => {
  expect(firstHomebrewKind([faca, eco]).path).toBe("rituais");
  expect(firstHomebrewKind([faca]).path).toBe("armas");
});
it("adds Itens after Armas only with a campaign", () => {
  expect(kindsFor(false).some((k) => k.kind === "item")).toBe(false);
  const paths = kindsFor(true).map((k) => k.path);
  expect(paths.indexOf("itens")).toBe(paths.indexOf("armas") + 1);
});
it("maps catalog kinds to homebrew kinds", () => {
  expect(homebrewKindOf("weapon")).toBe("weapon");
  expect(homebrewKindOf("origin")).toBeNull();
});
```

(`faca`: arma do livro, `campaignId: null`; `lanca`: arma homebrew; `eco`: ritual homebrew. Os testes de `kindsFor` vão em `source.test.ts`; o de `homebrewKindOf` em `homebrew.test.ts`.)

- [ ] **Step 2: Run** `npx vitest run src/features/catalog/source.test.ts src/features/campaigns/homebrew/homebrew.test.ts` → FAIL.
- [ ] **Step 3: Implement `source.ts`, `ITEM_KIND`/`kindsFor`/`kindOf`, `homebrewKindOf`.** → PASS.
- [ ] **Step 4: Wire `CatalogPage`**
  - Escopo: `useCatalogEntries(scope?.id ?? null)` e `useOrdemCatalog(scope?.id ?? null)`; `kindsFor(Boolean(scope))`.
  - Com escopo: `Choice` "Mostrar" (Tudo, Livro, Homebrew) gravando `fonte`; lista filtrada por `bySource`; `KindPicker` com `suffix` = query atual.
  - `/catalogo` sem `kindPath` e `fonte=homebrew` → `<Navigate replace>` para `firstHomebrewKind(entries)` mantendo a query.
  - Leitura de homebrew para o mestre: `actions` com "Editar" (abre `HomebrewPanel` com `{ kind, values: homebrewValues(entry), entry }`) e "Apagar" (`ConfirmDialog`, texto de hoje do `HomebrewPart`); ao apagar, volta para a lista da aba.
  - `onSaved` navega para `/catalogo/<path do tipo>/<slug>` com a query.
- [ ] **Step 5: e2e** — `"the catalog mixes the campaign's homebrew and keeps the campaign across kinds"`: mock `GET /catalog?campaignId=<id>` com o fixture + uma arma homebrew; abre `/catalogo/armas?campanha=<id>`; espera "Lança de osso" com a marca "HB · O Segredo na Ilha"; clica na aba "Poderes" e espera `toHaveURL(/campanha=<id>/)`; abre `/catalogo?campanha=<id>&fonte=homebrew` e espera `toHaveURL(/\/catalogo\/armas\?/)`. Com `role: "player"`: "Lança de osso" aparece e não há botão "Editar".

Run: `npx playwright test e2e/campaigns.spec.ts -g "catalog"` → PASS.

- [ ] **Step 6: Note the commit** — `feat: mix a campaign's homebrew into the catalog with an items kind and a side panel to edit it`

---

### Task 5: Criar homebrew pela lista, pela cópia e pela gaveta

**Files:**

- Create: `src/features/catalog/NewHomebrewRow.tsx`
- Create: `src/features/characters/homebrewCreator.tsx`
- Modify: `src/features/catalog/CatalogPage.tsx`, `src/features/characters/CatalogDrawer.tsx`, `src/features/characters/SheetPickers.tsx` (`WeaponPicker`, `InventoryPicker`, `RitualPicker`, `PowerPicker`), `src/features/characters/CharacterSheetPage.tsx`
- Test: `e2e/campaigns.spec.ts` (substitui o teste de homebrew pela pasta)

**Interfaces:**

- Consumes: `HomebrewPanel`, `HomebrewStart`, `homebrewKindOf`, `homebrewValues` (Task 4); `useCampaigns`.
- Produces:
  - `NewHomebrewRow({ kindLabel, onContinue, onCancel }: { kindLabel: string; onContinue: (name: string) => void; onCancel: () => void })` — campo "Nome" com foco; Enter com nome não vazio → `onContinue(name.trim())`; Enter vazio, Esc ou sair do campo vazio → `onCancel()`; botão "Continuar".
  - `CatalogDrawer` ganha `missing?: (query: string) => ReactNode`, mostrado no lugar de "Nada com esse nome aqui." quando a busca tem texto e nada aparece.
  - `homebrewCreator.tsx`: `HomebrewCreatorProvider({ campaign, children }: { campaign: Campaign | null; children: ReactNode })` (provê só se `campaign?.role === "master"` e renderiza o `HomebrewPanel`); `useHomebrewCreator(): ((kind: HomebrewKind, name: string) => void) | null`; `CreateMissing({ kind, query }: { kind: HomebrewKind; query: string })` — botão "Criar '_query_' como _arma/item/poder/ritual_ desta campanha".

- [ ] **Step 1: (5) Linha nova** — no `CatalogPage`, com escopo mestre e `homebrewKindOf(kind.kind)` não nulo, "+ Criar homebrew" no `PageHeader` põe `NewHomebrewRow` no topo da lista; `onContinue(name)` abre `HomebrewPanel` com `{ kind, values: { name } }`.
- [ ] **Step 2: (3) Copiar e ajustar** — na leitura de entrada do livro (`campaignId === null`) de tipo arma, poder ou ritual, com escopo mestre: botão "Copiar e ajustar" em `actions`, abrindo o painel com `{ kind, values: homebrewValues(entry) }`.
- [ ] **Step 3: (10) Gaveta** — `CharacterSheetPage` envolve a ficha em `HomebrewCreatorProvider` com a campanha do agente (por `useCampaigns`); cada picker passa `missing={creator ? (q) => <CreateMissing kind="weapon" query={q} /> : undefined}` (`InventoryPicker` → `"item"`, `RitualPicker` → `"ritual"`, `PowerPicker` → `"power"`).
- [ ] **Step 4: e2e** — três testes, todos com o mock de `POST /campaigns/<id>/homebrew` que hoje está no teste da pasta:
  - `"the master starts a weapon from a new row in the catalog"`: `/catalogo/armas?campanha=<id>` → "Criar homebrew" → digita "Lança de osso" + Enter → painel "Novo homebrew" com o nome → "Criar" → leitura de "Lança de osso". No mesmo teste: abre a linha, Esc, e confere que não há diálogo.
  - `"the master copies a book weapon and adjusts it"`: `/catalogo/armas/faca?campanha=<id>` → "Copiar e ajustar" → campo "Dano" com `1d4` → muda o nome → "Criar" → o `POST` recebe `data.damage === "1d4"`. Com `role: "player"`, a mesma leitura não tem "Copiar e ajustar" nem "Criar homebrew".
  - `"the master creates a missing weapon from the sheet drawer"`: ficha do agente da campanha → "Arma do catálogo" → busca "arpão" → "Criar 'arpão' como arma desta campanha" → "Criar" → a gaveta mostra "arpão" com "Pegar". Com `role: "player"`, a gaveta só diz "Nada com esse nome aqui.".

Run: `npx playwright test e2e/campaigns.spec.ts -g "master starts|copies|missing"` → PASS.

- [ ] **Step 5: Note the commit** — `feat: create homebrew from a new catalog row, a copy of a book entry or the sheet drawer`

---

### Task 6: Página da campanha, membros e lista sem pasta aberta

**Files:**

- Create: `src/features/campaigns/CampaignPage.tsx`, `src/features/campaigns/TablePreview.tsx`, `src/features/campaigns/MembersPage.tsx`
- Modify: `src/features/campaigns/CampaignsPage.tsx` (orelha leva sempre a `/campanhas/:id`; sem pasta aberta), `src/features/campaigns/queries.ts` (+ `useCampaign`), `src/app/router.tsx`
- Delete: `src/features/campaigns/CampaignFolder.tsx`, `folderParts.ts`, `folderParts.test.ts`, `parts/` inteiro; estilos `campaignsPart*`, `campaignsParts`, `campaignsFolder*` e `campaignsBestiaryBar` que ficarem sem uso em `src/features/pages.module.scss`
- Test: `e2e/campaigns.spec.ts`

**Interfaces:**

- Consumes: `withCampaign` (Task 1); `getSnapshot` (`features/cloud/api`), `resolveSnapshot` (`features/cloud/assets`), `playerScene` (`tabletop/model/document`), `SceneCanvas`; `MembersSection`, `InvitesSection`, `CampaignForm`, `ConfirmDialog`; `useCampaignCharacters`.
- Produces:
  - `useCampaign(campaignId: string): { campaign: Campaign | undefined; missing: boolean; query: UseQueryResult<Campaign[]> }` em `queries.ts`.
  - Rotas: `/campanhas/:campaignId` → `CampaignPage`; `/campanhas/:campaignId/membros` → `MembersPage`; sai `/campanhas/:campaignId/:part/*`.
  - `TablePreview({ campaign }: { campaign: Campaign })` — mestre: `useQuery(["tabletop-preview", tabletopId])` com `getSnapshot(tabletopId)` → `resolveSnapshot(result.snapshot, profile.id)` → `playerScene`, em `SceneCanvas` (`audience="players"`, `cover`, `objectImages` do `objectLibrary`, sem ponteiro); `snapshot` nulo, carregando ou erro (`MissingAssetsError` inclusive) caem na moldura só com a grade, sem aviso de erro; jogador: moldura com grade, nome da mesa e link "Entrar na mesa" para `/mesa/:id/jogadores`. Sem mesa: o `MissingTabletop` de hoje. Mestre ainda tem "Abrir a mesa", "Renomear" e "Mover mesa para a lixeira" (as ações de `TabletopSection`).

- [ ] **Step 1: `CampaignPage`** — `PageHeader` com o nome e a descrição; ações "Editar", "Mover para a lixeira" (mestre), "Sair da campanha" (membro não criador), com os diálogos e textos de hoje do `CampaignFolder`; `TablePreview`; bloco "Grupo" com os retratos de `useCampaignCharacters` (link para `/fichas/:id`), "+ Convidar" (mestre) para `/campanhas/:id/membros`, e "Nenhum agente nesta campanha ainda." quando vazio. `missing` mostra o aviso que hoje está em `CampaignsPage`.
- [ ] **Step 2: `MembersPage`** — folha com os blocos "Membros" e "Convites" (só mestre).
- [ ] **Step 3: Rotas, lista e remoções** — atualiza `router.tsx`, `CampaignsPage`, apaga os arquivos listados. `npx tsc -b` sem erro.
- [ ] **Step 4: e2e** — reescreve `"pulling a folder from the drawer…"` como `"a campaign opens on its own page with the table and the group"`: `/campanhas` → clica "O Segredo na Ilha" → `toHaveURL(/\/campanhas\/<id>$/)` → vê "Mansão, térreo" e o link "Abrir a mesa" com `href` `/mesa/<tabletopId>` → vai para `/campanhas/<id>/membros` e vê "Beto" e a região "Convites". Adiciona: jogador vê "Entrar na mesa" com `href` `/mesa/<tabletopId>/jogadores` e nenhum `GET /tabletops/<id>/snapshot` é feito (mock que falha o teste se chamado).

Run: `npx playwright test e2e/campaigns.spec.ts` → PASS; `npx vitest run` → PASS.

- [ ] **Step 5: Note the commit** — `feat: give the campaign its own page with a table preview, the group and a members page`

---

### Task 7: Menu com a campanha aberta

**Files:**

- Create: `src/features/shell/campaignNav.ts`, `src/features/shell/campaignNav.test.ts`, `src/features/shell/CampaignSwitcher.tsx`
- Modify: `src/features/shell/AppShell.tsx`, `src/features/pages.module.scss` (bloco `appShell*`)
- Test: `e2e/campaigns.spec.ts`, `e2e/smoke.spec.ts` (se ele contar post-its)

**Interfaces:**

- Consumes: `useOpenCampaign` (Task 1), `withCampaign`, `SOURCE_PARAM` (Task 4).
- Produces (`campaignNav.ts`):
  - `interface NavNote { key: string; to: string; label: string; icon: Icon; color: string }`
  - `campaignNotes(campaign: Campaign): NavNote[]` — chaves e destinos da tabela da spec (decisão 2): `mesa` `/campanhas/:id`; `agentes` `/fichas?campanha=:id`; `bestiario` `/arquivo?campanha=:id` (só mestre); `homebrew` `/catalogo?campanha=:id&fonte=homebrew`; `membros` `/campanhas/:id/membros`.
  - `generalNotes(campaign: Campaign | null): NavNote[]` — com campanha: `catalogo` (`/catalogo?campanha=:id`), `lixeira`, `configuracoes`; sem campanha: o `NAV` de hoje.
  - `currentNote(notes: readonly NavNote[], pathname: string, search: string): string | null` — `mesa` só em `/campanhas/:id` exato; `homebrew` em `/catalogo*` com `fonte=homebrew`; `catalogo` em `/catalogo*` sem ele; os demais por prefixo do caminho.
  - `initialsOf(name: string): string` — iniciais em maiúscula das duas primeiras palavras com mais de 2 letras; sem elas, as duas primeiras letras.
- Produces: `CampaignSwitcher({ campaign, collapsed }: { campaign: Campaign; collapsed: boolean })` — post-it largo manila ("campanha aberta" + nome em Kalam), ou post-it pequeno com `initialsOf` e o nome na etiqueta quando `collapsed`; abre `Menu` (Base UI, como `TableMenu.tsx`) com as outras campanhas (cada uma leva a `/campanhas/:id`), "Todas as campanhas" (`/campanhas`) e "Fechar campanha" (`close` de `useOpenCampaign`).

- [ ] **Step 1: Write the failing tests**

```ts
it("lists the master's campaign notes in order", () =>
  expect(campaignNotes(ilha).map((n) => n.key)).toEqual([
    "mesa",
    "agentes",
    "bestiario",
    "homebrew",
    "membros",
  ]));
it("hides the bestiary from a player", () =>
  expect(campaignNotes(porto).map((n) => n.key)).not.toContain("bestiario"));
it("points the homebrew note at the catalog's homebrew", () =>
  expect(campaignNotes(ilha).find((n) => n.key === "homebrew")?.to).toBe(
    "/catalogo?campanha=c1&fonte=homebrew",
  ));
it("marks homebrew, not catalog, on a homebrew reading", () => {
  const notes = [...campaignNotes(ilha), ...generalNotes(ilha)];
  expect(currentNote(notes, "/catalogo/armas/lanca", "?campanha=c1&fonte=homebrew")).toBe(
    "homebrew",
  );
  expect(currentNote(notes, "/catalogo/armas/faca", "?campanha=c1")).toBe("catalogo");
  expect(currentNote(notes, "/campanhas/c1/membros", "")).toBe("membros");
  expect(currentNote(notes, "/arquivo/abc", "?campanha=c1")).toBe("bestiario");
});
it("takes initials from the meaningful words", () => {
  expect(initialsOf("O Segredo na Ilha")).toBe("SI");
  expect(initialsOf("Ecos do Porto")).toBe("EP");
  expect(initialsOf("Oi")).toBe("OI");
});
```

- [ ] **Step 2: Run** `npx vitest run src/features/shell/campaignNav.test.ts` → FAIL.
- [ ] **Step 3: Implement `campaignNav.ts`** (o `NAV` de `AppShell` muda para cá como `generalNotes(null)`, mantendo o filtro de `audience`). → PASS.
- [ ] **Step 4: `CampaignSwitcher` e `AppShell`**
  - Com `useOpenCampaign().campaign`: `CampaignSwitcher` no lugar do post-it Campanhas, as `campaignNotes`, um `<hr>` tracejado sem texto e as `generalNotes`. O `aria-current="page"` vem de `currentNote`.
  - Sem campanha: o menu de hoje.
  - Estilos: o post-it largo ocupa `grid-column: 1 / -1` no mural aberto; no trilho recolhido e na faixa do celular segue o tamanho dos outros post-its (DESIGN.md, App Shell).
- [ ] **Step 5: e2e** — `"opening a campaign puts its parts in the menu and closing brings the menu back"`: `/campanhas` → clica a campanha → no `nav "Principal"` aparecem os links Mesa, Agentes, Bestiário, Homebrew, Membros e Catálogo; o link Homebrew tem `href` com `fonte=homebrew`; vai para `/lixeira` e a campanha continua no menu; abre o seletor → "Fechar campanha" → `toHaveURL(/\/campanhas$/)` e o link "Campanhas" voltou. Jogador: sem link Bestiário.

Run: `npx playwright test e2e/campaigns.spec.ts e2e/smoke.spec.ts` → PASS.

- [ ] **Step 6: Note the commit** — `feat: put the open campaign and its parts in the menu`

---

### Task 8: DESIGN.md, suíte completa e script de commit

**Files:**

- Modify: `DESIGN.md` (App Shell, Gaveta de campanhas, Mural do arquivo, Catálogo; tira "Abas da pasta", "Bestiário da campanha" e "Homebrew" da gaveta e descreve onde moram agora)
- Create: `.migration/issue-campaign-menu.ps1`

- [ ] **Step 1: Atualizar DESIGN.md** com o que foi construído (post-it largo da campanha e o recolhido, página da campanha com a prévia, escolha de escopo no Bestiário, "Mostrar" e marca HB no Catálogo, linha nova e painel lateral de homebrew).
- [ ] **Step 2: Rodar tudo**

Run: `npm run check` → PASS (tsc, eslint, prettier, vitest).
Run: `npx playwright test` → PASS.

- [ ] **Step 3: Escrever `.migration/issue-campaign-menu.ps1`** no molde de `.migration/issue-campaign-home.ps1` (checa a `dev`, cria `issue/campaign-menu`, `git reset -q`, um `git add` + `Save-Commit` por grupo, confere `status --porcelain`, volta para a `dev` e faz `merge --no-ff`). Commits, nesta ordem:
  1. `src/features/campaigns/scope.*`, `src/features/shell/openCampaign.*` — mensagem da Task 1.
  2. Arquivos da Task 2 — mensagem da Task 2.
  3. Arquivos da Task 3 — mensagem da Task 3.
  4. Arquivos das Tasks 4 e 5 (homebrew no Catálogo e criação) — `feat: move campaign homebrew into the catalog and create it from the list, a book entry or the sheet drawer`.
  5. Arquivos da Task 6 (inclui as remoções com `git add -A src/features/campaigns`) — mensagem da Task 6.
  6. Arquivos da Task 7 e `e2e` — mensagem da Task 7.
  7. `DESIGN.md docs` — `docs: describe the campaign in the menu, the campaign page and homebrew in the catalog`.
