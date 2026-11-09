import { expect, test, type Page } from "@playwright/test";
import { creatures, ids, objectItems, signedAssets, tokenItems } from "./fixtures/archive";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { clickAt, panelButton, tokenNode } from "./table";

const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const now = "2026-11-09T12:00:00Z";

const campaign = {
  id: CAMPAIGN_ID,
  name: "O Segredo na Ilha",
  description: null,
  deletedAt: null,
  tabletopId: TABLETOP_ID,
  tabletopUpdatedAt: now,
  createdAt: now,
  updatedAt: now,
};

const tabletop = (revision: number) => ({
  id: TABLETOP_ID,
  campaignId: CAMPAIGN_ID,
  name: "Mansão, térreo",
  revision,
  snapshotUpdatedAt: now,
  deletedAt: null,
  previousSnapshotAt: null,
  createdAt: now,
  updatedAt: now,
});

const document = (tokenName: string, creatureId?: string) => ({
  version: 2,
  title: "Mansão, térreo",
  activeSceneId: "scene-1",
  playerSceneId: "scene-1",
  scenes: [
    {
      id: "scene-1",
      name: "Porão",
      tokens: [{ id: "token-1", name: tokenName, x: 600, y: 400, creatureId }],
    },
  ],
});

const snapshot = (revision: number, tokenName = "Zumbi de Sangue") => ({
  ...tabletop(revision),
  snapshot: document(tokenName, ids.zumbiSheet),
});

const libraryApi = {
  "GET /campaigns": ok({ campaigns: [campaign] }),
  "GET /library/tokens": ok({ items: tokenItems }),
  "GET /library/objects": ok({ items: objectItems }),
  "GET /bestiary": ok({ creatures }),
  "POST /assets/sign": ok(signedAssets),
};

async function openCloudTable(page: Page, handlers: Parameters<typeof mockApi>[1]) {
  await storeSession(page, tokens("cloud"));
  const calls = await mockApi(page, { ...libraryApi, ...handlers });
  await page.goto(`/mesa/${TABLETOP_ID}`);
  await expect(tokenNode(page, "Zumbi de Sangue")).toBeVisible();
  return calls;
}

async function placeToken(page: Page) {
  await page.keyboard.press("t");
  await clickAt(page, 300, 300);
  await page.keyboard.press("v");
}

const status = (page: Page, text: string) =>
  page.getByRole("banner").getByText(text, { exact: true });

