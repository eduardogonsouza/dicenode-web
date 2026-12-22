import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { openBlankTable } from "./table";

const NOW = "2026-12-15T10:00:00Z";
const CHARACTER_ID = "11111111-1111-4111-8111-111111111111";
const CAMPAIGN_ID = "c1";

const campaign = {
  id: CAMPAIGN_ID,
  name: "Ordem em Santo Berço",
  description: "Investigação de campo.",
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: NOW,
  role: "master",
  createdAt: NOW,
  updatedAt: NOW,
};

function makeCharacter(campaignId: string | null = null) {
  return {
    id: CHARACTER_ID,
    ownerId: profile.id,
    campaignId,
    name: "Helena de Albuquerque",
    playerName: "Rafael",
    system: "ordem",
    imageAssetId: null,
    revision: 1,
    data: {
      attributes: { agi: 3, for: 2, int: 1, pre: 2, vig: 1 },
      skills: { acrobacia: { trained: 5, other: 2 } },
      vitals: { pv: 18, pvMax: 24, san: 15, sanMax: 20, pe: 8, peMax: 12 },
      conditions: [],
      powers: [],
      defenses: { resistances: [] },
    },
    notes: null,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function makeRoll(index: number, characterId: string, characterName: string) {
  return {
    id: `roll-${index}`,
    characterId,
    characterName,
    campaignId: CAMPAIGN_ID,
    createdAt: NOW,
    sides: 20,
    mode: "keep-highest",
    modifier: 5,
    label: "Investigação",
    rolls: [17, 12],
    total: 22,
  };
}

async function openSheet(
  page: Page,
  options: { campaignId?: string | null; campaignRolls?: ReturnType<typeof makeRoll>[] } = {},
) {
  const { campaignId = null, campaignRolls = [] } = options;
  await storeSession(page, tokens("tailwind-regression"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: campaignId ? [campaign] : [] }),
    "GET /catalog": ok({ entries: [] }),
    [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: ok({ entries: [] }),
    [`GET /characters/${CHARACTER_ID}`]: ok(makeCharacter(campaignId)),
    [`GET /characters/${CHARACTER_ID}/rolls`]: ok({ rolls: campaignRolls.slice(0, 1) }),
    [`GET /campaigns/${CAMPAIGN_ID}/rolls`]: ok({ rolls: campaignRolls }),
    [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({
      members: [
        {
          userId: profile.id,
          role: "master",
          displayName: profile.displayName,
          creator: true,
          joinedAt: NOW,
        },
      ],
    }),
  });
  await page.goto(`/fichas/${CHARACTER_ID}`);
  await expect(page.getByLabel("Nome do agente")).toBeVisible();
}

test("filtro de agentes no histórico exibe todos os agentes sem rolagem interna nem corte", async ({
  page,
}) => {
  const agents = [
    ["a1", "Helena Vasconcelos"],
    ["a2", "Arthur Cervero"],
    ["a3", "Beatrice Portinari"],
    ["a4", "Dante Alighieri"],
    ["a5", "Rubens Naluti"],
    ["a6", "Joui Jouki"],
  ] as const;
  const rolls = agents.map(([id, name], index) => makeRoll(index, id, name));
  await page.setViewportSize({ width: 1280, height: 900 });
  await openSheet(page, { campaignId: CAMPAIGN_ID, campaignRolls: rolls });

  await page.getByRole("button", { name: /Histórico/ }).click();
  await page.getByRole("button", { name: "Campanha", exact: true }).click();

  const group = page.getByRole("group", { name: "Agentes" });
  const buttons = group.getByRole("button");
  await expect(buttons).toHaveCount(agents.length);
  for (const [, name] of agents) {
    await expect(group.getByRole("button", { name, exact: true })).toBeVisible();
  }

  const metrics = await group.evaluate((node) => ({
    overflowY: node.scrollHeight - node.clientHeight,
    overflowX: node.scrollWidth - node.clientWidth,
    truncated: [...node.querySelectorAll("button")].filter(
      (button) => button.scrollWidth > button.clientWidth + 1,
    ).length,
  }));
  expect(metrics).toEqual({ overflowY: 0, overflowX: 0, truncated: 0 });
});

test("menu de criar agente mantém ícones e respiro sem mudar os outros menus", async ({ page }) => {
  await storeSession(page, tokens("menu-icons"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [makeCharacter()] }),
    "GET /catalog": ok({ entries: [] }),
  });
  await page.goto("/fichas");
  await page.getByRole("button", { name: "Outras formas de criar o agente" }).click();
  const option = page.getByRole("menuitem", { name: /Importar do C\.R\.I\.S\./ });
  await expect(option).toHaveCSS("padding", "12px");
  await expect(option.locator("svg")).toHaveCSS("width", "36px");
  await expect(option.locator("svg")).toHaveCSS("height", "36px");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Conta de/ }).click();
  const signOut = page.getByRole("menuitem", { name: "Sair da conta" });
  await expect(signOut).toHaveCSS("padding", "0px 12px");
  await expect(signOut.locator("svg")).toHaveCSS("width", "18px");
});

