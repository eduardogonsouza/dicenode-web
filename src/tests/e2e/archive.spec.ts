import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const stamps = { createdAt: profile.createdAt, updatedAt: profile.updatedAt };

const token = (id: string, name: string) => ({
  id,
  name,
  imageAssetId: null,
  defaultSize: 50,
  rotation: 0,
  color: "#6b4fa0",
  frame: "circle",
  opacity: 1,
  mirrorX: false,
  mirrorY: false,
  showLabel: true,
  ...stamps,
});

const creature = (id: string, name: string, data: object) => ({
  id,
  name,
  system: "ordem",
  imageAssetId: null,
  data,
  notes: null,
  ...stamps,
});

const watcher = creature("k1", "Vigia", {
  libraryItemId: "tk1",
  elemento: "medo",
  vd: 40,
  pv: 45,
  defesa: 17,
  forca: 2,
  acoes: "Garra +5 (1d8+3)",
});
const giant = creature("k2", "Gigante", { libraryItemId: "tk2", vd: 280 });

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

async function openArchive(page: Page, path: string, role = "master") {
  await storeSession(page, tokens("archive"));
  const opened = { ...campaign, role };
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [opened] }),
    "GET /campaigns/c1": ok(opened),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /campaigns/c1/bestiary": ok({ tokens: [], creatures: [], objects: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    "GET /library/tokens": ok({
      items: [token("tk1", "Vigia"), token("tk2", "Gigante"), token("tk3", "Porteiro")],
    }),
    "GET /library/objects": ok({ items: [] }),
    "GET /bestiary": ok({ creatures: [watcher, giant] }),
    "GET /tabletops/t1": ok(tabletop),
    "GET /tabletops/t1/snapshot": ok({
      ...tabletop,
      snapshot: {
        version: 3,
        title: "Mansão",
        activeSceneId: "s1",
        playerSceneId: "s1",
        shownToPlayers: false,
        scenes: [{ id: "s1", name: "Recepção" }],
      },
    }),
    "GET /tabletops/t1/forge": ok({ documents: [], canEdit: true, expiresInSeconds: 3600 }),
  });
  await page.goto(path);
}

test("Pôr na mesa leva a criatura escondida para a mesa do mestre", async ({ page }) => {
  await openArchive(page, "/arquivo/tk1");
  await page.getByRole("link", { name: "Pôr na mesa" }).click();
  await expect(page).toHaveURL(/\/mesa\/t1$/);
  await expect(page.getByText("Vigia está na cena, escondida dos jogadores.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Vigia, token 1, oculto" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /, token 2/ })).toHaveCount(0);
});