test("the campaign folder opens the table, and edits go up with the revision", async ({ page }) => {
  await storeSession(page, tokens("folder"));
  const calls = await mockApi(page, {
    ...libraryApi,
    "GET /profile": ok(profile),
    [`GET /tabletops/${TABLETOP_ID}`]: ok(tabletop(3)),
    [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({
      members: [
        { userId: profile.id, role: "master", displayName: "Mestre", creator: true, joinedAt: now },
      ],
    }),
    [`GET /campaigns/${CAMPAIGN_ID}/invites`]: ok({ invites: [] }),
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok(snapshot(3)),
    [`PUT /tabletops/${TABLETOP_ID}/snapshot`]: ok(tabletop(4)),
  });

  await page.goto(`/campanhas/${CAMPAIGN_ID}`);
  await page.getByRole("link", { name: "Abrir a mesa" }).click();
  await expect(tokenNode(page, "Zumbi de Sangue")).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("O Segredo na Ilha");
  await expect(status(page, "salva na nuvem")).toBeVisible();

  await placeToken(page);
  await page.getByRole("button", { name: "esperando envio · enviar agora" }).click();
  await expect(status(page, "salva na nuvem")).toBeVisible();

  const put = calls.find((call) => call.path === `PUT /tabletops/${TABLETOP_ID}/snapshot`);
  const body = put?.body as {
    expectedRevision: number;
    snapshot: { scenes: { tokens: unknown[] }[] };
  };
  expect(body.expectedRevision).toBe(3);
  expect(body.snapshot.scenes[0]?.tokens).toHaveLength(2);
});

test("a conflict asks the master, and keeping this copy sends it over the new revision", async ({
  page,
}) => {
  let puts = 0;
  const calls = await openCloudTable(page, {
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok(snapshot(3)),
    [`GET /tabletops/${TABLETOP_ID}`]: ok(tabletop(9)),
    [`PUT /tabletops/${TABLETOP_ID}/snapshot`]: () =>
      (puts += 1) === 1
        ? { status: 409, body: { error: { code: "conflict", message: "conflito" } } }
        : { status: 200, body: tabletop(10) },
  });

  await placeToken(page);
  await page.getByRole("button", { name: "esperando envio · enviar agora" }).click();
  const banner = page.getByRole("alert", { name: "Conflito na mesa" });
  await expect(banner).toContainText("Esta mesa mudou em outra sessão");

  await banner.getByRole("button", { name: "Manter a minha" }).click();
  await expect(banner).toBeHidden();
  await expect(status(page, "salva na nuvem")).toBeVisible();
  const revisions = calls
    .filter((call) => call.path === `PUT /tabletops/${TABLETOP_ID}/snapshot`)
    .map((call) => (call.body as { expectedRevision: number }).expectedRevision);
  expect(revisions).toEqual([3, 9]);
});

test("a conflict can also bring the cloud copy in", async ({ page }) => {
  let reads = 0;
  await openCloudTable(page, {
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: () =>
      (reads += 1) === 1
        ? { status: 200, body: snapshot(3) }
        : { status: 200, body: snapshot(9, "Vulto") },
    [`PUT /tabletops/${TABLETOP_ID}/snapshot`]: () => ({
      status: 409,
      body: { error: { code: "conflict", message: "conflito" } },
    }),
  });

  await placeToken(page);
  await page.getByRole("button", { name: "esperando envio · enviar agora" }).click();
  await page.getByRole("button", { name: "Abrir a da nuvem" }).click();

  await expect(tokenNode(page, "Vulto")).toBeVisible();
  await expect(tokenNode(page, "Zumbi de Sangue")).toHaveCount(0);
  await expect(status(page, "salva na nuvem")).toBeVisible();
});

test("the dossier reads the selected token's sheet and rolls into the dice panel", async ({
  page,
}) => {
  await openCloudTable(page, {
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok(snapshot(3)),
  });

  await tokenNode(page, "Zumbi de Sangue").click();
  await panelButton(page, "Dossiê").click();
  const dossier = page.getByRole("region", { name: "Dossiê" });
  await expect(dossier.getByRole("heading", { name: "Zumbi de Sangue" })).toBeVisible();
  await dossier.getByRole("button", { name: "Teste" }).click();
  await expect(page.getByRole("region", { name: "Dados" })).toContainText("Garras");
});

test("the library lists the archive and copies an item in when it is placed", async ({ page }) => {
  await openCloudTable(page, {
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok(snapshot(3)),
  });

  await panelButton(page, "Biblioteca").click();
  const library = page.getByRole("region", { name: "Biblioteca" });
  await expect(library.getByRole("button", { name: "Pôr Agatha no mapa" })).toContainText(
    "Arquivo",
  );
  await library.getByRole("button", { name: "Pôr Agatha no mapa" }).click();
  await expect(tokenNode(page, "Agatha")).toBeVisible();
  await expect(library.getByRole("button", { name: "Tirar Agatha da biblioteca" })).toBeVisible();
});

test("a quick table goes to the account as a new campaign", async ({ page }) => {
  await storeSession(page, tokens("guest"));
  const calls = await mockApi(page, {
    ...libraryApi,
    "POST /guest/upload-campaign": () => ({
      status: 201,
      body: { campaign, tabletops: [{ localId: null, id: TABLETOP_ID, name: "Mesa rápida" }] },
    }),
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok(snapshot(1)),
  });

  await page.goto("/guest");
  await page.getByRole("button", { name: "Menu da mesa" }).click();
  await page.getByRole("menuitem", { name: "Guardar na conta…" }).click();
  await page.getByLabel("Nome da campanha").fill("O Segredo na Ilha");
  await page.getByRole("button", { name: "Guardar na conta" }).click();

  await expect(page).toHaveURL(`/mesa/${TABLETOP_ID}`);
  const upload = calls.find((call) => call.path === "POST /guest/upload-campaign");
  const body = upload?.body as {
    campaign: { name: string };
    tabletops: { snapshot: { version: number } }[];
  };
  expect(body.campaign.name).toBe("O Segredo na Ilha");
  expect(body.tabletops[0]?.snapshot.version).toBe(2);
});
