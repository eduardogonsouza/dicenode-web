import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const stamp = "2026-12-01T00:00:00Z";
const FANTASY = "fantasia-5e";
const SURVIVAL = "sobrevivencia-zumbi";

interface Entry {
  id: string;
  kind: string;
  slug: string;
  name: string;
  draft: boolean;
  data: Record<string, unknown>;
}

const written = (kind: string, slug: string, name: string, data: object, draft = false): Entry => ({
  id: `${kind}-${slug}`,
  kind,
  slug,
  name,
  draft,
  data: data as Entry["data"],
});

const inBook = (entry: Entry) => ({
  ...entry,
  ownerId: null,
  campaignId: null,
  source: "Livro aberto",
});

const spell = (level: number, text: string) => ({
  level,
  school: "Evocação",
  classes: ["Mago"],
  time: "Ação",
  range: "36 m",
  components: "V, S",
  duration: "Instantânea",
  concentration: false,
  ritual: false,
  saves: [],
  rolls: [],
  text,
  higher: "",
});

const weapon = (damageType: string, damage: string, mastery: string, originalName: string) => ({
  originalName,
  damage,
  damageType,
  mastery,
  category: "Marcial",
  range: "Corpo a corpo",
  properties: "Versátil (1d10)",
  weight: "1,5 kg",
  price: "15 PO",
  description: "",
});

const spells = [
  written("spell", "chama", "Chama Antiga", { originalName: "Old Flame", ...spell(3, "Queima.") }),
];
const weapons = [
  written("weapon", "adaga", "Adaga", weapon("perfurante", "1d4", "Incisão", "Test Dagger")),
  written("weapon", "espada", "Espada", weapon("cortante", "1d8", "Enfraquecer", "Test Sword")),
  written("weapon", "machado", "Machado", weapon("cortante", "1d8", "Derrubar", "Test Axe")),
];

const survivalBook = [
  written("weapon", "facao", "Facão", {
    skill: "briga",
    bonus: 2,
    damage: 2,
    range: "Corpo a corpo",
    description: "Corta mato e corta gente.",
  }),
  written("weapon", "besta", "Besta", {
    skill: "pontaria",
    bonus: 1,
    damage: 2,
    range: "Médio",
    description: "Silenciosa e lenta.",
  }),
  written("injury", "concussao", "Concussão", {
    severity: "Leve",
    healing: "1d6 dias",
    description: "O chão balança.",
  }),
];

interface Options {
  role?: "master" | "player";
  entries?: Entry[];
  sheets?: Sheet[];
  ofCampaign?: Sheet[];
  conflict?: boolean;
}

type Sheet = ReturnType<typeof freeCharacter>;

interface Sent {
  expectedRevision: number;
  data: Record<string, unknown>;
}

