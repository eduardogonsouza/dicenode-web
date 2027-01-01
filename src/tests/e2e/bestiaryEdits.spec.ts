import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

test.use({ viewport: { width: 1440, height: 900 } });

const PORTRAIT = "aaaa0001-1111-4111-8111-111111111111";
const WOUNDED = "aaaa0002-1111-4111-8111-111111111111";
const stamps = { createdAt: profile.createdAt, updatedAt: profile.updatedAt };
const drawing = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#803030"/></svg>`,
)}`;

const campaign = {
  id: "c1",
  name: "Mansão",
  description: null,
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: null,
  resource: "pe",
  role: "master",
  ...stamps,
};

const tabletop = {
  id: "t1",
  campaignId: "c1",
  name: "Mansão",
  revision: 1,
  snapshotUpdatedAt: profile.createdAt,
  previousSnapshotAt: null,
  deletedAt: null,
  ...stamps,
};

const token = {
  id: "tk1",
  name: "Vigia",
  imageAssetId: PORTRAIT,
  defaultSize: 50,
  rotation: 0,
  color: "#6b4fa0",
  frame: "circle",
  opacity: 1,
  mirrorX: false,
  mirrorY: false,
  showLabel: true,
  ...stamps,
};

async function openBestiary(context: BrowserContext, page: Page) {
  let edits = 0;
  let creature = {
    id: "k1",
    name: "Vigia",
    system: "ordem-paranormal",
    imageAssetId: null,
    data: { libraryItemId: "tk1", vd: 40, pv: 45, defesa: 17 } as Record<string, unknown>,
    notes: null,
    ...stamps,
  };
  await context.addInitScript((value) => {
    window.localStorage.setItem("dicenode-session", JSON.stringify(value));
  }, tokens("edits"));
  await storeSession(page, tokens("edits"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /campaigns/c1/bestiary": ok({ tokens: [], creatures: [], objects: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    "GET /library/objects": ok({ items: [] }),
    "GET /library/tokens": ok({ items: [token] }),
    "GET /bestiary": () => ({ status: 200, body: { creatures: [creature] } }),
    "GET /bestiary/k1": () => ({ status: 200, body: creature }),
    "PATCH /bestiary/k1": ({ body }) => {
      edits += 1;
      const updatedAt = new Date(Date.parse(stamps.updatedAt) + edits * 1_000).toISOString();
      creature = { ...creature, ...(body as object), updatedAt };
      return { status: 200, body: creature };
    },
    "POST /assets/upload": ok({ id: WOUNDED, contentType: "image/png", sizeBytes: 10 }),
    "POST /assets/sign": ({ body }) => ({
      status: 200,
      body: {
        assets: (body as { assetIds: string[] }).assetIds.map((id) => ({
          id,
          contentType: "image/svg+xml",
          sizeBytes: 10,
          url: drawing,
        })),
        expiresInSeconds: 3600,
      },
    }),
    "GET /tabletops/t1": ok(tabletop),
    "GET /tabletops/t1/snapshot": ok({ ...tabletop, snapshot: null }),
    "GET /tabletops/t1/forge": ok({ documents: [], canEdit: true, expiresInSeconds: 3600 }),
  });
  return { calls, current: () => creature };
}

test("duas abas na mesma criatura não apagam o que a outra gravou", async ({ context, page }) => {
  const { current } = await openBestiary(context, page);
  const edit = async (tab: Page) => {
    await tab.goto("/arquivo/tk1");
    const sheet = tab.getByRole("article", { name: "Página de Vigia" });
    await sheet.getByRole("button", { name: "Editar", exact: true }).click();
    return sheet;
  };
  const first = await edit(page);
  const second = await edit(await context.newPage());

  await second.getByLabel("Defesa", { exact: true }).fill("20");
  await expect.poll(() => current().data.defesa).toBe(20);
  await expect(first.getByLabel("Defesa", { exact: true })).toHaveValue("20", { timeout: 5_000 });

  await first.getByLabel("PV", { exact: true }).fill("60");
  await expect.poll(() => current().data).toMatchObject({ pv: 60, defesa: 20, vd: 40 });
});
