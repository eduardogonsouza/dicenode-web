import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { creatures, objectItems, signedAssets, tokenItems } from "./fixtures/archive";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN = "a".repeat(64);
const CHARACTER_ID = "f6f6f6f6-0000-4000-8000-000000000001";
const HOMEBREW_ID = "abababab-0000-4000-8000-000000000001";
const catalog = JSON.parse(
  readFileSync(new URL("./fixtures/catalog.json", import.meta.url), "utf8"),
) as { entries: unknown[] };
const now = new Date().toISOString();

const campaign = {
  id: CAMPAIGN_ID,
  name: "O Segredo na Ilha",
  description: "Investigação na ilha de Santo Berço.",
  deletedAt: null,
  tabletopId: TABLETOP_ID,
  tabletopUpdatedAt: now,
  role: "master",
  createdAt: now,
  updatedAt: now,
};

const tabletop = {
  id: TABLETOP_ID,
  campaignId: CAMPAIGN_ID,
  name: "Mansão, térreo",
  revision: 3,
  snapshotUpdatedAt: now,
  deletedAt: null,
  previousSnapshotAt: null,
  createdAt: now,
  updatedAt: now,
};

const members = [
  { userId: profile.id, role: "master", displayName: "Mestre", creator: true, joinedAt: now },
  { userId: "user-2", role: "player", displayName: "Beto", creator: false, joinedAt: now },
];

const folderApi = {
  "GET /campaigns": ok({ campaigns: [campaign] }),
  "GET /profile": ok(profile),
  [`GET /tabletops/${TABLETOP_ID}`]: ok(tabletop),
  [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({ members }),
  [`GET /campaigns/${CAMPAIGN_ID}/invites`]: ok({ invites: [] }),
};

test.beforeEach(async ({ page }) => {
  await storeSession(page, tokens("live"));
});

test("a campaign opens on its own page with the table and the group", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok({ ...tabletop, snapshot: null }),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [] }),
  });

  await page.goto("/campanhas");
  await page.getByRole("link", { name: /O Segredo na Ilha/ }).click();

  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}$`));
  const table = page.getByRole("region", { name: "Mesa" });
  await expect(table.getByText("Mansão, térreo")).toBeVisible();
  await expect(table.getByRole("link", { name: "Abrir a mesa" })).toHaveAttribute(
    "href",
    `/mesa/${TABLETOP_ID}`,
  );
  const groupCard = page.getByRole("region", { name: "Grupo" });
  await expect(groupCard).toContainText("Beto");
  await expect(groupCard).toContainText("Ainda não criou o agente desta campanha");

  await page.getByRole("button", { name: "Opções da mesa" }).click();
  await expect(page.getByRole("menuitem", { name: "Mover mesa para a lixeira" })).toBeVisible();
  await page.keyboard.press("Escape");

  await groupCard.getByRole("link", { name: "Convidar jogador" }).click();
  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}/membros$`));
  const group = page.getByRole("region", { name: "Grupo da campanha" });
  await expect(group.getByRole("region", { name: "Jogadores" })).toContainText("Beto");
  await expect(group.getByText("Convidar jogador")).toBeVisible();
});

test("a player enters the table without loading the master's map", async ({ page }) => {
  const calls = await mockApi(page, {
    ...folderApi,
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok({ ...tabletop, snapshot: null }),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [] }),
  });

  await page.goto(`/campanhas/${CAMPAIGN_ID}`);

  await expect(page.getByRole("link", { name: "Entrar na mesa" })).toHaveAttribute(
    "href",
    `/mesa/${TABLETOP_ID}/jogadores`,
  );
  await expect(page.getByRole("link", { name: "Abrir a mesa" })).toHaveCount(0);
  expect(calls.some((call) => call.path.endsWith("/snapshot"))).toBe(false);
});

