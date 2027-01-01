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

const eco = written("spell", "eco", "Eco da Maré", spell(5, "O som volta."));
const draft = written("spell", "nevoa", "Névoa Incompleta", { step: 1 }, true);

test("Fantasia: a magia da campanha aparece na busca e compara com a do livro", async ({
  page,
}) => {
  await open(page, FANTASY, "/catalogo/magias?campanha=c1", { entries: [eco, draft] });
  const search = page.getByRole("searchbox", { name: "Pesquisar em Magias" });
  await search.fill("som volta");
  const results = page.getByRole("list", { name: "Resultados" });
  await expect(results.getByRole("link")).toHaveCount(1);
  await expect(results.getByRole("link", { name: /Eco da Maré/ })).toContainText(
    "HB · Vale do Moinho",
  );
  await results.getByRole("link", { name: /Eco da Maré/ }).click();
  const reading = page.getByRole("article", { name: "Eco da Maré" });
  await expect(reading).toContainText("O som volta.");
  await expect(reading.getByText("em inglês")).toHaveCount(0);
  await expect(reading.getByRole("button", { name: "Editar" })).toBeVisible();

  await search.fill("");
  await expect(page.getByRole("link", { name: /Névoa Incompleta/ })).toBeVisible();
  await compareWith(page, "Chama Antiga");
  const circle = page.getByRole("row", { name: /Círculo/ });
  await expect(circle).toContainText("5º");
  await expect(circle).toContainText("3º");
  await expect(circle).toContainText("Muda");
});

test("Fantasia: o jogador não encontra o rascunho nem cria", async ({ page }) => {
  await open(page, FANTASY, "/catalogo/magias?campanha=c1", {
    role: "player",
    entries: [eco, draft],
  });
  await expect(page.getByRole("link", { name: /Eco da Maré/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Névoa Incompleta/ })).toHaveCount(0);
  await expect(button(page, "Criar homebrew")).toHaveCount(0);
});

