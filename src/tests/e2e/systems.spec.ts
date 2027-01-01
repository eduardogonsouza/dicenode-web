import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const campaignOf = (system: string, name = "Vale do Moinho") => ({
  id: "c1",
  name,
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "master",
  resource: null,
  system,
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

async function open(page: Page, path: string, campaigns: ReturnType<typeof campaignOf>[]) {
  const record = freeCharacter({ name: "Ficha sem nome" });
  const sent: Record<string, unknown>[] = [];
  await storeSession(page, tokens("systems"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": () => ({ status: 200, body: { campaigns } }),
    "GET /characters": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /campaigns/c1/homebrew": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    ...freeCharacterApi(record),
    "POST /campaigns": ({ body }) => {
      const draft = body as { name: string; system: string };
      sent.push(draft);
      campaigns.push(campaignOf(draft.system, draft.name));
      return { status: 201, body: campaigns.at(-1) };
    },
    "POST /characters": ({ body }) => {
      const draft = body as { campaignId: string | null; data: Record<string, unknown> };
      sent.push(draft);
      record.campaignId = draft.campaignId;
      Object.assign(record.data, draft.data);
      return { status: 201, body: record };
    },
  });
  await page.goto(path);
  return sent;
}

const menuOf = (page: Page) => page.getByRole("navigation").first();

for (const [label, system] of [
  ["Livre", "livre"],
  ["Sobrevivência Zumbi", "sobrevivencia-zumbi"],
  ["Ordem Paranormal", "ordem-paranormal"],
] as const) {
  test(`cria uma campanha de ${label}`, async ({ page }) => {
    const sent = await open(page, "/campanhas", []);
    await page.getByRole("link", { name: "Criar campanha" }).click();
    await expect(page.getByRole("heading", { name: "O que vocês vão jogar?" })).toBeVisible();
    await page.getByRole("button", { name: new RegExp(`^${label}`) }).click();
    await expect(page.getByRole("heading", { name: "Nova campanha" })).toBeFocused();
    await page.getByLabel("Nome").fill("Vale do Moinho");
    await page.getByRole("button", { name: "Criar campanha" }).click();
    await expect(page).toHaveURL(/\/campanhas\/c1$/);
    expect(sent).toEqual([{ name: "Vale do Moinho", description: null, system }]);
    await expect(menuOf(page).getByRole("link", { name: "Agentes" })).toBeVisible();
    await expect(menuOf(page).getByRole("link", { name: "Homebrew" })).toHaveCount(1);
    await expect(menuOf(page).getByRole("link", { name: "Catálogo" })).toHaveCount(1);
    await page.goBack();
    await expect(page.getByRole("heading", { name: "O que vocês vão jogar?" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nova campanha" })).toBeHidden();
  });
}

test("trocar de sistema não apaga o que foi digitado", async ({ page }) => {
  const sent = await open(page, "/campanhas/nova?sistema=livre", []);
  await page.getByLabel("Nome").fill("Vale do Moinho");
  await page.getByRole("button", { name: "Trocar sistema" }).click();
  await page.getByRole("button", { name: /^Sobrevivência Zumbi/ }).click();
  await expect(page.getByLabel("Nome")).toHaveValue("Vale do Moinho");
  await page.getByRole("button", { name: "Criar campanha" }).click();
  await expect(page).toHaveURL(/\/campanhas\/c1$/);
  expect(sent[0]).toMatchObject({ name: "Vale do Moinho", system: "sobrevivencia-zumbi" });
});

test("sistema que não existe no endereço volta para a escolha", async ({ page }) => {
  await open(page, "/campanhas/nova?sistema=xyz", []);
  await expect(page.getByRole("heading", { name: "O que vocês vão jogar?" })).toBeVisible();
});

test("o Catálogo de sobrevivência abre pelo menu com a frase do sistema", async ({ page }) => {
  await open(page, "/campanhas/c1", [campaignOf("sobrevivencia-zumbi")]);
  await menuOf(page).getByRole("link", { name: "Catálogo" }).click();
  await expect(page).toHaveURL(/\/catalogo\?campanha=c1$/);
  await expect(page.getByRole("heading", { name: "Catálogo", exact: true })).toBeAttached();
  await expect(page.getByText("Ainda não há nada nesta parte do catálogo.")).toBeVisible();
});

for (const [system, hint] of [
  ["ordem-paranormal", /rituais que valem só nesta campanha/],
  ["fantasia-5e", /magias, itens, talentos/],
  ["sobrevivencia-zumbi", /talentos e ferimentos/],
  ["livre", /com o nome que quiser/],
] as const) {
  test(`o Homebrew de ${system} abre pelo menu com a frase do sistema`, async ({ page }) => {
    await open(page, "/campanhas/c1", [campaignOf(system)]);
    await menuOf(page).getByRole("link", { name: "Homebrew" }).click();
    await expect(page.getByText(hint)).toBeVisible();
  });
}

for (const path of ["/homebrew", "/catalogo"]) {
  test(`campanha de um sistema que o site não conhece avisa em ${path}`, async ({ page }) => {
    await open(page, `${path}?campanha=c1`, [campaignOf("sistema-de-amanha")]);
    await expect(page.getByRole("alert")).toContainText("esta versão do site não conhece");
    await expect(page.getByRole("link", { name: "Voltar para a campanha" })).toBeVisible();
  });
}

test("a ficha criada na campanha Livre não pergunta o sistema", async ({ page }) => {
  const sent = await open(page, "/fichas/nova?campanha=c1", [campaignOf("livre")]);
  await expect(page.getByRole("region", { name: "Barras" })).toContainText("Vida");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ system: "livre", campaignId: "c1" });
});

test("fora de campanha, a ficha pergunta o sistema", async ({ page }) => {
  const sent = await open(page, "/fichas/nova", []);
  await expect(page.getByRole("heading", { name: "O que você vai jogar?" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("button", { name: /Para jogar D&D 5ª edição/ })).toBeVisible();
  await page.getByRole("button", { name: /^Ordem Paranormal/ }).click();
  await expect(page.getByRole("heading", { name: "De onde veio?" })).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: /^Livre/ }).click();
  await expect(page.getByRole("region", { name: "Barras" })).toContainText("Vida");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ system: "livre", campaignId: null });
});