test("a signed-in player accepts an invite and lands on their agent", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
    "GET /characters": ok({ characters: [] }),
    [`GET /invites/${TOKEN}`]: ok({ status: "pending", campaignName: "O Segredo na Ilha" }),
    [`POST /invites/${TOKEN}/accept`]: ok({ campaignId: CAMPAIGN_ID, alreadyMember: false }),
  });

  await page.goto(`/convite/${TOKEN}`);
  await page.getByRole("button", { name: "Aceitar convite" }).click();

  await expect(page).toHaveURL(new RegExp(`/fichas\\?campanha=${CAMPAIGN_ID}$`));
  await expect(page.getByText("Você ainda não tem agente nesta campanha")).toBeVisible();
  await expect(page.getByRole("link", { name: "Criar agente para a campanha" })).toHaveAttribute(
    "href",
    `/fichas/nova?campanha=${CAMPAIGN_ID}`,
  );
  await expect(page.getByRole("link", { name: "Das minhas mesas" })).toHaveCount(0);
});

test("the master sees the players' agents with their campaign", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    "GET /characters": ok({
      characters: [
        {
          id: CHARACTER_ID,
          ownerId: "user-2",
          campaignId: CAMPAIGN_ID,
          name: "Otávio Lemos",
          playerName: "Beto",
          system: "ordem-paranormal",
          imageAssetId: null,
          revision: 1,
          data: { v: 1, progression: { nex: 25 } },
          notes: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        },
      ],
    }),
  });

  await page.goto("/fichas");

  const card = page.getByRole("link", { name: /Otávio Lemos/ });
  await expect(card).toContainText("Beto");
  await expect(card).toContainText("O Segredo na Ilha");
});

test("leaving the campaign keeps the page and closes the campaign", async ({ page }) => {
  await mockApi(page, { ...folderApi, "GET /characters": ok({ characters: [] }) });

  await page.goto(`/fichas?campanha=${CAMPAIGN_ID}`);
  const trail = page.getByRole("navigation", { name: "Você está em" });
  await expect(trail.getByRole("link", { name: "O Segredo na Ilha" })).toHaveAttribute(
    "href",
    `/campanhas/${CAMPAIGN_ID}`,
  );
  await page.getByRole("button", { name: "Sair da campanha" }).click();

  await expect(page).toHaveURL(/\/fichas$/);
  await expect(trail).toHaveCount(0);
  await page.reload();
  await expect(trail).toHaveCount(0);
});

const agent = {
  id: CHARACTER_ID,
  ownerId: profile.id,
  campaignId: CAMPAIGN_ID,
  name: "Marina Reis",
  playerName: "Bia",
  system: "ordem-paranormal",
  imageAssetId: null,
  revision: 1,
  data: {
    v: 1,
    attributes: { agi: 2, for: 1, int: 1, pre: 2, vig: 2 },
    klass: { id: "combatente", label: "Combatente" },
    progression: { nex: 5 },
  },
  notes: null,
  deletedAt: null,
  createdAt: now,
  updatedAt: now,
};

