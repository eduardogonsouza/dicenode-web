import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { tokenNode } from "./table";

test.use({ viewport: { width: 1440, height: 900 } });

const stamps = { createdAt: profile.createdAt, updatedAt: profile.updatedAt };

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

const madeToken = {
  id: "tk-new",
  name: "Nova criatura",
  imageAssetId: null,
  defaultSize: 50,
  rotation: 0,
  color: "#e06a52",
  frame: "circle",
  opacity: 1,
  mirrorX: false,
  mirrorY: false,
  showLabel: true,
  ...stamps,
};

const madeCreature = {
  id: "k-new",
  name: "Nova criatura",
  system: "ordem-paranormal",
  imageAssetId: null,
  data: { libraryItemId: "tk-new", vd: 40, pv: 45 },
  notes: null,
  ...stamps,
};

test("a criatura feita no Bestiário entra sozinha na mesa aberta em outra aba", async ({
  context,
}) => {
  const items: object[] = [];
  const creatures: object[] = [];
  const table = await context.newPage();
  await storeSession(table, tokens("sync"));
  await mockApi(table, {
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
    "GET /library/tokens": () => ({ status: 200, body: { items } }),
    "GET /bestiary": () => ({ status: 200, body: { creatures } }),
    "POST /library/tokens": () => {
      items.push(madeToken);
      return { status: 201, body: madeToken };
    },
    "POST /bestiary": () => {
      creatures.push(madeCreature);
      return { status: 201, body: madeCreature };
    },
    "GET /tabletops/t1": ok(tabletop),
    "GET /tabletops/t1/snapshot": ok({ ...tabletop, snapshot: null }),
    "GET /tabletops/t1/forge": ok({ documents: [], canEdit: true, expiresInSeconds: 3600 }),
  });
  await table.goto("/mesa/t1");
  await expect(table.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
  await table.keyboard.press("t");
  await table.getByRole("button", { name: /Bestiário · 0/ }).click();

  const archive = await context.newPage();
  await storeSession(archive, tokens("sync"));
  await archive.goto("/arquivo");
  await archive.getByRole("button", { name: "Criar criatura" }).first().click();
  await expect(archive.getByRole("article", { name: "Página de Nova criatura" })).toBeVisible();

  await table.bringToFront();
  const place = table.getByRole("button", { name: "Pôr Nova criatura no mapa" }).first();
  await expect(place).toBeVisible({ timeout: 5_000 });
  await place.click();
  await expect(tokenNode(table, "Nova criatura")).toBeVisible();
});
