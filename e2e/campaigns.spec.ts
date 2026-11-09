import { expect, test } from "@playwright/test";
import { failure, mockApi, ok, profile, storeSession, tokens } from "./support";

const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN = "a".repeat(64);
const now = new Date().toISOString();

const campaign = {
  id: CAMPAIGN_ID,
  name: "O Segredo na Ilha",
  description: "Investigação na ilha de Santo Berço.",
  deletedAt: null,
  tabletopId: TABLETOP_ID,
  tabletopUpdatedAt: now,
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

const invite = {
  id: "33333333-3333-4333-8333-333333333333",
  email: null,
  status: "pending",
  expiresAt: "2026-12-01T00:00:00Z",
  createdAt: now,
};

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

test("pulling a folder from the drawer shows its table, members and invites", async ({ page }) => {
  await mockApi(page, folderApi);

  await page.goto("/campanhas");
  await page.getByRole("link", { name: /O Segredo na Ilha/ }).click();

  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}$`));
  const folder = page.locator(`#pasta-${CAMPAIGN_ID}`);
  await expect(folder.getByText("Mansão, térreo")).toBeVisible();
  await expect(folder.getByRole("region", { name: "Membros" })).toContainText("Beto");
  await expect(folder.getByRole("region", { name: "Convites" })).toBeVisible();
});

test("a master generates an invite link", async ({ page }) => {
  const calls = await mockApi(page, {
    ...folderApi,
    [`POST /campaigns/${CAMPAIGN_ID}/invites`]: () => ({
      status: 201,
      body: { ...invite, token: TOKEN },
    }),
  });

  await page.goto(`/campanhas/${CAMPAIGN_ID}`);
  await page.getByRole("button", { name: "Gerar link de convite" }).click();

  await expect(page.getByLabel("Link do convite")).toHaveValue(new RegExp(`/convite/${TOKEN}$`));
  expect(calls.find(({ path }) => path.startsWith("POST /campaigns/"))?.body).toEqual({});
});

test("creating a campaign opens its folder", async ({ page }) => {
  const created = { ...campaign, id: "44444444-4444-4444-8444-444444444444", name: "Ecos" };
  const calls = await mockApi(page, {
    ...folderApi,
    "POST /campaigns": () => ({ status: 201, body: created }),
    [`GET /campaigns/${created.id}/members`]: ok({ members }),
    [`GET /campaigns/${created.id}/invites`]: ok({ invites: [] }),
  });

  await page.goto("/campanhas");
  await page.getByRole("button", { name: "Nova campanha" }).first().click();
  await page.getByLabel("Nome").fill("Ecos");
  await page.getByRole("button", { name: "Criar campanha" }).click();

  await expect(page).toHaveURL(new RegExp(`/campanhas/${created.id}$`));
  expect(calls.find(({ path }) => path === "POST /campaigns")?.body).toEqual({
    name: "Ecos",
    description: null,
  });
});

test("a visitor who opens an invite is asked to sign in and comes back to it", async ({
  page,
  context,
}) => {
  await context.clearCookies();
  await page.addInitScript(() => window.localStorage.removeItem("dicenode-session"));
  await mockApi(page, {
    [`GET /invites/${TOKEN}`]: ok({
      status: "pending",
      campaignName: "O Segredo na Ilha",
      invitedBy: "Mestre",
      expiresAt: "2026-12-01T00:00:00Z",
    }),
  });

  await page.goto(`/convite/${TOKEN}`);
  await expect(page.getByText("O Segredo na Ilha")).toBeVisible();
  await page.getByRole("link", { name: "Entrar para aceitar" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Você recebeu um convite para uma campanha.")).toBeVisible();
});

test("a signed-in player accepts an invite and lands in the campaign", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    [`GET /invites/${TOKEN}`]: ok({ status: "pending", campaignName: "O Segredo na Ilha" }),
    [`POST /invites/${TOKEN}/accept`]: ok({ campaignId: CAMPAIGN_ID, alreadyMember: false }),
  });

  await page.goto(`/convite/${TOKEN}`);
  await page.getByRole("button", { name: "Aceitar convite" }).click();

  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}$`));
});

test("the trash restores a campaign", async ({ page }) => {
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns?trash=true": ok({ campaigns: [{ ...campaign, deletedAt: now }] }),
    "GET /tabletops/trash": ok({ tabletops: [] }),
    [`POST /campaigns/${CAMPAIGN_ID}/restore`]: ok(campaign),
  });

  await page.goto("/lixeira");
  await page.getByRole("button", { name: "Restaurar" }).click();

  await expect
    .poll(() => calls.some(({ path }) => path === `POST /campaigns/${CAMPAIGN_ID}/restore`))
    .toBe(true);
  await expect(page.getByText("Nenhuma mesa na lixeira.")).toBeVisible();
});

test("an account without a password is offered to define one", async ({ page }) => {
  await storeSession(page, { ...tokens("live"), profile: { ...profile, hasPassword: false } });
  await mockApi(page, { "GET /profile": ok({ ...profile, hasPassword: false }) });

  await page.goto("/configuracoes");

  await expect(page.getByRole("button", { name: "Definir senha" })).toBeVisible();
  await expect(page.getByLabel("Senha atual")).toHaveCount(0);
});

test("deleting the account asks to sign in again when the session is old", async ({ page }) => {
  await mockApi(page, {
    "GET /profile": ok(profile),
    "DELETE /profile": failure(403, "reauthentication_required"),
  });

  await page.goto("/configuracoes");
  await page.getByLabel("Digite o e-mail da conta para confirmar").fill(profile.email);
  await page.getByRole("button", { name: "Excluir minha conta" }).click();
  await page.getByRole("button", { name: "Excluir a conta" }).click();

  await expect(
    page.getByText("Por segurança, entre de novo antes de excluir a conta."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar de novo" })).toBeVisible();
});