function homebrewApi(stored: unknown[]) {
  return {
    ...folderApi,
    [`POST /campaigns/${CAMPAIGN_ID}/homebrew`]: ({ body }: { body: unknown }) => {
      const draft = body as { kind: string; name: string; data: Record<string, unknown> };
      const entry = {
        ...draft,
        id: HOMEBREW_ID,
        slug: HOMEBREW_ID,
        source: "campanha",
        ownerId: profile.id,
        campaignId: CAMPAIGN_ID,
      };
      stored.push(entry);
      return { status: 201, body: entry };
    },
    [`PATCH /campaigns/${CAMPAIGN_ID}/homebrew/${HOMEBREW_ID}`]: ({ body }: { body: unknown }) => {
      const index = stored.findIndex((entry) => (entry as { id: string }).id === HOMEBREW_ID);
      const entry = { ...(stored[index] as object), ...(body as object) };
      stored[index] = entry;
      return { status: 200, body: entry };
    },
    [`DELETE /campaigns/${CAMPAIGN_ID}/homebrew/${HOMEBREW_ID}`]: () => {
      stored.splice(
        stored.findIndex((entry) => (entry as { id: string }).id === HOMEBREW_ID),
        1,
      );
      return { status: 204 };
    },
    [`GET /characters/${CHARACTER_ID}`]: ok(agent),
    [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: () => ({
      status: 200,
      body: { entries: [...catalog.entries, ...stored] },
    }),
  };
}

test("a player sees no homebrew tools in the catalog", async ({ page }) => {
  await mockApi(page, {
    ...homebrewApi([]),
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(`/catalogo/armas/faca?campanha=${CAMPAIGN_ID}`);

  await expect(page.getByRole("article", { name: "Faca" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copiar e ajustar" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Criar homebrew" })).toHaveCount(0);
  await page.goto(`/catalogo/armas/${HOMEBREW_ID}?campanha=${CAMPAIGN_ID}`);
  await expect(page.getByRole("button", { name: "Apagar" })).toHaveCount(0);
});

const collectionApi = {
  "GET /library/tokens": ok({ items: tokenItems }),
  "GET /bestiary": ok({ creatures }),
  "GET /library/objects": ok({ items: objectItems }),
  "POST /assets/sign": ok(signedAssets),
};

test("the bestiary page shows a campaign's creatures with copies marked", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    ...collectionApi,
    [`GET /campaigns/${CAMPAIGN_ID}/bestiary`]: ok({
      creatures: [
        { ...creatures[0], linked: true },
        { ...creatures[1], linked: false },
      ],
      tokens: tokenItems.filter(({ name }) => name !== "Agatha"),
      objects: [],
    }),
  });

  await page.goto(`/arquivo?campanha=${CAMPAIGN_ID}`);

  await expect(page.getByRole("heading", { name: "Bestiário", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Vulto/ })).toContainText("Só nesta campanha");
  await expect(page.getByRole("link", { name: /Zumbi de Sangue/ })).not.toContainText(
    "Só nesta campanha",
  );
  await page.getByRole("link", { name: /Zumbi de Sangue/ }).click();
  await expect(page.getByRole("button", { name: "Editar só nesta campanha" })).toBeVisible();
});

