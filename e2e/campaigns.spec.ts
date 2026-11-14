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
  await expect(page.getByRole("region", { name: "Grupo" })).toContainText(
    "Nenhum agente nesta campanha ainda.",
  );

  await page.getByRole("link", { name: "Convidar" }).click();
  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}/membros$`));
  await expect(page.getByRole("region", { name: "Membros" })).toContainText("Beto");
  await expect(page.getByRole("region", { name: "Convites" })).toBeVisible();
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
  await expect(page.getByRole("link", { name: "Criar agente" })).toHaveAttribute(
    "href",
    `/fichas/nova?campanha=${CAMPAIGN_ID}`,
  );
  await expect(page.getByRole("link", { name: "Das minhas mesas" })).toHaveCount(0);
});

test("the master sees the players' agents under Das minhas mesas", async ({ page }) => {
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

  await page.goto("/fichas?aba=mesas");

  const table = page.getByRole("region", { name: "O Segredo na Ilha" });
  await expect(table.getByText("Otávio Lemos")).toBeVisible();
  await expect(table.getByText("jogador: Beto")).toBeVisible();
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
    [`GET /characters/${CHARACTER_ID}`]: ok(agent),
    [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: () => ({
      status: 200,
      body: { entries: [...catalog.entries, ...stored] },
    }),
  };
}

test("the master starts a weapon from a new row in the catalog", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo/armas?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Criar homebrew" }).click();
  await page.getByLabel("Nome do novo homebrew").press("Escape");
  await expect(page.getByLabel("Nome do novo homebrew")).toHaveCount(0);

  await page.getByRole("button", { name: "Criar homebrew" }).click();
  await page.getByLabel("Nome do novo homebrew").press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Criar homebrew" }).click();
  await page.getByLabel("Nome do novo homebrew").fill("Lança de osso");
  await page.getByLabel("Nome do novo homebrew").press("Enter");
  const panel = page.getByRole("dialog", { name: "Novo homebrew" });
  await expect(panel.getByLabel("Nome", { exact: true })).toHaveValue("Lança de osso");
  await panel.getByRole("button", { name: "Criar" }).click();
  await expect(
    page.getByRole("main").getByRole("article", { name: "Lança de osso" }),
  ).toContainText("HB · O Segredo na Ilha");
});

test("the master copies a book weapon and adjusts it", async ({ page }) => {
  const calls = await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo/armas/faca?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Copiar e ajustar" }).click();
  const panel = page.getByRole("dialog", { name: "Novo homebrew" });
  await expect(panel.getByLabel("Dano", { exact: true })).toHaveValue("1d4");
  await panel.getByLabel("Nome", { exact: true }).fill("Faca de osso");
  await panel.getByRole("button", { name: "Criar" }).click();

  await expect(page.getByRole("main").getByRole("article", { name: "Faca de osso" })).toBeVisible();
  const created = calls.find((call) => call.path === `POST /campaigns/${CAMPAIGN_ID}/homebrew`);
  expect(created?.body).toMatchObject({ kind: "weapon", data: { damage: "1d4" } });
});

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

test("the master creates a missing weapon from the sheet drawer", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(`/fichas/${CHARACTER_ID}`);
  await page.getByRole("button", { name: "Arma do catálogo" }).click();
  const weapons = page.getByRole("dialog", { name: "Arma do catálogo" });
  await weapons.getByLabel("Procurar no catálogo").fill("arpão");
  await weapons.getByRole("button", { name: "Criar 'arpão' como arma desta campanha" }).click();
  const panel = page.getByRole("dialog", { name: "Novo homebrew" });
  await expect(panel.getByLabel("Nome", { exact: true })).toHaveValue("arpão");
  await panel.getByRole("button", { name: "Criar" }).click();

  await expect(panel).toHaveCount(0);
  await expect(weapons.getByRole("article", { name: "arpão" })).toContainText("Arma da campanha");
});

test("a player's sheet drawer offers no homebrew", async ({ page }) => {
  await mockApi(page, {
    ...homebrewApi([]),
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
  });

  await page.goto(`/fichas/${CHARACTER_ID}`);
  await page.getByRole("button", { name: "Arma do catálogo" }).click();
  const weapons = page.getByRole("dialog", { name: "Arma do catálogo" });
  await weapons.getByLabel("Procurar no catálogo").fill("arpão");

  await expect(weapons.getByText("Nada com esse nome aqui.")).toBeVisible();
  await expect(weapons.getByRole("button", { name: /Criar 'arpão'/ })).toHaveCount(0);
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

  await expect(
    page
      .getByRole("navigation", { name: "De onde" })
      .getByRole("link", { name: "O Segredo na Ilha" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: /Vulto/ })).toContainText("só aqui");
  await expect(page.getByRole("link", { name: /Zumbi de Sangue/ })).not.toContainText("só aqui");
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
  await expect(page.getByRole("navigation", { name: "De onde" })).toHaveCount(0);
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

  await menu.getByRole("link", { name: "Configurações", exact: true }).click();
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

test("a double click on Criar saves the homebrew once", async ({ page }) => {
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

  await page.goto(`/catalogo/armas?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Criar homebrew" }).click();
  await page.getByLabel("Nome do novo homebrew").fill("Lança de osso");
  await page.getByLabel("Nome do novo homebrew").press("Enter");
  await page
    .getByRole("dialog", { name: "Novo homebrew" })
    .getByRole("button", { name: "Criar" })
    .dblclick();

  await expect(
    page.getByRole("main").getByRole("article", { name: "Lança de osso" }),
  ).toBeVisible();
  expect(
    calls.filter((call) => call.path === `POST /campaigns/${CAMPAIGN_ID}/homebrew`),
  ).toHaveLength(1);
});

