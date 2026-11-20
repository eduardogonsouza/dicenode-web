import { expect, test, type Page } from "@playwright/test";
import { creatures, ids, objectItems, signedAssets, tokenItems } from "./fixtures/archive";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { clickAt, pngOf, tokenNode } from "./table";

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
  role: "master",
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

test("saves a pose in the creature record and offers it on another token", async ({ page }) => {
  const original = creatures[0]!;
  const poseId = "d4d4d4d4-0000-4000-8000-000000000060";
  const image = await pngOf(
    page,
    '<svg width="24" height="24"><rect width="24" height="24" fill="blue"/></svg>',
    24,
    24,
  );
  let creature = original;
  const calls = await openCloudTable(page, {
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok(snapshot(3)),
    [`GET /campaigns/${CAMPAIGN_ID}/bestiary`]: () =>
      ok({ creatures: [creature], tokens: [], objects: [] })(),
    "GET /bestiary": () => ok({ creatures: [creature] })(),
    [`GET /bestiary/${original.id}`]: () => ok(creature)(),
    [`PATCH /bestiary/${original.id}`]: ({ body }) => {
      creature = { ...creature, data: (body as { data: typeof original.data }).data };
      return ok(creature)();
    },
    "POST /assets/upload": ok({ id: poseId, contentType: "image/png", sizeBytes: image.length }),
    "POST /assets/sign": ok({
      ...signedAssets,
      assets: [
        {
          id: poseId,
          contentType: "image/png",
          sizeBytes: image.length,
          url: `data:image/png;base64,${image.toString("base64")}`,
        },
        ...signedAssets.assets,
      ],
    }),
  });
  await tokenNode(page, "Zumbi de Sangue").focus();
  await page.keyboard.press("Enter");
  const variants = page.getByRole("region", { name: "Variantes" });
  const chooser = page.waitForEvent("filechooser");
  await variants.getByRole("button", { name: "Adicionar variante 1" }).click();
  await (await chooser).setFiles({ name: "caido.png", mimeType: "image/png", buffer: image });
  await expect
    .poll(() => calls.find((call) => call.path === `PATCH /bestiary/${original.id}`)?.body)
    .toEqual({
      data: { ...original.data, tokenVariantAssetIds: [poseId] },
    });
  await page.getByRole("button", { name: "Lista", exact: true }).click();
  await page.getByRole("button", { name: "Bestiário (1)" }).click();
  await page.getByRole("button", { name: "Pôr Zumbi de Sangue no mapa" }).click();
  await expect(tokenNode(page, "Zumbi de Sangue 2")).toBeVisible();
  await expect(variants.getByRole("button", { name: "Variante 1" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("saves a linked token pose without changing other sheet data", async ({ page }) => {
  const characterId = "33333333-3333-4333-8333-333333333333";
  const poseId = "d4d4d4d4-0000-4000-8000-000000000061";
  const data = { v: 1, attributes: { agi: 3 }, vitals: { pv: 18 } };
  const character = {
    id: characterId,
    ownerId: profile.id,
    campaignId: CAMPAIGN_ID,
    name: "Agente",
    playerName: null,
    imageAssetId: null,
    system: "ordem-paranormal",
    data,
    revision: 3,
    vitalsRevision: 1,
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  const scene = document("Zumbi de Sangue").scenes[0]!;
  const calls = await openCloudTable(page, {
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok({
      ...tabletop(3),
      snapshot: {
        ...document("Zumbi de Sangue"),
        scenes: [{ ...scene, tokens: scene.tokens.map((token) => ({ ...token, characterId })) }],
      },
    }),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [character] }),
    [`GET /characters/${characterId}`]: ok(character),
    [`PUT /characters/${characterId}/data`]: ok({
      ...character,
      revision: 4,
      data: { ...data, tokenVariantAssetIds: [poseId] },
    }),
    "POST /assets/upload": ok({ id: poseId, contentType: "image/png", sizeBytes: 100 }),
  });
  await tokenNode(page, "Zumbi de Sangue").focus();
  await page.keyboard.press("Enter");
  const image = await pngOf(
    page,
    '<svg width="24" height="24"><rect width="24" height="24" fill="red"/></svg>',
    24,
    24,
  );
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Adicionar variante 1" }).click();
  await (await chooser).setFiles({ name: "em-pe.png", mimeType: "image/png", buffer: image });
  await expect(page.getByRole("button", { name: "Variante 1" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(
    calls.find((call) => call.path === `PUT /characters/${characterId}/data`)?.body,
  ).toMatchObject({
    expectedRevision: 3,
    data: { ...data, tokenVariantAssetIds: [poseId] },
  });
});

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
