import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens, type MockHandler } from "./support";

const TOKEN = "a".repeat(64);
const PATH = `/convite/${TOKEN}`;

const campaign = {
  id: "c1",
  name: "A Vigília das Lanternas",
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  resource: "pe",
  role: "player",
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
};

const preview = {
  status: "pending",
  campaignName: campaign.name,
  invitedBy: "Mestre Teste",
  expiresAt: "2027-01-20T00:00:00Z",
};

function agent(id: string, name: string, campaignId: string | null) {
  return {
    id,
    name,
    campaignId,
    playerName: "",
    ownerId: profile.id,
    system: "ordem",
    imageAssetId: null,
    revision: 1,
    data: { v: 1, klass: { id: "ocultista", label: "Ocultista" }, progression: { nex: 35 } },
    notes: null,
    deletedAt: null,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

const iara = agent("11111111-1111-4111-8111-111111111111", "Iara Nogueira", null);
const bento = agent("22222222-2222-4222-8222-222222222222", "Bento Lima", "c9");

async function openInvite(page: Page, handlers: Record<string, MockHandler> = {}) {
  await storeSession(page, tokens("invite"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    [`GET /invites/${TOKEN}`]: ok(preview),
    [`POST /invites/${TOKEN}/accept`]: ok({ campaignId: "c1", alreadyMember: false }),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /characters": ok({ characters: [iara, bento] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    ...handlers,
  });
  await page.goto(PATH);
  await expect(page.getByRole("group", { name: "Com quem você entra?" })).toBeVisible();
  return calls;
}

test("o convite conta quem joga e quando, e sem os campos novos fica como antes", async ({
  page,
}) => {
  const days = (count: number) => new Date(Date.now() + count * 86_400_000).toISOString();
  let body: object = {
    ...preview,
    campaignDescription: "Uma cidade que apaga as luzes cedo.",
    coverUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=",
    players: 5,
    nextSessionAt: days(1),
  };
  await openInvite(page, { [`GET /invites/${TOKEN}`]: () => ({ status: 200, body }) });
  const main = page.getByRole("main");
  await expect(main).toContainText("5 pessoas jogam");
  await expect(main).toContainText(/Próxima sessão\s*Amanhã, \d+h/);
  await expect(main).toContainText("Uma cidade que apaga as luzes cedo.");
  await expect(main.locator('img[src^="data:image/gif"]')).toBeVisible();

  body = preview;
  await page.reload();
  await expect(main).toContainText(campaign.name);
  await expect(main).not.toContainText(/jogam|Próxima sessão/);
  await expect(main.locator('img[src^="data:image/gif"]')).toHaveCount(0);
});

test("entrar para criar um agente abre o assistente da campanha", async ({ page }) => {
  await openInvite(page);
  await expect(page.getByText("Bento Lima")).toHaveCount(0);
  await page.getByRole("button", { name: "Entrar e criar agente" }).click();
  await expect(page).toHaveURL(/\/fichas\/nova\?campanha=c1$/);
});

test("decidir depois entra na campanha sem mexer em agente", async ({ page }) => {
  const calls = await openInvite(page);
  await page.getByRole("radio", { name: /Decido depois/ }).check();
  await page.getByRole("button", { name: "Entrar na campanha" }).click();
  await expect(page).toHaveURL(/\/campanhas\/c1$/);
  expect(calls.filter(({ path }) => path.startsWith("PATCH /characters"))).toHaveLength(0);
});

test("levar um agente aceita primeiro e, se a ligação falha, tenta de novo sem aceitar outra vez", async ({
  page,
}) => {
  let tries = 0;
  const calls = await openInvite(page, {
    [`PATCH /characters/${iara.id}`]: () => {
      tries += 1;
      return tries === 1
        ? { status: 500, body: { error: { code: "internal_error", message: "falhou" } } }
        : { status: 200, body: { ...iara, campaignId: "c1" } };
    },
  });
  await page.getByRole("radio", { name: /Iara Nogueira/ }).check();
  await page.getByRole("button", { name: "Entrar na campanha" }).click();
  await expect(page).toHaveURL(/\/campanhas\/c1$/);
  await expect(page.getByText("Você entrou, mas o agente não foi junto.")).toBeVisible();
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByText("Iara Nogueira entrou na campanha.")).toBeVisible();

  const order = calls
    .map(({ path }) => path)
    .filter((path) => path.startsWith("PATCH") || path.startsWith("POST /invites"));
  expect(order).toEqual([
    `POST /invites/${TOKEN}/accept`,
    `PATCH /characters/${iara.id}`,
    `PATCH /characters/${iara.id}`,
  ]);
  expect(calls.find(({ path }) => path.startsWith("PATCH"))?.body).toEqual({ campaignId: "c1" });
});