test("switching homebrew kinds keeps the campaign and the source but not the search", async ({
  page,
}) => {
  await mockApi(page, homebrewApi([lanca]));

  await page.goto(`/catalogo/armas?campanha=${CAMPAIGN_ID}&fonte=homebrew&q=faca`);
  await page.getByRole("link", { name: /^Poderes/ }).click();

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

test("the homebrew shortcut says when the campaign has none yet", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo?campanha=${CAMPAIGN_ID}&fonte=homebrew`);

  await expect(page.getByText("Nenhum homebrew ainda")).toBeVisible();
  await expect(page.getByText("Nada com essa busca.")).toHaveCount(0);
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
  const name = page.getByRole("button", { name: "Arma do catálogo" });
  await expect(name).toBeVisible();
  const before = await name.elementHandle();
  await wait(2000);

  expect(await before?.evaluate((node) => node.isConnected)).toBe(true);
});

test("escape on the new homebrew row gives focus back to Criar homebrew", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo/armas?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Criar homebrew" }).click();
  await page.getByLabel("Nome do novo homebrew").press("Escape");

  await expect(page.getByRole("button", { name: "Criar homebrew" })).toBeFocused();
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

test("the edit panel keeps its title while it closes", async ({ page }) => {
  await mockApi(page, homebrewApi([lanca]));

  await page.goto(`/catalogo/armas/${HOMEBREW_ID}?campanha=${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Editar" }).click();
  const panel = page.getByRole("dialog", { name: "Editar Lança de osso" });
  await expect(panel).toBeVisible();
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { titles: string[] }).titles = seen;
    new MutationObserver(() => {
      const title = document.querySelector("[role=dialog] h2");
      if (title?.textContent) seen.push(title.textContent);
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await panel.getByRole("button", { name: "Cancelar" }).click();
  await expect(panel).toHaveCount(0);

  const titles = await page.evaluate(() => (window as unknown as { titles: string[] }).titles);
  expect(titles).not.toContain("Novo homebrew");
});

test("searching the tables tab hides campaigns with no match", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    "GET /characters": ok({
      characters: [{ ...agent, ownerId: "user-2", name: "Otávio Lemos" }],
    }),
  });

  await page.goto("/fichas?aba=mesas");
  await page.getByLabel("Procurar nos agentes").fill("zzz");

  await expect(page.getByRole("region", { name: "O Segredo na Ilha" })).toHaveCount(0);
  await expect(page.getByText("Nenhuma ficha com esse nome.")).toBeVisible();
});

test("the homebrew page shows only homebrew kinds and creates from the title", async ({ page }) => {
  await mockApi(page, homebrewApi([lanca]));

  await page.goto(`/catalogo?campanha=${CAMPAIGN_ID}&fonte=homebrew`);

  await expect(page.getByRole("heading", { name: "Homebrew", level: 1 })).toBeVisible();
  const kinds = page.getByRole("navigation", { name: "Partes do catálogo" });
  await expect(kinds.getByRole("link")).toHaveCount(4);
  await expect(kinds.getByRole("link", { name: /Origens/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Livro" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Faca/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Criar homebrew" }).click();
  await expect(page.getByLabel("Nome do novo homebrew")).toBeFocused();
});

test("an empty homebrew page offers a shortcut per kind", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo?campanha=${CAMPAIGN_ID}&fonte=homebrew`);
  await page.getByRole("button", { name: "Ritual", exact: true }).click();

  const panel = page.getByRole("dialog", { name: "Novo homebrew" });
  await expect(panel.getByRole("button", { name: "Ritual", pressed: true })).toBeVisible();
});

test("the catalog no longer offers Livro or Homebrew filters", async ({ page }) => {
  await mockApi(page, homebrewApi([lanca]));

  await page.goto(`/catalogo/armas?campanha=${CAMPAIGN_ID}`);

  await expect(page.getByRole("link", { name: /Lança de osso/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mostrar" })).toHaveCount(0);
});

test("the homebrew panel shows the sheet card as it is filled", async ({ page }) => {
  await mockApi(page, homebrewApi([]));

  await page.goto(`/catalogo?campanha=${CAMPAIGN_ID}&fonte=homebrew`);
  await page.getByRole("button", { name: "Arma", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Novo homebrew" });
  await panel.getByLabel("Nome", { exact: true }).fill("Arpão do farol");
  await panel.getByRole("button", { name: "Usar 1d10" }).click();
  await expect(panel.getByLabel("Dano", { exact: true })).toHaveValue("1d10");
  await panel.getByLabel("Dano", { exact: true }).fill("3d6+2");
  await panel.getByLabel("Multiplicador", { exact: true }).fill("5");
  await panel.getByLabel("Tipo de dano").selectOption("fogo");
  await expect(panel.getByRole("button", { name: "Pôr imagem" })).toBeVisible();

  const card = panel
    .getByRole("region", { name: "Como fica na ficha" })
    .getByRole("article", { name: "Arpão do farol" });
  await expect(card).toContainText("3d6+2");
  await expect(card).toContainText("x5");
  await expect(card).toContainText("fogo");
});
