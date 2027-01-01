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
    resistances: ["perfurante"],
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

const condition = (id: string, name: string, description: string, extra = {}) => ({
  id,
  kind: "condition",
  slug: id,
  name,
  source: "SRD 5.2.1",
  ownerId: null,
  campaignId: null,
  data: { description },
  ...extra,
});

const poisoned = condition("envenenado", "Envenenado", "Desvantagem em ataques e testes.");
const homebrew = [
  condition("farol", "Marca do Farol", "Brilha no escuro.", { campaignId: "c1" }),
  condition("segredo", "Marca Secreta", "Ainda em rascunho.", { campaignId: "c1", draft: true }),
];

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
  let campaignToken: object | null = null;
  let campaignCreature: object | null = null;
  await storeSession(page, tokens("monstros"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /campaigns/c1/bestiary": () => ({
      status: 200,
      body: {
        tokens: [campaignToken].filter(Boolean),
        creatures: [campaignCreature].filter(Boolean),
        objects: [],
      },
    }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    "GET /catalog?system=fantasia-5e&kind=monster": ok({ entries: [wolf] }),
    "GET /catalog?system=fantasia-5e&kind=condition": ok({ entries: [poisoned] }),
    "GET /campaigns/c1/homebrew": ok({ entries: homebrew }),
    "GET /library/objects": ok({ items: [] }),
    "GET /library/tokens": () => ({ status: 200, body: { items: [token].filter(Boolean) } }),
    "GET /bestiary": () => ({ status: 200, body: { creatures: [creature].filter(Boolean) } }),
    "POST /library/tokens": ({ body }) => {
      token = { ...blankToken, ...(body as object) };
      return { status: 201, body: token };
    },
    "POST /bestiary": ({ body }) => {
      creature = { ...blankCreature, ...(body as object) };
      return { status: 201, body: creature };
    },
    "POST /campaigns/c1/bestiary/creatures": ({ body }) => {
      campaignToken = { ...blankToken, ...(body as object), id: "tk2", campaignId: "c1" };
      campaignCreature = { ...blankCreature, ...(body as object), id: "k2", campaignId: "c1" };
      return { status: 201, body: { token: campaignToken, creature: campaignCreature } };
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
  return { npc: () => campaignCreature as { data: object } | null };
}

test("o monstro do livro vai para o Bestiário, entra na mesa, ataca, sofre metade do dano a que resiste e ganha condição, e o NPC rápido entra com o ataque", async ({
  page,
}) => {
  const { npc: saved } = await openCatalog(page, "/catalogo/monstros?sistema=fantasia-5e");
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

  await page.getByRole("button", { name: /^Aplicar \d+ em alguém/ }).click();
  const damage = page.getByRole("dialog");
  await expect(damage.getByRole("combobox", { name: "Tipo do dano" })).toHaveValue("perfurante");
  await damage.getByRole("textbox", { name: "Quantos pontos" }).fill("15");
  await damage.getByRole("checkbox", { name: /Lobo de Teste/ }).check();
  await expect(damage.getByText("Resistente a dano perfurante")).toBeVisible();
  const portion = damage.getByRole("combobox", { name: "Quanto Lobo de Teste sofre" });
  await expect(portion).toHaveValue("metade");
  await portion.selectOption("inteiro");
  await expect(damage.getByLabel("Lobo de Teste perde 15")).toBeVisible();
  await portion.selectOption("metade");
  await expect(damage.getByLabel("Lobo de Teste perde 7")).toBeVisible();
  await damage.getByRole("button", { name: "Aplicar dano em 1" }).click();
  await expect(card.getByText("14/26")).toBeVisible();

  await card.getByRole("button", { name: "Pôr condição" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /^Marca do Farol.*HB/ })).toBeVisible();
  await expect(dialog.getByText("Marca Secreta")).toHaveCount(0);
  await dialog.getByRole("searchbox").fill("enven");
  await dialog.getByRole("button", { name: "Envenenado", exact: true }).click();
  await dialog.getByRole("button", { name: "Pôr Envenenado no token" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(tokenNode(page, "Lobo de Teste").locator("title")).toContainText([
    "Envenenado: Desvantagem em ataques e testes.",
  ]);
  await card.getByRole("button", { name: /^Envenenado/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Desvantagem em ataques e testes.");
  await page.keyboard.press("Escape");

  await card.getByRole("button", { name: "Pôr condição" }).click();
  await page.getByRole("searchbox").fill("Exaustão 3");
  await page.getByRole("button", { name: "Pôr “Exaustão 3”" }).click();
  await card.getByRole("button", { name: "Tirar Envenenado" }).click();
  await expect(card.getByRole("list", { name: "Condições" }).getByRole("listitem")).toHaveText([
    "Exaustão 3",
  ]);

  await page.keyboard.press("Escape");
  await page.keyboard.press("t");
  await page.getByRole("button", { name: "NPC rápido" }).click();
  const npc = page.getByRole("form", { name: "NPC rápido" });
  await npc.getByRole("textbox", { name: "Nome", exact: true }).fill("Goblin");
  await npc.getByRole("textbox", { name: "Classe de Armadura" }).fill("13");
  await npc.getByRole("textbox", { name: "Nome do ataque" }).fill("Mordida");
  await npc.getByRole("textbox", { name: "Bônus para acertar" }).fill("4");
  await npc.getByRole("textbox", { name: "Dano" }).fill("1d6+2 perfurante");
  await npc.getByRole("button", { name: "Criar e pôr na cena" }).click();
  const goblin = page.getByRole("region", { name: "Cartão de Goblin" });
  await goblin.getByRole("button", { name: /Mordida: ataque/ }).click();
  await expect(goblin.getByText(/1d20\s*\+\s*4/).first()).toBeVisible();
  await expect(goblin.getByRole("button", { name: /Mordida: perfurante.*1d6\+2/ })).toBeVisible();
  expect(saved()?.data).toMatchObject({ numbers: [{ id: "ca", value: 13 }] });
});
