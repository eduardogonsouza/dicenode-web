import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const campaign = {
  id: "c1",
  name: "A Vigília das Lanternas",
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  resource: "pe",
  role: "master",
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
};

const party = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Helena Prado",
    playerName: "Rafael",
    klass: "Combatente",
    trail: "Aniquilador",
    campaignId: campaign.id,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Ivo Marques",
    playerName: "Bia",
    klass: "Ocultista",
    trail: "Conduíte",
    campaignId: null,
  },
].map(({ klass, trail, ...agent }) => ({
  ...agent,
  ownerId: profile.id,
  system: "ordem",
  imageAssetId: null,
  revision: 1,
  data: {
    v: 1,
    klass: { id: klass.toLowerCase(), label: klass },
    trail: { id: trail.toLowerCase(), label: trail },
    progression: { nex: 35 },
    vitals: { pv: 18, pe: 6, san: 12, pd: 0 },
  },
  notes: null,
  deletedAt: null,
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
}));

test("a lista agrupa por campanha, filtra a classe à vista e procura também pela trilha", async ({
  page,
}) => {
  await storeSession(page, tokens("agents"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /characters": ok({ characters: party }),
    "GET /catalog": ok({ entries: [] }),
  });
  await page.goto("/fichas");

  const lanterns = page.getByRole("region", { name: campaign.name });
  const helena = lanterns.getByRole("listitem").filter({ hasText: "Helena Prado" });
  await expect(helena).toContainText("Combatente · Aniquilador · NEX 35%");
  await expect(helena).toContainText("Rafael");
  await expect(helena).toContainText("18/—");
  const loose = page.getByRole("region", { name: "Sem campanha" });
  await expect(loose).toContainText("Ivo Marques");
  await expect(page.locator("main").getByRole("listitem").last()).toContainText("Criar agente");

  const classes = page.getByRole("group", { name: "Classe" });
  await classes.getByRole("button", { name: "Ocultista" }).click();
  await expect(helena).toBeHidden();
  await expect(loose).toBeVisible();
  await classes.getByRole("button", { name: "Todos" }).click();

  const search = page.getByRole("searchbox", { name: "Procurar nos agentes" });
  await search.fill("aniquil");
  await expect(helena).toBeVisible();
  await expect(loose).toBeHidden();

  await search.fill("xyz");
  await expect(page.getByRole("heading", { name: "Ninguém com “xyz”" })).toBeVisible();
  await expect(
    page.getByText("A busca olha o nome do agente, do jogador e a trilha."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await expect(helena).toBeVisible();
  await expect(loose).toBeVisible();
});

test("o cartão sem retrato mantém a inicial na grade e o menu na lista móvel", async ({ page }) => {
  const name = "Helena de Albuquerque e Vasconcelos";
  const agent = {
    id: "11111111-1111-4111-8111-111111111111",
    ownerId: profile.id,
    campaignId: null,
    name,
    playerName: "Rafael de Oliveira",
    system: "ordem",
    imageAssetId: null,
    revision: 1,
    data: {},
    notes: null,
    deletedAt: null,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
  await storeSession(page, tokens("agents"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [agent] }),
    "GET /catalog": ok({ entries: [] }),
  });
  await page.goto("/fichas");
  const actions = page.getByRole("group", { name: `Ações de ${name}` });
  await page.getByRole("button", { name: "Grade" }).click();
  const card = page.getByRole("listitem").filter({ has: actions });
  const photo = card.getByText("H", { exact: true }).locator("..");
  await expect(photo).toHaveCSS("background-image", "none");
  await expect(photo).toHaveCSS("aspect-ratio", "1 / 1");
  await page.setViewportSize({ width: 400, height: 900 });
  await expect(photo).toHaveCSS("width", "72px");
  await expect(photo).toHaveCSS("height", "88px");
  await actions.getByRole("button", { name: "Mais" }).click();
  await page.getByRole("menuitem", { name: "Mandar para a lixeira" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(name);
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute(
    "href",
    `/fichas/${agent.id}`,
  );
});
