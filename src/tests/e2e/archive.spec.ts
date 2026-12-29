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

test("a criatura abre em leitura, rola o ataque e só mostra os campos em Editar", async ({
  page,
}) => {
  await openArchive(page, "/arquivo/tk1");
  const reading = page.getByRole("article", { name: "Página de Vigia" });
  await expect(reading.getByRole("heading", { name: "Vigia" })).toBeVisible();
  await expect(reading.getByText("VD 40")).toBeVisible();
  await expect(reading.getByRole("textbox")).toHaveCount(0);

  await reading.getByRole("button", { name: "Dano 1d8+3 de Garra" }).click();
  await expect(reading.getByText(/Garra/).nth(1)).toBeVisible();

  await reading.getByRole("button", { name: "Editar", exact: true }).click();
  await expect(reading.getByRole("textbox", { name: "Nome", exact: true })).toHaveValue("Vigia");
  await reading.getByRole("button", { name: "Pronto" }).click();
  await expect(reading.getByRole("textbox")).toHaveCount(0);
});

test("Criar ataque abre uma linha em branco que aceita espaços e não some ao apagar o nome", async ({
  page,
}) => {
  await openArchive(page, "/arquivo/tk2");
  const reading = page.getByRole("article", { name: "Página de Gigante" });
  await reading.getByRole("button", { name: "Editar", exact: true }).click();
  await reading.getByRole("button", { name: "Criar ataque" }).click();

  const name = reading.getByRole("textbox", { name: "Nome do ataque 1" });
  const damage = reading.getByRole("textbox", { name: "Dano do ataque 1" });
  await expect(name).toHaveValue("");
  await name.pressSequentially("Garra");
  await name.clear();
  await expect(name).toHaveValue("");
  await name.pressSequentially("Garra longa");
  await expect(name).toHaveValue("Garra longa");
  await damage.pressSequentially("2d6+4 corte");
  await expect(damage).toHaveValue("2d6+4 corte");

  await reading.getByRole("button", { name: "Criar ataque" }).click();
  await reading.getByRole("button", { name: "Pronto" }).click();
  await expect(reading.getByText("Garra longa")).toBeVisible();
  await expect(reading.getByText("Ataque 2")).toHaveCount(0);
});

test("o cartão só traz o que existe e o limite de VD filtra", async ({ page }) => {
  await openArchive(page, "/arquivo");
  const card = (name: string) =>
    page.getByRole("listitem").filter({ has: page.getByRole("link", { name }) });
  await expect(card("Vigia")).toContainText("45");
  await expect(card("Gigante")).toBeVisible();
  await expect(card("Gigante")).not.toContainText("—");

  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  const limit = page.getByRole("slider", { name: "VD máximo" });
  await limit.focus();
  await limit.press("ArrowLeft");
  await expect(page.getByRole("button", { name: "Tirar o filtro Até VD 100" })).toBeVisible();
  await expect(card("Vigia")).toBeVisible();
  await expect(card("Gigante")).toHaveCount(0);
  await expect(card("Porteiro")).toHaveCount(0);
});

test("Pôr na mesa leva a criatura escondida para a mesa do mestre", async ({ page }) => {
  await openArchive(page, "/arquivo/tk1");
  await page.getByRole("link", { name: "Pôr na mesa" }).click();
  await expect(page).toHaveURL(/\/mesa\/t1$/);
  await expect(page.getByText("Vigia está na cena, escondida dos jogadores.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Vigia, token 1, oculto" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /, token 2/ })).toHaveCount(0);
});

test("quem só joga não recebe Pôr na mesa", async ({ page }) => {
  await openArchive(page, "/arquivo/tk1", "player");
  await expect(page.getByRole("button", { name: "Editar", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pôr na mesa" })).toHaveCount(0);
});

test("no celular a leitura abre numa folha sobre a lista e tem volta", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openArchive(page, "/arquivo");
  await page.getByRole("link", { name: "Vigia" }).click();
  await expect(page.getByRole("article", { name: "Página de Vigia" })).toBeVisible();
  await page
    .getByRole("article", { name: "Página de Vigia" })
    .getByRole("link", { name: "Fechar" })
    .click();
  await expect(page.getByRole("article", { name: "Página de Vigia" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Gigante" })).toBeVisible();
});
