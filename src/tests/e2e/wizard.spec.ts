import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const book = { source: "livro", ownerId: null, campaignId: null };
const classData = {
  pv: { base: 20 },
  pe: { base: 12 },
  san: { base: 15 },
  pd: { base: 9 },
  skills: { trained: ["artes"], freeBase: 2 },
};
const entries = [
  {
    ...book,
    id: "arquivista",
    slug: "arquivista",
    name: "Arquivista",
    kind: "origin",
    data: { grants: [{ kind: "skill-trained", skill: "investigacao" }] },
  },
  ...["Especialista", "Ocultista"].map((name) => ({
    ...book,
    id: name,
    slug: name.toLowerCase(),
    name,
    kind: "class",
    data: classData,
  })),
];
const lighthouse = {
  id: "faroleiro",
  slug: "faroleiro",
  name: "Faroleiro",
  kind: "origin",
  source: "homebrew",
  ownerId: profile.id,
  campaignId: "c1",
  data: { grants: [{ kind: "skill-trained", skill: "percepcao" }] },
};

const fantasyEntry = (kind: string, name: string, data: object, campaignId?: string) => ({
  ...book,
  id: name,
  slug: name.toLowerCase(),
  name,
  kind,
  source: campaignId ? "homebrew" : "SRD 5.2.1",
  campaignId: campaignId ?? null,
  data,
});
const fantasyClass = (name: string, campaignId?: string) =>
  fantasyEntry(
    "class",
    name,
    {
      hitDie: 12,
      primary: "Força",
      saves: ["for", "con"],
      skills: { choose: 1, from: ["natureza", "percepcao"] },
      equipment: "(A) machado grande e 15 po; ou (B) 75 po",
      spellAbility: null,
      pactSlots: false,
      columns: [],
      table: Array(20).fill([]),
      slots: Array(20).fill(Array(9).fill(0)),
      features: [{ level: 1, name: `Dom do ${name}`, text: "Ajuda em combate." }],
    },
    campaignId,
  );
const fantasyBook: Record<string, object[]> = {
  class: [fantasyClass("Bárbaro")],
  species: [fantasyEntry("species", "Orc", { speed: "9 m", traits: [] })],
  background: [
    fantasyEntry("background", "Soldado", {
      abilities: ["for", "des", "con"],
      skills: ["atletismo", "intimidacao"],
      equipment: "(A) lança e 14 po; ou (B) 50 po",
    }),
  ],
};
const fantasyCampaign = (id: string, name: string) => ({
  id,
  name,
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "master",
  resource: null,
  system: "fantasia-5e",
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

const sheetOf = (page: Page) => page.getByRole("region", { name: "Ficha do agente" });
const footerOf = (page: Page) => page.locator("main footer");

async function openWizard(page: Page, path: string) {
  await storeSession(page, tokens("wizard"));
  const server = {
    down: false,
    homebrew: [fantasyClass("Guardião", "f1")],
    sent: [] as Record<string, unknown>[],
  };
  const record = freeCharacter({ name: "Ana", system: "fantasia-5e" });
  const fantasyRoutes = Object.fromEntries(
    Object.entries(fantasyBook).map(([kind, found]) => [
      `GET /catalog?system=fantasia-5e&kind=${kind}`,
      () =>
        server.down
          ? { status: 500, body: { error: { code: "internal_error", message: "" } } }
          : { status: 200, body: { entries: found } },
    ]),
  );
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({
      campaigns: [fantasyCampaign("f1", "Vale"), fantasyCampaign("f2", "Torre")],
    }),
    ...fantasyRoutes,
    "GET /campaigns/f1/homebrew": () => ({ status: 200, body: { entries: server.homebrew } }),
    "GET /campaigns/f2/homebrew": ok({ entries: [] }),
    ...freeCharacterApi(record),
    "POST /characters": async ({ body }) => {
      server.sent.push(body as Record<string, unknown>);
      await new Promise((done) => setTimeout(done, 400));
      return { status: 201, body: record };
    },
    "GET /catalog": ok({ entries }),
    "GET /catalog?campaignId=c1": ok({ entries: [...entries, lighthouse] }),
    "GET /catalog?campaignId=c2": ok({ entries }),
  });
  await page.goto(path);
  return server;
}

async function choose(page: Page, list: string, name: string) {
  const option = page
    .getByRole("list", { name: list })
    .getByRole("button", { name: new RegExp(name) });
  await option.click();
  await expect(option).toHaveAttribute("aria-pressed", "true");
}

function goOn(page: Page, step: string) {
  return footerOf(page).getByRole("button", { name: step }).click();
}

