import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { tokenNode } from "./table";

const stamps = { createdAt: profile.createdAt, updatedAt: profile.updatedAt };

const abilities = { for: 16, des: 13, con: 14, int: 8, sab: 11, car: 9 };

const wolf = {
  id: "monster-lobo",
  kind: "monster",
  slug: "lobo-de-teste",
  name: "Lobo de Teste",
  source: "SRD 5.2.1",
  ownerId: null,
  campaignId: null,
  data: {
    originalName: "Test Wolf",
    sizes: ["Grande"],
    type: "Fera",
    alignment: "Sem tendência",
    armorClass: 13,
    initiative: 1,
    hitPoints: { average: 26, dice: "4d10+4" },
    speed: "15 m",
    abilities,
    saves: { for: 3, des: 1, con: 2, int: -1, sab: 0, car: -1 },
    skills: [{ name: "Percepção", bonus: 5 }],
    passivePerception: 15,
    senses: "visão no escuro 18 m",
    languages: "Nenhum",
    challenge: "1",
    experience: 200,
    proficiency: 2,
    actions: [
      {
        name: "Mordida",
        note: "",
        text: "Ataque corpo a corpo: +5, alcance 1,5 m. Acerto: 8 (1d10+3) de dano perfurante.",
        attack: { bonus: 5 },
        damage: [{ dice: "1d10+3", type: "perfurante", when: "" }],
      },
    ],
  },
};

const campaign = {
  id: "c1",
  name: "Mina Perdida",
  description: null,
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: null,
  role: "master",
  system: "fantasia-5e",
  ...stamps,
};

const tabletop = {
  id: "t1",
  campaignId: "c1",
  name: "Mina Perdida",
  revision: 1,
  snapshotUpdatedAt: profile.createdAt,
  previousSnapshotAt: null,
  deletedAt: null,
  ...stamps,
};

const blankToken = {
  id: "tk1",
  name: "",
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

const blankCreature = {
  id: "k1",
  name: "",
  system: "fantasia-5e",
  imageAssetId: null,
  data: {},
  notes: null,
  ...stamps,
};

async function openCatalog(page: Page, path: string) {
  let token: object | null = null;
  let creature: object | null = null;
  const inCampaign = path.includes("campanha=");
  const own = () => (inCampaign ? [] : [token].filter(Boolean));
  const ownCreatures = () => (inCampaign ? [] : [creature].filter(Boolean));
  await storeSession(page, tokens("monstros"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /campaigns/c1/bestiary": () => ({
      status: 200,
      body: {
        tokens: inCampaign ? [token].filter(Boolean) : [],
        creatures: inCampaign ? [creature].filter(Boolean) : [],
        objects: [],
      },
    }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    "GET /catalog?system=fantasia-5e&kind=monster": ok({ entries: [wolf] }),
    "GET /library/objects": ok({ items: [] }),
    "GET /library/tokens": () => ({ status: 200, body: { items: own() } }),
    "GET /bestiary": () => ({ status: 200, body: { creatures: ownCreatures() } }),
    "POST /library/tokens": ({ body }) => {
      token = { ...blankToken, ...(body as object) };
      return { status: 201, body: token };
    },
    "POST /bestiary": ({ body }) => {
      creature = { ...blankCreature, ...(body as object) };
      return { status: 201, body: creature };
    },
    "POST /campaigns/c1/bestiary/creatures": ({ body }) => {
      token = { ...blankToken, ...(body as object), campaignId: "c1" };
      creature = { ...blankCreature, ...(body as object), campaignId: "c1" };
      return { status: 201, body: { token, creature } };
    },
    "PATCH /library/tokens/tk1": ({ body }) => {
      token = { ...token, ...(body as object) };
      return { status: 200, body: token };
    },
    "PATCH /bestiary/k1": ({ body }) => {
      creature = { ...creature, ...(body as object) };
      return { status: 200, body: creature };
    },
    "GET /tabletops/t1": ok(tabletop),
    "GET /tabletops/t1/snapshot": ok({ ...tabletop, snapshot: null }),
    "GET /tabletops/t1/forge": ok({ documents: [], canEdit: true, expiresInSeconds: 3600 }),
  });
  await page.goto(path);
  return { calls, creature: () => creature as { name: string; data: object; notes: string } };
}

test("o monstro do livro vai para o Bestiário, entra na mesa, ataca e perde vida", async ({
  page,
}) => {
  await openCatalog(page, "/catalogo/monstros?sistema=fantasia-5e");
  const reading = page.getByRole("article", { name: "Lobo de Teste" });
  await expect(reading.getByText("26 (4d10+4)")).toBeVisible();
  await reading.getByRole("button", { name: "Trazer para o Bestiário" }).click();
  await page.getByRole("button", { name: "Abrir", exact: true }).click();

  await expect(page).toHaveURL(/\/arquivo\/tk1/);
  await expect(page.getByRole("button", { name: /Mordida: ataque/ })).toBeVisible();
  await page.getByRole("link", { name: "Pôr na mesa" }).click();
  await expect(page).toHaveURL(/\/mesa\/t1$/);
  await expect(tokenNode(page, "Lobo de Teste")).toHaveCount(1);

  await page.getByRole("button", { name: /Mordida: ataque/ }).click();
  await expect(page.getByText(/1d20\s*\+\s*5/).first()).toBeVisible();
  await page.getByRole("button", { name: /Mordida: perfurante/ }).click();
  const card = page.getByRole("region", { name: "Cartão de Lobo de Teste" });
  await expect(card.getByText("26/26")).toBeVisible();
  await card.getByRole("button", { name: "Tirar 5 de Pontos de vida" }).click();
  await expect(card.getByText("21/26")).toBeVisible();
});

test("dentro da campanha o monstro vai para o Bestiário dela", async ({ page }) => {
  const { creature } = await openCatalog(page, "/catalogo/monstros?campanha=c1");
  await page.getByRole("button", { name: "Trazer para o Bestiário da campanha" }).click();
  await expect(page.getByText("Lobo de Teste está no Bestiário da campanha.")).toBeVisible();
  expect(creature()).toMatchObject({
    name: "Lobo de Teste",
    data: { libraryItemId: "tk1", bars: [{ name: "Pontos de vida", max: 26 }] },
  });
  expect(creature().notes).toContain("visão no escuro 18 m");
});