async function open(
  page: Page,
  system: string,
  path: string,
  {
    role = "master",
    entries = [],
    sheets = [],
    ofCampaign = sheets.filter(({ campaignId }) => campaignId === "c1"),
    conflict = false,
  }: Options = {},
) {
  const saves: Sent[] = [];
  const vitals: object[] = [];
  const sheetApi = (sheet: Sheet): Parameters<typeof mockApi>[1] => {
    const api = freeCharacterApi(sheet);
    const data = `PUT /characters/${sheet.id}/data`;
    const patch = `PATCH /characters/${sheet.id}/vitals`;
    return {
      ...api,
      [data]: (call) => {
        saves.push(structuredClone(call.body as Sent));
        return conflict
          ? { status: 409, body: { error: { code: "conflict", message: "conflict" } } }
          : api[data]!(call);
      },
      [patch]: (call) => {
        vitals.push(call.body as object);
        return api[patch]!(call);
      },
    };
  };
  const list = [...entries];
  const own = (entry: Entry) => ({
    ...entry,
    ownerId: profile.id,
    campaignId: "c1",
    source: "campanha",
  });
  const visible = () => ({
    status: 200,
    body: { entries: list.filter(({ draft }) => role === "master" || !draft).map(own) },
  });
  const campaign = {
    id: "c1",
    name: "Vale do Moinho",
    description: "",
    deletedAt: null,
    tabletopId: null,
    tabletopUpdatedAt: null,
    role,
    resource: null,
    system,
    createdAt: stamp,
    updatedAt: stamp,
  };
  await storeSession(page, tokens("catalog-systems"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /characters": ok({ characters: sheets }),
    "GET /characters?campaignId=c1": ok({ characters: ofCampaign }),
    ...Object.assign({}, ...[...new Set([...sheets, ...ofCampaign])].map(sheetApi)),
    [`GET /catalog?system=${FANTASY}&kind=spell`]: ok({ entries: spells.map(inBook) }),
    [`GET /catalog?system=${FANTASY}&kind=weapon`]: ok({ entries: weapons.map(inBook) }),
    [`GET /catalog?system=${SURVIVAL}`]: ok({ entries: survivalBook.map(inBook) }),
    [`GET /catalog?system=${SURVIVAL}&kind=weapon`]: ok({
      entries: survivalBook.filter(({ kind }) => kind === "weapon").map(inBook),
    }),
    "GET /catalog?campaignId=c1": () => {
      const own = visible();
      const book = system === SURVIVAL ? survivalBook.map(inBook) : [];
      return { ...own, body: { entries: [...book, ...own.body.entries] } };
    },
    "GET /campaigns/c1/homebrew": visible,
    "POST /campaigns/c1/homebrew": ({ body }) => {
      const id = `h${list.length + 1}`;
      const entry = { ...(body as Entry), id, slug: `entrada-${id}` };
      list.push(entry);
      return { status: 201, body: own(entry) };
    },
    "DELETE /campaigns/c1/homebrew/custom-sombra": () => {
      list.splice(0, list.length, written("custom", "ponte", "Ponte Nova", { type: "Lugar" }));
      return { status: 204 };
    },
    "PATCH /campaigns/c1/homebrew/h1": ({ body }) => {
      Object.assign(list[0]!, body);
      return { status: 200, body: own(list[0]!) };
    },
  });
  await page.goto(path);
  return { saves, vitals };
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

const compareWith = async (page: Page, name: string) => {
  await button(page, "Comparar").click();
  await page.getByRole("dialog").getByText(name, { exact: true }).first().click();
  await button(page, `Comparar com ${name}`).click();
};

test(`Fantasia: arma pelo endereço, filtro e comparação no celular`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, FANTASY, `/catalogo/armas/espada?sistema=${FANTASY}`);
  const reading = page.getByRole("article", { name: "Espada" });
  await expect(reading).toContainText("Enfraquecer");
  await expect(reading).toContainText("15 PO");
  await expect(reading).toContainText("em inglês, Test Sword");
  await page.getByRole("link", { name: "Armas", exact: true }).click();

  await page.getByRole("button", { name: /^Filtr/ }).click();
  await page.getByRole("button", { name: /^Cortante/ }).click();
  await page.keyboard.press("Escape");
  const list = page.getByRole("list", { name: "Armas" });
  await expect(list.getByRole("link")).toHaveCount(2);
  await expect(page).toHaveURL(/dano=cortante/);

  await list.getByRole("link", { name: /Espada/ }).click();
  await compareWith(page, "Machado");
  const mastery = page.getByRole("row", { name: /Maestria/ });
  await expect(mastery).toContainText("Enfraquecer");
  await expect(mastery).toContainText("Derrubar");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

let made = 0;
const sheetOf = (system: string, name: string, over: Record<string, unknown> = {}) =>
  freeCharacter({
    id: `00000000-0000-4000-8000-${String((made += 1)).padStart(12, "0")}`,
    name,
    system,
    campaignId: "c1",
    data: { v: 1 },
    ...over,
  });

const giveTo = async (page: Page, name: string) => {
  await button(page, "Pôr numa ficha").click();
  await page.getByRole("menuitem", { name, exact: true }).click();
};

const ship = written("custom", "estrela", "Estrela Partida", {
  type: "Nave",
  description: "Leva seis.",
  numbers: [{ label: "Casco", value: 12 }],
  rolls: [{ label: "Canhão", dice: "2d6+1" }],
});

const fromCatalog = (noun: string) => `Escolher ${noun} do catálogo`;

const pickInSheet = async (page: Page, noun: string, name: string) => {
  await button(page, fromCatalog(noun)).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await dialog.getByRole("button", { name: `Pôr ${name} na ficha` }).click();
  await expect(dialog).toHaveCount(0);
};

const GIVEN = [
  {
    system: SURVIVAL,
    path: "/catalogo/armas/facao?campanha=c1",
    name: "Facão",
    lists: { weapons: [{ name: "Facão", skill: "briga", bonus: 2, damage: 2 }] },
    empty: ["weapons"],
    inside: {
      part: "Combate",
      noun: "arma",
      key: "weapons",
      own: written("weapon", "taco", "Taco Remendado", { skill: "briga", damage: 2 }),
    },
  },
  {
    system: FANTASY,
    path: "/catalogo/armas/adaga?campanha=c1",
    name: "Adaga",
    lists: { attacks: [{ name: "Adaga", bonus: 2, damage: "1d4" }], items: [{ name: "Adaga" }] },
    empty: ["attacks", "items"],
    inside: {
      part: "Combate",
      noun: "arma",
      key: "attacks",
      own: written("weapon", "lanca", "Lança da Vigília", { damage: "1d8" }),
    },
  },
  {
    system: "livre",
    path: "/catalogo/proprios/estrela?campanha=c1",
    name: "Estrela Partida",
    lists: { items: [{ name: "Estrela Partida", rolls: [{ name: "Canhão", dice: "2d6+1" }] }] },
    empty: ["items"],
    inside: {
      part: "Itens",
      noun: "item",
      key: "items",
      own: written("custom", "farol", "Farol Rachado", { type: "Lugar" }),
    },
  },
];

for (const { system, path, name, lists, empty, inside } of GIVEN) {
  test(`Pôr numa ficha e buscar de dentro dela grava e desfaz: ${system}`, async ({ page }) => {
    const sheet = sheetOf(system, "Marta");
    const { saves } = await open(page, system, path, {
      entries: [ship, inside.own, written("spell", "sal", "Ponte de Sal", { level: 3 })],
      sheets: [sheet],
    });
    await giveTo(page, "Marta");
    await expect(page.getByText(`${name} foi para a ficha de Marta.`)).toBeVisible();
    expect(saves[0]).toMatchObject({ expectedRevision: 1, data: lists });

    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect.poll(() => saves.length).toBe(2);
    expect(saves[1]?.expectedRevision).toBe(2);
    for (const key of empty) expect(saves[1]?.data[key]).toEqual([]);

    await page.setViewportSize({ width: 390, height: 844 });
    const asked: string[] = [];
    page.on("request", (request) => {
      if (/\/catalog\?|\/homebrew$/.test(request.url())) asked.push(request.url());
    });
    await page.goto(`/fichas/${sheet.id}`);
    await button(page, inside.part).click();
    await expect(button(page, fromCatalog(inside.noun))).toBeVisible();
    expect(asked).toEqual([]);

    await button(page, fromCatalog(inside.noun)).click();
    const row = page.getByRole("dialog").getByRole("listitem").filter({ hasText: inside.own.name });
    await expect(row).toContainText("HB · Vale do Moinho");
    await page.keyboard.press("Escape");
    const names = () => (sheet.data[inside.key] as { name: string }[]).map((listed) => listed.name);
    await pickInSheet(page, inside.noun, name);
    await pickInSheet(page, inside.noun, inside.own.name);
    await expect.poll(names).toEqual([name, inside.own.name]);
    await page.getByRole("button", { name: "Desfazer" }).first().click();
    await expect.poll(names).toEqual([name]);
    await expect(page.getByRole("article", { name: inside.own.name })).toHaveCount(0);

    if (system !== FANTASY) return;
    await button(page, "Itens").click();
    await expect(button(page, fromCatalog("item"))).toBeVisible();
    await button(page, "Magias").click();
    await button(page, fromCatalog("magia")).click();
    await expect(page.getByRole("dialog").getByText("Ponte de Sal")).toBeVisible();
  });
}

test("ferimento vai pelas condições, e repetir é recusado com o motivo", async ({ page }) => {
  const sheet = sheetOf(SURVIVAL, "Marta");
  const { saves, vitals } = await open(
    page,
    SURVIVAL,
    "/catalogo/ferimentos/concussao?campanha=c1",
    { sheets: [sheet], entries: [written("condition", "insonia", "Insônia", {})] },
  );
  await giveTo(page, "Marta");
  await expect(page.getByText("Concussão foi para a ficha de Marta.")).toBeVisible();
  expect(vitals).toEqual([{ addConditions: ["Concussão"] }]);
  await giveTo(page, "Marta");
  await expect(page.getByText("Marta: Essa condição já está na ficha.")).toBeVisible();
  expect(vitals).toHaveLength(1);

  await page.goto(`/fichas/${sheet.id}`);
  await button(page, fromCatalog("condição")).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /^Concussão/ }).click();
  await expect(dialog.getByRole("button", { name: "Pôr Concussão na ficha" })).toBeDisabled();
  await expect(dialog).toContainText("Essa condição já está na ficha.");
  await page.keyboard.press("Escape");
  await pickInSheet(page, "condição", "Insônia");
  await expect.poll(() => vitals.at(-1)).toMatchObject({ addConditions: ["Insônia"] });
  await page.getByRole("button", { name: "Desfazer" }).first().click();
  await expect.poll(() => vitals.at(-1)).toMatchObject({ removeConditions: ["Insônia"] });
  expect(saves).toEqual([]);
});

test("o menu só mostra a ficha que serve", async ({ page }) => {
  const own = written("weapon", "taco", "Taco Remendado", { skill: "briga", damage: 2 });
  const sheets = [
    sheetOf(SURVIVAL, "Marta"),
    sheetOf("livre", "Bruno"),
    sheetOf(SURVIVAL, "Sozinha", { campaignId: null }),
    sheetOf(FANTASY, "Lia"),
  ];
  await open(page, SURVIVAL, "/catalogo/armas/taco?campanha=c1", { entries: [own], sheets });
  await button(page, "Pôr numa ficha").click();
  await expect(page.getByRole("menuitem")).toHaveText(["Marta", "Bruno"]);
  await page.keyboard.press("Escape");

  await page.goto("/catalogo/armas/facao?campanha=c1");
  await button(page, "Pôr numa ficha").click();
  await expect(page.getByRole("menuitem")).toHaveText(["Marta", "Bruno", "Sozinha"]);
});