test("a campaign the account only plays leaves the bestiary on the collection", async ({
  page,
}) => {
  await mockApi(page, {
    ...folderApi,
    ...collectionApi,
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(`/arquivo?campanha=${CAMPAIGN_ID}`);

  await expect(page.getByRole("link", { name: /Zumbi de Sangue/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bestiário", exact: true })).toBeVisible();
});

const lanca = {
  id: HOMEBREW_ID,
  kind: "weapon",
  slug: HOMEBREW_ID,
  name: "Lança de osso",
  source: "campanha",
  ownerId: profile.id,
  campaignId: CAMPAIGN_ID,
  data: {
    proficiency: "armas_simples",
    grip: "duas-maos",
    purpose: "corpo-a-corpo",
    category: 0,
    damage: "1d8",
    critical: "19/x2",
    range: "",
    damageType: "perfuracao",
    slots: 1,
    note: "",
  },
};

const catalogApi = {
  [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: ok({ entries: [...catalog.entries, lanca] }),
};

test("the catalog mixes the campaign's homebrew and keeps the campaign across kinds", async ({
  page,
}) => {
  await mockApi(page, { ...folderApi, ...catalogApi });

  await page.goto(`/catalogo/armas?campanha=${CAMPAIGN_ID}`);
  const line = page.getByRole("link", { name: /Lança de osso/ });
  await expect(line).toContainText("HB · O Segredo na Ilha");
  await line.click();
  await expect(page.getByRole("button", { name: "Editar" })).toBeVisible();

  await page.getByRole("link", { name: /^Poderes/ }).click();
  await expect(page).toHaveURL(new RegExp(`campanha=${CAMPAIGN_ID}`));

  await page.goto(`/catalogo?campanha=${CAMPAIGN_ID}&fonte=homebrew`);
  await expect(page).toHaveURL(/\/catalogo\/armas\?/);
  await expect(page.getByRole("link", { name: /Faca/ })).toHaveCount(0);
});

test("a player reads the campaign's homebrew without editing it", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    ...catalogApi,
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(`/catalogo/armas/${HOMEBREW_ID}?campanha=${CAMPAIGN_ID}`);

  await expect(page.getByRole("article", { name: "Lança de osso" })).toContainText(
    "HB · O Segredo na Ilha",
  );
  await expect(page.getByRole("button", { name: "Editar" })).toHaveCount(0);
});

const pageApi = {
  ...folderApi,
  [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok({ ...tabletop, snapshot: null }),
  [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [] }),
};

test("opening a campaign puts its parts in the menu and closing brings the menu back", async ({
  page,
}) => {
  await mockApi(page, pageApi);

  await page.goto("/campanhas");
  await page.getByRole("link", { name: /O Segredo na Ilha/ }).click();

  const menu = page.getByRole("navigation", { name: "Principal" });
  for (const name of ["Mesa", "Agentes", "Bestiário", "Homebrew", "Membros", "Catálogo"]) {
    await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(menu.getByRole("link", { name: "Homebrew", exact: true })).toHaveAttribute(
    "href",
    `/catalogo?campanha=${CAMPAIGN_ID}&fonte=homebrew`,
  );
  await expect(menu.getByRole("link", { name: "Mesa", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page.getByRole("button", { name: "Conta de Mestre" }).click();
  await page.getByRole("menuitem", { name: "Configurações" }).click();
  await expect(page).toHaveURL(/\/configuracoes$/);
  const switcher = menu.getByRole("button", { name: "Campanha aberta: O Segredo na Ilha" });
  await expect(switcher).toBeVisible();

  await switcher.click();
  await page.getByRole("menuitem", { name: "Fechar campanha" }).click();
  await expect(page).toHaveURL(/\/configuracoes$/);
  await expect(menu.getByRole("link", { name: "Campanhas", exact: true })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Mesa", exact: true })).toHaveCount(0);
});

test("a player's campaign menu has no bestiary", async ({ page }) => {
  await mockApi(page, {
    ...pageApi,
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(`/campanhas/${CAMPAIGN_ID}`);

  const menu = page.getByRole("navigation", { name: "Principal" });
  await expect(menu.getByRole("link", { name: "Mesa", exact: true })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Bestiário", exact: true })).toHaveCount(0);
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("switching homebrew kinds keeps the campaign and the source but not the search", async ({
  page,
}) => {
  await mockApi(page, homebrewApi([lanca]));

  await page.goto(`/catalogo/poderes?campanha=${CAMPAIGN_ID}&fonte=homebrew&q=faca`);
  await page.getByRole("link", { name: /^Armas/ }).click();

  await expect(page).toHaveURL(new RegExp(`campanha=${CAMPAIGN_ID}`));
  await expect(page).toHaveURL(/fonte=homebrew/);
  await expect(page).not.toHaveURL(/q=faca/);
});

test("the campaign bestiary signs portraits through the campaign", async ({ page }) => {
  const calls = await mockApi(page, {
    ...folderApi,
    ...collectionApi,
    [`POST /campaigns/${CAMPAIGN_ID}/assets/sign`]: ok(signedAssets),
    [`GET /campaigns/${CAMPAIGN_ID}/bestiary`]: ok({
      creatures: [{ ...creatures[0], linked: false }],
      tokens: tokenItems.slice(0, 1),
      objects: [],
    }),
  });

  await page.goto(`/arquivo?campanha=${CAMPAIGN_ID}`);
  await expect(page.getByRole("link", { name: /Zumbi de Sangue/ })).toBeVisible();

  await expect
    .poll(() => calls.some((call) => call.path === `POST /campaigns/${CAMPAIGN_ID}/assets/sign`))
    .toBe(true);
});

test("a campaign list that arrives late does not rebuild the sheet", async ({ page }) => {
  const base = homebrewApi([]);
  const listCampaigns = base["GET /campaigns"];
  await mockApi(page, {
    ...base,
    "GET /campaigns": async () => {
      await wait(1500);
      return listCampaigns();
    },
  });

  await page.goto(`/fichas/${CHARACTER_ID}`);
  const name = page.getByRole("button", { name: "Arma do livro" });
  await expect(name).toBeVisible();
  const before = await name.elementHandle();
  await wait(2000);

  expect(await before?.evaluate((node) => node.isConnected)).toBe(true);
});

test("a campaign link waits for the campaign list instead of showing everything", async ({
  page,
}) => {
  const base = homebrewApi([]);
  const listCampaigns = base["GET /campaigns"];
  await mockApi(page, {
    ...base,
    "GET /characters": ok({ characters: [] }),
    "GET /campaigns": async () => {
      await wait(1500);
      return listCampaigns();
    },
  });

  await page.goto(`/fichas?campanha=${CAMPAIGN_ID}`);

  await expect(page.getByText("Abrindo a campanha…")).toBeVisible();
  await expect(page.getByText("Nenhum agente ainda")).toHaveCount(0);
  await expect(page.getByText("Você ainda não tem agente nesta campanha")).toHaveCount(0);
});

test("searching the agents with no match says so", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    "GET /characters": ok({
      characters: [{ ...agent, ownerId: "user-2", name: "Otávio Lemos" }],
    }),
  });

  await page.goto("/fichas");
  await page.getByLabel("Procurar nos agentes").fill("zzz");

  await expect(page.getByRole("link", { name: /Otávio Lemos/ })).toHaveCount(0);
  await expect(page.getByText("Nenhum agente com essa busca ou esses filtros.")).toBeVisible();
});

test("the catalog no longer offers Livro or Homebrew filters", async ({ page }) => {
  await mockApi(page, homebrewApi([lanca]));

  await page.goto(`/catalogo/armas?campanha=${CAMPAIGN_ID}`);

  await expect(page.getByRole("link", { name: /Lança de osso/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mostrar" })).toHaveCount(0);
});

const faroleiro = {
  id: "cdcdcdcd-0000-4000-8000-000000000001",
  kind: "class",
  slug: "cdcdcdcd-0000-4000-8000-000000000001",
  name: "Faroleiro",
  source: "campanha",
  ownerId: profile.id,
  campaignId: CAMPAIGN_ID,
  data: {
    tagline: "Guarda a luz.",
    paragraphs: [],
    progression: "nex",
    pv: { base: 16, perNex: 4, attribute: "vig", attributeInGain: true },
    pe: { base: 2, perNex: 2, attribute: "pre", attributeInGain: true },
    san: { base: 12, perNex: 3, attribute: null, attributeInGain: false },
    skills: { trained: [], choices: [], freeBase: 1, freeUsesIntellect: true },
    proficiencies: ["armas_simples"],
    abilities: [{ name: "Golpe do farol", description: "Luz que fere." }],
    nexTable: [{ nex_percentual: 5, habilidades: ["Golpe do farol"] }],
  },
};

test("a player creating an agent sees the campaign's class as only at this table", async ({
  page,
}) => {
  await mockApi(page, {
    ...homebrewApi([faroleiro]),
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(`/fichas/nova?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: /Acadêmico/ }).click();
  await page.getByRole("button", { name: "Escolher Acadêmico" }).click();

  await expect(page.getByText("Faroleiro").first()).toBeVisible();
  await expect(page.getByText("Só nesta mesa").first()).toBeVisible();
});

test("creating an agent asks for the campaign first and puts its homebrew on top", async ({
  page,
}) => {
  await mockApi(page, {
    ...homebrewApi([faroleiro]),
    "GET /catalog": ok(catalog),
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto("/fichas/nova");
  await expect(
    page.getByRole("heading", { name: "Este agente é para alguma campanha?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /O Segredo na Ilha/ }).click();
  await page.getByRole("button", { name: /Acadêmico/ }).click();
  await page.getByRole("button", { name: "Escolher Acadêmico" }).click();

  await expect(page.getByRole("tab").first()).toContainText("Faroleiro");
});

test("a class an agent uses cannot be deleted", async ({ page }) => {
  await mockApi(page, {
    ...homebrewApi([faroleiro]),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({
      characters: [
        { ...agent, data: { ...agent.data, klass: { id: faroleiro.slug, label: "Faroleiro" } } },
      ],
    }),
  });

  await page.goto(`/catalogo/classes/${faroleiro.slug}?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Apagar" }).click();

  const warning = page.getByRole("dialog", { name: "Faroleiro está em uso" });
  await expect(warning).toContainText("Marina Reis");
  await expect(warning.getByRole("button", { name: "Apagar" })).toHaveCount(0);
});

const homebrewPage = (path: string) => `/catalogo/${path}?campanha=${CAMPAIGN_ID}&fonte=homebrew`;
const homebrewCalls = (calls: { path: string }[], method: string) =>
  calls.filter((call) => call.path.startsWith(`${method} /campaigns/${CAMPAIGN_ID}/homebrew`)) as {
    path: string;
    body: unknown;
  }[];

test("Criar arma creates the weapon at once and opens its sheet to edit", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("armas"));
  await page.getByRole("button", { name: "Criar arma" }).first().click();

  await expect(page).toHaveURL(/editar=novo/);
  expect(homebrewCalls(calls, "POST")[0]?.body).toMatchObject({
    kind: "weapon",
    name: "Nova arma",
  });
  const sheet = page.getByRole("region", { name: /^Editar / });
  await sheet.getByLabel("Nome", { exact: true }).fill("Lança de osso");
  await sheet.getByRole("button", { name: "Usar 1d10" }).click();
  await expect(sheet.getByLabel("Dano", { exact: true })).toHaveValue("1d10");
  await sheet.getByRole("button", { name: "Salvar" }).click();

  await expect(page).not.toHaveURL(/editar/);
  await expect(
    page.getByRole("main").getByRole("article", { name: "Lança de osso" }),
  ).toContainText("HB · O Segredo na Ilha");
  expect(homebrewCalls(calls, "PATCH").at(-1)?.body).toMatchObject({
    name: "Lança de osso",
    data: { damage: "1d10" },
  });
});

test("the homebrew page keeps all nine kinds and asks to create on an empty one", async ({
  page,
}) => {
  const calls = await mockApi(page, homebrewApi([lanca]));

  await page.goto(homebrewPage("poderes"));

  const kinds = page.getByRole("navigation", { name: "Partes do catálogo" });
  await expect(kinds.getByRole("link")).toHaveCount(9);
  await expect(kinds.getByRole("link", { name: /Patentes/ })).toHaveCount(0);
  const empty = page.getByRole("region", { name: "Nenhum poder nesta campanha" });
  await expect(empty).toContainText("Deseja criar?");
  await empty.getByLabel("Começar de um poder do livro").fill("artista");
  await empty.getByRole("button", { name: /^Artista Marcial/ }).click();
  await empty.getByRole("button", { name: "Partir desta" }).click();

  await expect(page).toHaveURL(/editar=novo/);
  expect(homebrewCalls(calls, "POST")[0]?.body).toMatchObject({
    kind: "power",
    name: "Artista Marcial",
  });
});

test("a player sees an empty kind without create buttons", async ({ page }) => {
  await mockApi(page, {
    ...homebrewApi([]),
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(homebrewPage("poderes"));

  await expect(page.getByText("Quando o mestre criar")).toBeVisible();
  await expect(page.getByRole("button", { name: /Criar/ })).toHaveCount(0);
});

test("a player with the edit address still reads the homebrew", async ({ page }) => {
  await mockApi(page, {
    ...homebrewApi([lanca]),
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(`/catalogo/armas/${HOMEBREW_ID}?campanha=${CAMPAIGN_ID}&fonte=homebrew&editar=1`);

  await expect(
    page.getByRole("main").getByRole("article", { name: "Lança de osso" }),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: /^Editar/ })).toHaveCount(0);
});

test("Excluir deletes the new entry and saves nothing after", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("armas"));
  await page.getByRole("button", { name: "Criar arma" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });
  await sheet.getByLabel("Nome", { exact: true }).fill("Rascunho");
  await sheet.getByRole("button", { name: "Excluir" }).click();

  await expect(page.getByRole("region", { name: "Nenhuma arma nesta campanha" })).toBeVisible();
  await wait(1000);
  expect(homebrewCalls(calls, "DELETE")).toHaveLength(1);
  expect(homebrewCalls(calls, "PATCH")).toHaveLength(0);
});

test("an empty name is never saved", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("armas"));
  await page.getByRole("button", { name: "Criar arma" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });
  await sheet.getByLabel("Nome", { exact: true }).fill("");

  await expect(sheet.getByText("Dê um nome para salvar")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Salvar" })).toBeDisabled();
  await wait(1000);
  expect(homebrewCalls(calls, "PATCH")).toHaveLength(0);
});

test("a double click on Criar arma creates one weapon", async ({ page }) => {
  const stored: unknown[] = [];
  const base = homebrewApi(stored);
  const create = base[`POST /campaigns/${CAMPAIGN_ID}/homebrew`];
  const calls = await mockApi(page, {
    ...base,
    [`POST /campaigns/${CAMPAIGN_ID}/homebrew`]: async (request: { body: unknown }) => {
      await wait(400);
      return create(request);
    },
  });

  await page.goto(homebrewPage("armas"));
  await page
    .getByRole("region", { name: "Nenhuma arma nesta campanha" })
    .getByRole("button", { name: "Criar arma" })
    .dblclick();

  await expect(page.getByRole("region", { name: "Editar Nova arma" })).toBeVisible();
  expect(homebrewCalls(calls, "POST")).toHaveLength(1);
});

test("Copiar e ajustar in the catalog opens the homebrew sheet", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo/armas/faca?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Copiar e ajustar" }).click();

  await expect(page).toHaveURL(/fonte=homebrew/);
  await expect(page).toHaveURL(/editar=novo/);
  const sheet = page.getByRole("region", { name: /^Editar / });
  await expect(sheet.getByLabel("Dano", { exact: true })).toHaveValue("1d4");
  expect(homebrewCalls(calls, "POST")[0]?.body).toMatchObject({
    kind: "weapon",
    data: { damage: "1d4" },
  });
});

test("Editar opens the same sheet without Excluir", async ({ page }) => {
  await mockApi(page, homebrewApi([lanca]));

  await page.goto(`/catalogo/armas/${HOMEBREW_ID}?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Editar" }).click();

  await expect(page).toHaveURL(/editar=1/);
  const sheet = page.getByRole("region", { name: /^Editar / });
  await expect(sheet.getByLabel("Nome", { exact: true })).toHaveValue("Lança de osso");
  await expect(sheet.getByRole("button", { name: "Excluir" })).toHaveCount(0);
});

test("the master creates a condition from the homebrew page", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("condicoes"));
  await page.getByRole("button", { name: "Criar condição" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });
  await sheet.getByLabel("Nome", { exact: true }).fill("Ensopado");
  await sheet.getByRole("button", { name: "Fadiga" }).click();
  await sheet.getByRole("button", { name: "Salvar" }).click();

  await expect(page.getByRole("main").getByRole("article", { name: "Ensopado" })).toBeVisible();
  expect(homebrewCalls(calls, "PATCH").at(-1)?.body).toMatchObject({
    name: "Ensopado",
    data: { group: "fadiga" },
  });
});

test("the master copies a book class and keeps its NEX table", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo/classes/combatente?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Copiar e ajustar" }).click();

  await expect(page.getByRole("region", { name: "Editar Combatente" })).toBeVisible();
  const body = homebrewCalls(calls, "POST")[0]?.body as {
    kind: string;
    data: { nexTable: unknown[] };
  };
  expect(body.kind).toBe("class");
  expect(body.data.nexTable.length).toBeGreaterThan(3);
});

test("the master builds a class from scratch with its own NEX table", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("classes"));
  await page.getByRole("button", { name: "Criar classe" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });
  await sheet.getByLabel("Nome", { exact: true }).fill("Faroleiro");
  await expect(sheet.getByRole("button", { name: /^5%/ })).toHaveAttribute("aria-expanded", "true");
  await sheet.getByRole("button", { name: "Escrever uma nova" }).click();
  await sheet.getByLabel("Nome de Nova habilidade").fill("Golpe do farol");
  await sheet.getByRole("button", { name: /^15%/ }).click();
  await sheet.getByRole("button", { name: "Vaga de poder" }).click();
  await sheet.getByRole("button", { name: /^20%/ }).click();
  await sheet.getByRole("button", { name: "Golpe do farol", exact: true }).click();
  await sheet.getByRole("button", { name: "Mover Golpe do farol para depois" }).click();
  await sheet.getByRole("button", { name: "Salvar" }).click();

  await expect(page.getByRole("main").getByRole("article", { name: "Faroleiro" })).toBeVisible();
  expect(homebrewCalls(calls, "PATCH").at(-1)?.body).toMatchObject({
    data: {
      pd: { base: 6, perNex: 3, attribute: "pre" },
      abilities: [{ name: "Golpe do farol" }],
      nexTable: expect.arrayContaining([
        { nex_percentual: 5, habilidades: ["Golpe do farol"] },
        { nex_percentual: 15, habilidades: ["Poder de faroleiro"] },
        { nex_percentual: 20, habilidades: [] },
        { nex_percentual: 25, habilidades: ["Golpe do farol"] },
      ]),
    },
  });
});

test("rituals no longer offer the Real element", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("rituais"));
  await page.getByRole("button", { name: "Criar ritual" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });

  await expect(
    sheet.getByRole("group", { name: "Elemento" }).getByRole("button", { name: "Medo" }),
  ).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Real" })).toHaveCount(0);
});

test("the master brings a book ability into a class", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("classes"));
  await page.getByRole("button", { name: "Criar classe" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });
  await sheet.getByRole("button", { name: "Trazer de outra classe" }).click();
  const bring = page.getByRole("dialog", { name: "Trazer uma habilidade" });
  await bring.getByLabel("Procurar habilidade").fill("ataque especial");
  await bring
    .getByRole("button", { name: /Ataque Especial/ })
    .first()
    .click();
  await bring.getByRole("button", { name: "Trazer para Nova classe" }).click();

  await expect(sheet.getByRole("button", { name: "Tirar Ataque Especial do 5%" })).toBeVisible();
  await sheet.getByRole("button", { name: /^10%/ }).click();
  await sheet.getByRole("button", { name: "Trazer de outra classe" }).click();
  await bring.getByLabel("Procurar habilidade").fill("ataque especial");
  await bring
    .getByRole("button", { name: /Ataque Especial/ })
    .first()
    .click();
  await expect(bring.getByText("Já está no banco.")).toBeVisible();
});

test("a trail places one ability per NEX", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("trilhas"));
  await page.getByRole("button", { name: "Criar trilha" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });
  await sheet.getByRole("button", { name: /^40%/ }).click();
  await sheet.getByRole("button", { name: "Escrever uma nova" }).click();
  await sheet.getByLabel("Nome de Nova habilidade").fill("Eco");
  await expect(sheet.getByRole("button", { name: "Escrever uma nova" })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Salvar" }).click();

  await expect(page).not.toHaveURL(/editar/);
  expect(homebrewCalls(calls, "PATCH").at(-1)?.body).toMatchObject({
    data: { abilities: [{ name: "Eco", nex: 40 }] },
  });
});

test("the class switch shows PD in place of PE and SAN", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(homebrewPage("classes"));
  await page.getByRole("button", { name: "Criar classe" }).first().click();
  const sheet = page.getByRole("region", { name: /^Editar / });
  const vitals = sheet.getByRole("group", { name: "Vida" });
  await expect(vitals.getByText("SAN", { exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "PD (Determinação)" }).click();

  await expect(vitals.getByText("PD", { exact: true })).toBeVisible();
  await expect(vitals.getByText("SAN", { exact: true })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Luta FOR" }).click();
  await expect(sheet.getByText("1 escolhida · toque para marcar")).toHaveCount(2);
});
