import { expect, test, type Page } from "@playwright/test";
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
const campaign = (id: string, name: string, resource: string) => ({
  id,
  name,
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "player",
  resource,
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

const sheetOf = (page: Page) => page.getByRole("region", { name: "Ficha do agente" });
const footerOf = (page: Page) => page.locator("main footer");

async function openWizard(page: Page, path: string, campaigns: ReturnType<typeof campaign>[]) {
  await storeSession(page, tokens("wizard"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns }),
    "GET /catalog": ok({ entries }),
    "GET /catalog?campaignId=c1": ok({ entries: [...entries, lighthouse] }),
    "GET /catalog?campaignId=c2": ok({ entries }),
  });
  await page.goto(path);
}

async function chooseOrigin(page: Page, name: string) {
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await page.getByRole("button", { name: `Escolher ${name}` }).click();
}

test("o assistente mantém as ações acima da navegação e as escolhas na ficha", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 900 });
  await openWizard(page, "/fichas/nova", []);
  const footer = footerOf(page);
  await expect(footer.getByRole("button", { name: "Classe" })).toBeDisabled();
  await chooseOrigin(page, "Arquivista");
  await page.getByRole("tab", { name: "Ocultista" }).click();
  await expect(footer.getByRole("button", { name: "Atributos" })).toBeDisabled();
  await page.getByRole("button", { name: "Escolher Ocultista" }).click();
  await page.getByLabel("Agilidade", { exact: true }).fill("3");
  await footer.getByRole("button", { name: "Perícias" }).click();
  const next = footer.getByRole("button", { name: "Identidade" });
  const bar = page.getByRole("navigation", { name: "Principal" });
  await expect(bar).toBeVisible();
  const top = await bar.evaluate((node) => node.getBoundingClientRect().top);
  expect(await next.evaluate((node) => node.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
    top,
  );
  const skill = page.getByRole("button", { name: /^Acrobacia/ });
  await skill.click();
  await page.getByRole("button", { name: "Tirar Acrobacia" }).click();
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
  await expect(sheet).toContainText("Ocultista · Arquivista");
  await expect(create).toBeEnabled();
  expect(await sheet.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await sheet.getByRole("button", { name: /Ver ficha/ }).click();
  await sheet.getByRole("button", { name: /^Classe/ }).click();
  await expect(page.getByRole("region", { name: "Classe" })).toBeVisible();
});

test("a ficha se monta ao lado e trocar de campanha no fim avisa o que saiu", async ({ page }) => {
  await openWizard(page, "/fichas/nova?campanha=c1", [
    campaign("c1", "Farol", "pe-san"),
    campaign("c2", "Sangue nas Trilhas", "pd"),
  ]);
  const sheet = sheetOf(page);
  await expect(page.getByRole("region", { name: "Origem" })).toBeVisible();
  await expect(sheet).toContainText("Sem nome ainda");
  await chooseOrigin(page, "Faroleiro");
  await expect(sheet).toContainText("Faroleiro");
  await page.getByRole("button", { name: "Escolher Especialista" }).click();
  await expect(sheet).toContainText("Especialista");
  await expect(sheet.getByText("PE", { exact: true })).toBeVisible();
  await footerOf(page).getByRole("button", { name: "Perícias" }).click();
  await footerOf(page).getByRole("button", { name: "Identidade" }).click();
  await page.getByLabel("Nome do agente").fill("Helena");

  const choice = page.getByRole("combobox", { name: "Campanha" });
  await expect(choice).toHaveValue("c1");
  await choice.selectOption({ label: "Sangue nas Trilhas" });
  await expect(page.getByText(/Aqui não existe Faroleiro/)).toBeVisible();
  await expect(sheet.getByText("PD", { exact: true })).toBeVisible();
  await expect(sheet.getByText("PE", { exact: true })).toHaveCount(0);
  await expect(sheet.getByText("SAN", { exact: true })).toHaveCount(0);
  await expect(footerOf(page).getByRole("button", { name: "Criar agente" })).toBeDisabled();
  await page
    .getByRole("region", { name: "Falta pouco" })
    .getByRole("button", { name: "Escolha uma origem" })
    .click();
  await chooseOrigin(page, "Arquivista");
  await expect(page.getByLabel("Nome do agente")).toHaveValue("Helena");
  await expect(footerOf(page).getByRole("button", { name: "Criar agente" })).toBeEnabled();
});

test("rascunho salvo antes da mudança abre com as mesmas escolhas", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "dicenode-wizard",
      JSON.stringify({
        draft: {
          name: "Helena",
          attributes: { agi: 2, for: 1, int: 2, pre: 1, vig: 1 },
          originId: "arquivista",
          classId: "ocultista",
          choices: { "classe-livres": ["acrobacia"] },
          identity: {},
          imageAssetId: null,
        },
        step: 3,
        campaignId: "c2",
      }),
    ),
  );
  await openWizard(page, "/fichas/nova", [campaign("c2", "Sangue nas Trilhas", "pd")]);
  await expect(page.getByRole("region", { name: "Perícias" })).toBeVisible();
  const sheet = sheetOf(page);
  await expect(sheet).toContainText("Helena");
  await expect(sheet).toContainText("Arquivista");
  await expect(sheet).toContainText("Acrobacia");
  await footerOf(page).getByRole("button", { name: "Identidade" }).click();
  await expect(page.getByRole("combobox", { name: "Campanha" })).toHaveValue("c2");
});