test("os guias mantêm as ações à vista, as escolhas e uma ficha por toque", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 900 });
  const server = await openWizard(page, "/fichas/nova?sistema=ordem-paranormal");
  const footer = footerOf(page);
  await expect(footer.getByRole("button", { name: "Classe" })).toBeDisabled();
  await choose(page, "Origens", "Arquivista");
  await goOn(page, "Classe");
  await expect(footer.getByRole("button", { name: "Atributos" })).toBeDisabled();
  await choose(page, "Classes", "Ocultista");
  await goOn(page, "Atributos");
  await page.getByRole("button", { name: "Pôr em Agilidade" }).click();
  await expect(page.getByRole("status", { name: "Agilidade" })).toHaveText("2");
  await goOn(page, "Perícias");
  const next = footer.getByRole("button", { name: "Identidade" });
  await expect(next).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeHidden();
  const skill = page.getByRole("button", { name: /^Acrobacia/ });
  await skill.click();
  await expect(skill).toHaveAttribute("aria-pressed", "true");
  await skill.click();
  await expect(skill).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: /^Vontade/ }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const lastSkill = await page.getByRole("button", { name: /^Vontade/ }).boundingBox();
  const summary = await sheetOf(page).boundingBox();
  expect(lastSkill!.y + lastSkill!.height).toBeLessThanOrEqual(summary!.y);
  await next.click();

  const create = footer.getByRole("button", { name: "Criar agente" });
  await expect(create).toBeDisabled();
  const name = "Helena de Albuquerque e Vasconcelos da Costa";
  await page.getByLabel("Nome do agente").fill(name);
  const sheet = sheetOf(page);
  await expect(sheet).toContainText(name);
  await expect(sheet.getByRole("button", { name: /^Classe/ })).toContainText("Ocultista");
  await expect(sheet.getByRole("button", { name: /^Origem/ })).toContainText("Arquivista");
  await expect(create).toBeEnabled();
  expect(await sheet.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await sheet.getByRole("button", { name: /^Classe/ }).click();
  await expect(page.getByRole("region", { name: "Classe" })).toBeVisible();

  await page.setViewportSize({ width: 768, height: 1024 });
  server.down = true;
  await page.goto("/fichas/nova?campanha=f1");
  const retry = page.getByRole("button", { name: "Tentar de novo" });
  await expect(retry).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: "Ficha em branco" })).toBeEnabled();
  server.down = false;
  await retry.click();
  await choose(page, "Classes", "Guardião");
  const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wider).toBeLessThanOrEqual(0);
  await goOn(page, "Espécie");

  const homebrew = server.homebrew;
  server.homebrew = [];
  await page.reload();
  const lost = page.getByRole("alert").filter({ hasText: "Saiu do catálogo: a classe" });
  await lost.getByRole("button", { name: "Escolher de novo" }).click();
  await expect(page.getByRole("list", { name: "Classes" })).not.toContainText("Guardião");
  server.homebrew = homebrew;
  await page.reload();

  const finish = async () => {
    await page.getByRole("button", { name: /^Natureza/ }).click();
    await page
      .getByRole("navigation", { name: "Etapas da ficha" })
      .getByRole("button", { name: "Equipamento" })
      .click();
    await page
      .getByRole("region", { name: /^Da classe/ })
      .getByText("Opção A")
      .click();
  };
  await choose(page, "Classes", "Guardião");
  await goOn(page, "Espécie");
  await choose(page, "Espécies", "Orc");
  await goOn(page, "Antecedente");
  await choose(page, "Antecedentes", "Soldado");
  await goOn(page, "Atributos");
  const scores = { Força: 15, Destreza: 13, Constituição: 14, Inteligência: 8, Sabedoria: 12 };
  for (const [ability, score] of Object.entries({ ...scores, Carisma: 10 })) {
    await page.getByLabel(ability, { exact: true }).selectOption(String(score));
  }
  await page.getByLabel("Aumentos do antecedente").selectOption("+2 em Constituição, +1 em Força");
  await goOn(page, "Perícias");
  await finish();
  await page
    .getByRole("region", { name: /^Do antecedente/ })
    .getByText("Opção B")
    .click();
  await goOn(page, "Quem é");
  await page.getByLabel("Nome do agente").fill("Ana");
  await expect(create).toBeEnabled();

  await page.getByRole("combobox", { name: /^Campanha/ }).selectOption({ label: "Torre" });
  await expect(lost).toBeVisible();
  await expect(create).toBeDisabled();
  await lost.getByRole("button", { name: "Escolher de novo" }).click();
  await choose(page, "Classes", "Bárbaro");
  await goOn(page, "Quem é");
  await expect(page.getByRole("region", { name: "Perícias", exact: true })).toBeVisible();
  await finish();
  await goOn(page, "Quem é");
  await create.dblclick();
  await expect(page).toHaveURL(new RegExp("/fichas/2"));
  expect(server.sent).toHaveLength(1);
  expect(server.sent[0]).toMatchObject({
    name: "Ana",
    system: "fantasia-5e",
    campaignId: "f2",
    data: { klass: "Bárbaro", vitals: { pv: 15 }, coins: { po: 65 }, skills: { natureza: 1 } },
  });
  expect(JSON.stringify(server.sent[0])).not.toContain("Guardião");
});