test("lixeira não cria rolagem horizontal com nome longo sem espaços", async ({ page }) => {
  const deletedAt = new Date().toISOString();
  await storeSession(page, tokens("trash-regression"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /campaigns?trash=true": ok({
      campaigns: [
        {
          ...campaign,
          id: "c-trash",
          name: "CampanhaSemEspacosSuperLongaParaTestarQuebraEmTelasEstreitas001",
          description: "NotaLongaSemEspacosQueNaoPodeEstourarALarguraDaLinhaNaLixeira002",
          deletedAt,
        },
      ],
    }),
    "GET /tabletops/trash": ok({ tabletops: [] }),
    "GET /characters?trash=true": ok({ characters: [] }),
  });

  await page.goto("/lixeira");
  await expect(page.getByRole("heading", { level: 1, name: "Lixeira" })).toBeVisible();

  for (const width of [768, 430, 375, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const moreBox = await page.getByRole("button", { name: /^Mais/ }).first().boundingBox();
    expect(moreBox?.width ?? 0).toBeGreaterThanOrEqual(32);
  }
});

test("impressão redefine zoom da ficha para 1 mesmo com escala aumentada", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    window.localStorage.setItem("dicenode-sheet-scale", JSON.stringify("1.3"));
  });
  await openSheet(page);

  const sheetRoot = page.locator("[data-floating-history]").first();
  const rollHistory = page.locator("[data-roll-history]").first();
  await expect(sheetRoot).toHaveCSS("zoom", "1.3");
  await expect(rollHistory).toHaveCSS("zoom", "1");
  await page.emulateMedia({ media: "print" });
  await expect(sheetRoot).toHaveCSS("zoom", "1");
});

test("editor rico aplica fonte e tema do app acima do vendor do BlockNote", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openSheet(page);

  await page.getByRole("tab", { name: /Descrição/ }).click();
  const container = page.locator(".bn-container").first();
  const editor = page.locator(".bn-editor").first();
  await expect(container).toBeVisible();
  await expect(editor).toBeVisible();

  const styles = await container.evaluate((node) => {
    const inner = node.querySelector(".bn-editor");
    return {
      fontFamily: getComputedStyle(node).getPropertyValue("--bn-font-family").trim(),
      background: inner ? getComputedStyle(inner).backgroundColor : "",
      paddingLeft: inner ? getComputedStyle(inner).paddingLeft : "",
    };
  });
  expect(styles.fontFamily).toContain("Libre Franklin");
  expect(styles.background).toBe("rgba(0, 0, 0, 0)");
  expect(styles.paddingLeft).toBe("12px");
});

test("foco nos vitais mantém borda inferior e ficha não estoura a 320px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openSheet(page);

  const pv = page.getByLabel("Pontos de vida atual");
  await pv.focus();
  await expect(pv).toHaveCSS("border-bottom-color", "rgb(245, 245, 245)");

  await page.setViewportSize({ width: 320, height: 812 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("edição do perfil mantém coluna do formulário legível e prévia estilizada em tablet", async ({
  page,
}) => {
  await storeSession(page, tokens("profile-edit-regression"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/details": ok({
      userId: profile.id,
      displayName: profile.displayName,
      relation: "self",
      avatarUrl: null,
      coverUrl: null,
      editable: {
        avatarAssetId: null,
        coverAssetId: null,
        showcaseCharacterIds: [],
        visibility: {
          about: "members",
          play: "members",
          discord: "members",
          stats: "members",
          campaigns: "members",
          showcase: "members",
        },
      },
    }),
  });

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/perfil/editar");
  await expect(page.getByRole("heading", { level: 1, name: "Editar perfil" })).toBeVisible();

  for (const width of [1100, 768]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const formBox = await page.locator("form").first().boundingBox();
    expect(formBox?.width ?? 0).toBeGreaterThanOrEqual(220);
  }

  await expect(page.getByRole("group", { name: "Ver como" })).toHaveCSS(
    "background-color",
    "rgb(18, 18, 18)",
  );
});

test.describe("fontes de campo no toque em celular", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 } });

  test("paleta de comandos mantém 18px e campos da ficha preservam escala", async ({ page }) => {
    await openBlankTable(page);
    await page.getByRole("button", { name: "Menu da mesa" }).click();
    await page.getByRole("menuitem", { name: /Buscar ações/ }).click();
    const paletteInput = page.getByRole("combobox", { name: "Buscar ações" });
    await expect(paletteInput).toBeVisible();
    await expect(paletteInput).toHaveCSS("font-size", "18px");

    await openSheet(page);
    await expect(page.getByLabel("Nome do agente")).toHaveCSS("font-size", "22px");
    await expect(page.getByLabel("Pontos de vida atual")).toHaveCSS("font-size", "24px");
    await page
      .getByRole("region", { name: "Atributos" })
      .getByRole("button", { name: "Editar" })
      .click();
    const attrSize = await page
      .getByLabel("Agilidade")
      .evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
    expect(attrSize).toBeGreaterThan(20);
  });
});

test.describe("fontes de campo no toque em tablet", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 768, height: 1024 } });

  test("nome do agente preserva 30px em tablet com toque", async ({ page }) => {
    await openSheet(page);
    await expect(page.getByLabel("Nome do agente")).toHaveCSS("font-size", "30px");
  });
});