for (const width of [390, 1440]) {
  test(`Fantasia: arma pelo endereço, filtro e comparação em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page, FANTASY, `/catalogo/armas/espada?sistema=${FANTASY}`);
    const reading = page.getByRole("article", { name: "Espada" });
    await expect(reading).toContainText("Enfraquecer");
    await expect(reading).toContainText("15 PO");
    await expect(reading).toContainText("em inglês, Test Sword");
    if (width === 390) await page.getByRole("link", { name: "Armas", exact: true }).click();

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
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

for (const width of [390, 1440]) {
  test(`Zumbi: arma pelo endereço, filtro e comparação em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page, SURVIVAL, `/catalogo/armas/facao?sistema=${SURVIVAL}`);
    const reading = page.getByRole("article", { name: "Facão" });
    await expect(reading).toContainText("Corta mato e corta gente.");
    await expect(reading).toContainText("Livro aberto");
    await expect(reading.getByText(/^HB/)).toHaveCount(0);
    await compareWith(page, "Besta");
    await expect(page.getByRole("row", { name: /Perícia/ })).toContainText("Pontaria");
    await expect(page.getByRole("row", { name: /Dano/ })).not.toContainText("Muda");
    await button(page, "Sair da comparação").click();

    if (width === 390) await page.getByRole("link", { name: "Armas", exact: true }).click();
    await page.getByRole("button", { name: /^Filtr/ }).click();
    await page.getByRole("button", { name: /^Pontaria/ }).click();
    await page.keyboard.press("Escape");
    const list = page.getByRole("list", { name: "Armas" });
    await expect(list.getByRole("link")).toHaveCount(1);
    await expect(list.getByRole("link", { name: /Besta/ })).toContainText("Dano 2");
    await expect(page).toHaveURL(/pericia=pontaria/);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

test("Zumbi: a busca acha o livro e o homebrew, e o rascunho só aparece para o mestre", async ({
  page,
}) => {
  const entries = [
    written("weapon", "remo", "Remo Lascado", { skill: "briga", bonus: 1, damage: 1 }),
    written("injury", "corte", "Corte Aberto", { step: 1 }, true),
  ];
  await open(page, SURVIVAL, "/catalogo?campanha=c1", { role: "player", entries });
  const search = page.getByRole("searchbox", { name: "Pesquisar em todo o catálogo" });
  const results = page.getByRole("list", { name: "Resultados" });
  await search.fill("arma");
  await expect(results.getByRole("link", { name: /Remo Lascado/ })).toContainText(
    "HB · Vale do Moinho",
  );
  await expect(results.getByRole("link", { name: /Facão/ })).toBeVisible();
  await search.fill("corte aberto");
  await expect(page.getByText("Nada com “corte aberto”.")).toBeVisible();

  await open(page, SURVIVAL, "/catalogo/ferimentos?campanha=c1", { entries });
  await expect(page.getByRole("link", { name: /Corte Aberto/ })).toBeVisible();
});

test("Zumbi: copiar do livro e partir do livro levam os números para o Homebrew", async ({
  page,
}) => {
  await open(page, SURVIVAL, "/catalogo/armas/facao?campanha=c1");
  await button(page, "Copiar e ajustar").click();
  await expect(page).toHaveURL(/\/homebrew\/armas\/entrada-h1/);
  await expect(page.getByText("Corta mato e corta gente.")).toBeVisible();

  await page.getByText("Mais detalhes").click();
  await button(page, "Partir do livro").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Besta", { exact: true }).first().click();
  await expect(dialog.getByText("Silenciosa e lenta.")).toBeVisible();
  await button(page, "Partir desta").click();
  await expect(page.getByText("Silenciosa e lenta.")).toBeVisible();
  await expect(page.getByText("Pontaria", { exact: true })).toBeVisible();
});

test("Livre: vazio convida o mestre a criar, e a Nave aparece pelo filtro", async ({ page }) => {
  await open(page, "livre", "/catalogo?campanha=c1");
  await expect(page.getByRole("heading", { name: "Nada criado ainda." })).toBeVisible();
  await expect(page.getByText("O que você criar no Homebrew aparece aqui.")).toBeVisible();
  await button(page, "Criar o primeiro").click();
  await page.getByRole("textbox", { name: "Nome" }).fill("Estrela Partida");
  await button(page, "Continuar").click();
  await button(page, "Nave").click();
  await button(page, "Continuar").click();
  await page.getByRole("textbox", { name: "O que faz" }).fill("Leva seis pessoas.");
  await button(page, "Terminar").click();
  await expect(page.getByRole("link", { name: /Estrela Partida/ })).toBeVisible();

  await page.getByRole("link", { name: "Catálogo", exact: true }).first().click();
  const reading = page.getByRole("article", { name: "Estrela Partida" });
  await expect(reading).toContainText("Leva seis pessoas.");
});

test("Livre: o filtro Tipo separa o que o mestre criou", async ({ page }) => {
  await open(page, "livre", "/catalogo?campanha=c1", {
    role: "player",
    entries: [
      written("custom", "estrela", "Estrela Partida", { type: "Nave" }),
      written("custom", "sombra", "Sombra Longa", { type: "Feitiço" }),
      written("condition", "duvida", "Dúvida", { duration: "A cena" }),
    ],
  });
  await page.getByRole("button", { name: /^Filtr/ }).click();
  await page.getByRole("button", { name: /^Nave/ }).click();
  await page.keyboard.press("Escape");
  const list = page.getByRole("list", { name: "Criações" });
  await expect(list.getByRole("link")).toHaveCount(1);
  await expect(list.getByRole("link", { name: /Estrela Partida/ })).toContainText("Nave");
});

test("Livre: apagar pelo Catálogo busca a lista de novo", async ({ page }) => {
  await open(page, "livre", "/catalogo/proprios/sombra?campanha=c1", {
    entries: [written("custom", "sombra", "Sombra Longa", { type: "Feitiço" })],
  });
  await button(page, "Apagar").click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Apagar" }).click();
  await expect(page.getByRole("link", { name: /Ponte Nova/ })).toBeVisible({ timeout: 15000 });
});

test("Livre: o jogador vê só que não há nada, e fora da campanha o endereço explica", async ({
  page,
}) => {
  await open(page, "livre", "/catalogo?campanha=c1", { role: "player" });
  await expect(page.getByRole("heading", { name: "Nada criado ainda." })).toBeVisible();
  await expect(page.getByText("O que você criar no Homebrew")).toHaveCount(0);
  await page.goto("/catalogo?sistema=livre");
  await expect(
    page.getByRole("heading", { name: "Este catálogo fica dentro da campanha" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ver as campanhas" }).click();
  await expect(page).toHaveURL(/\/campanhas$/);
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

const GIVEN = [
  {
    system: SURVIVAL,
    path: "/catalogo/armas/facao?campanha=c1",
    name: "Facão",
    lists: { weapons: [{ name: "Facão", skill: "briga", bonus: 2, damage: 2 }] },
    empty: ["weapons"],
  },
  {
    system: FANTASY,
    path: "/catalogo/armas/adaga?campanha=c1",
    name: "Adaga",
    lists: { attacks: [{ name: "Adaga", bonus: 2, damage: "1d4" }], items: [{ name: "Adaga" }] },
    empty: ["attacks", "items"],
  },
  {
    system: "livre",
    path: "/catalogo/proprios/estrela?campanha=c1",
    name: "Estrela Partida",
    lists: { items: [{ name: "Estrela Partida", rolls: [{ name: "Canhão", dice: "2d6+1" }] }] },
    empty: ["items"],
  },
];

for (const { system, path, name, lists, empty } of GIVEN) {
  test(`Pôr numa ficha grava e desfaz: ${system}`, async ({ page }) => {
    const { saves } = await open(page, system, path, {
      entries: [ship],
      sheets: [sheetOf(system, "Marta")],
    });
    await giveTo(page, "Marta");
    await expect(page.getByText(`${name} foi para a ficha de Marta.`)).toBeVisible();
    expect(saves[0]).toMatchObject({ expectedRevision: 1, data: lists });

    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect.poll(() => saves.length).toBe(2);
    expect(saves[1]?.expectedRevision).toBe(2);
    for (const key of empty) expect(saves[1]?.data[key]).toEqual([]);
  });
}

test("ferimento vai pelas condições, e repetir é recusado com o motivo", async ({ page }) => {
  const { saves, vitals } = await open(
    page,
    SURVIVAL,
    "/catalogo/ferimentos/concussao?campanha=c1",
    { sheets: [sheetOf(SURVIVAL, "Marta")] },
  );
  await giveTo(page, "Marta");
  await expect(page.getByText("Concussão foi para a ficha de Marta.")).toBeVisible();
  expect(vitals).toEqual([{ addConditions: ["Concussão"] }]);
  await giveTo(page, "Marta");
  await expect(page.getByText("Marta: Essa condição já está na ficha.")).toBeVisible();
  expect(vitals).toHaveLength(1);
  expect(saves).toEqual([]);
});

test("ficha de Zumbi mudada em outro lugar avisa e não grava", async ({ page }) => {
  const { saves } = await open(page, SURVIVAL, "/catalogo/armas/facao?campanha=c1", {
    sheets: [sheetOf(SURVIVAL, "Marta")],
    conflict: true,
  });
  await giveTo(page, "Marta");
  await expect(
    page.getByText("A ficha de Marta mudou em outro lugar. Nada foi gravado; tente de novo."),
  ).toBeVisible();
  expect(saves).toHaveLength(1);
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

test("sem ficha que sirva, o botão não aparece", async ({ page }) => {
  await open(page, SURVIVAL, "/catalogo/armas/facao?campanha=c1", {
    sheets: [sheetOf(FANTASY, "Lia")],
  });
  await expect(page.getByRole("article", { name: "Facão" })).toBeVisible();
  await expect(button(page, "Comparar")).toBeVisible();
  await expect(button(page, "Pôr numa ficha")).toHaveCount(0);
});

for (const [role, names] of [
  ["master", ["Marta", "Do jogador"]],
  ["player", ["Marta"]],
] as const) {
  test(`fichas oferecidas para ${role}`, async ({ page }) => {
    const mine = sheetOf(SURVIVAL, "Marta");
    await open(page, SURVIVAL, "/catalogo/armas/facao?campanha=c1", {
      role,
      sheets: [mine],
      ofCampaign: [mine, sheetOf(SURVIVAL, "Do jogador", { ownerId: "outra-pessoa" })],
    });
    await button(page, "Pôr numa ficha").click();
    await expect(page.getByRole("menuitem")).toHaveText([...names]);
  });
}
