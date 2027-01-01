import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { pngOf } from "./table";

const investigation = "Memórias de uma noite de investigação muito longa";
const condition = {
  id: "fatigue",
  slug: "fadiga",
  name: "Fadiga",
  kind: "condition",
  source: "livro",
  ownerId: null,
  campaignId: null,
  data: { group: "fisica", description: "O agente precisa de descanso." },
};
const power = {
  id: "memorias",
  label: investigation,
  description: "Durante uma investigação, gaste 2 PE para lembrar um detalhe importante.",
  imageAssetId: "portrait",
};

const rank = {
  id: "rank",
  name: "Recruta",
  kind: "patente",
  slug: "recruta",
  ownerId: null,
  campaignId: null,
  source: "livro",
  data: {
    order: 1,
    minPrestige: 0,
    creditLimit: "baixo",
    itemLimits: { I: 1, II: 1, III: 0, IV: 0 },
  },
};
const campaignLantern = {
  id: "lanterna",
  name: "Lanterna do farol",
  kind: "item",
  slug: "lanterna-do-farol",
  ownerId: profile.id,
  campaignId: "c1",
  source: "homebrew",
  data: { itemKind: "geral", slots: 1, category: "0", description: "Acende sem pilha." },
};
const occultist = {
  id: "occultist",
  name: "Ocultista",
  kind: "class",
  slug: "ocultista",
  ownerId: null,
  campaignId: null,
  source: "livro",
  data: {
    progression: "nex",
    pv: { base: 12, perNex: 2, attribute: "vig" },
    pe: { base: 4, perNex: 4, attribute: "pre" },
    san: { base: 20, perNex: 5, attribute: null },
    abilities: [
      {
        name: "Escolhido pelo Outro Lado",
        description: "Pode gastar PE para conjurar rituais de 1º círculo.",
      },
      { name: "Sentir a membrana", description: "Percebe o Outro Lado sem gastar nada." },
    ],
    nexTable: [
      { nex_percentual: 5, habilidades: ["Escolhido pelo Outro Lado", "Sentir a membrana"] },
      { nex_percentual: 10, habilidades: ["Habilidade de trilha"] },
      { nex_percentual: 15, habilidades: ["Poder de ocultista"] },
      { nex_percentual: 30, habilidades: ["Poder de ocultista"] },
    ],
  },
};
const tabData = {
  attacks: [
    {
      id: "aura",
      name: `Faísca de aurora ${"eco".repeat(30)}`,
      damage: "2d6",
      bonus: 3,
      notes: "Uma luz desenha um círculo no mapa.",
      extraDamage: "1d4",
      imageAssetId: "portrait",
    },
  ],
  rituals: [
    {
      id: "eco",
      label: "Eco das memórias de uma cidade submersa",
      description:
        "Uma lembrança retorna por 2 PE. Faça um teste de DT 15.\nDiscente (+2 PE): a lembrança dura 2d6 rodadas.\nVerdadeiro (+5 PE): todos veem o reflexo.",
      circle: 2,
      execution: "Padrão",
      range: "Curto",
      duration: "Cena",
      dice: "2d6",
      diceDiscente: "3d6",
      diceTrue: "4d6",
      imageAssetId: "token",
    },
  ],
  inventory: {
    prestige: 10,
    credit: 5,
    items: [
      {
        uid: "diario",
        kind: "geral",
        name: "Diário das expedições ao arquipélago das estrelas",
        slots: 12,
        quantity: 2,
        category: "1",
        notes: "Anotações de campo e uma lista de pistas.",
        imageAssetId: "portrait",
        upgrades: [{ name: "Capa de tecido azul", description: "Protege as páginas da chuva." }],
      },
      {
        uid: "mapa",
        name: "Mapa das ilhas",
        slots: 1,
        quantity: 1,
        category: "1",
        kind: "geral",
        imageAssetId: "token",
      },
    ],
  },
};

async function openSheet(
  page: Page,
  populated = false,
  dice: number[][] = [],
  skills: Record<string, { trained: number; other: number }> = {
    acrobacia: { trained: 5, other: 2 },
    adestramento: { trained: 0, other: 3 },
  },
  overrides: Record<string, unknown> = {},
  homebrew: Record<string, unknown>[] = [],
) {
  const id = "11111111-1111-4111-8111-111111111111";
  const now = "2026-12-15T10:00:00Z";
  const record = {
    id,
    ownerId: profile.id,
    campaignId: homebrew.length ? "c1" : null,
    name: "Helena de Albuquerque e Vasconcelos",
    playerName: "Rafael de Oliveira",
    system: "ordem",
    imageAssetId: "portrait",
    revision: 1,
    vitalsRevision: 0,
    data: {
      attributes: { agi: 3, for: 2, int: 1, pre: 2, vig: 1 },
      skills,
      tokenAssetId: "token",
      ...(populated ? tabData : {}),
      ...(dice.length
        ? {
            attributes: { agi: 3, for: 4, int: 1, pre: 2, vig: 1 },
            attacks: [
              {
                ...tabData.attacks[0],
                name: "Lâmina",
                skill: "luta",
                bonus: 10,
                damage: "3d12+4",
                critical: 14,
                multiplier: 4,
              },
            ],
          }
        : {}),
      conditions: [] as string[],
      powers: populated ? [power] : [],
      defenses: { resistances: populated ? [{ type: "Energia", value: 5 }] : [] },
      vitals: { pv: 0, pe: 0, san: 0, pd: 0 },
      ...overrides,
    },
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  const images = [
    ["portrait", 240, 760],
    ["token", 860, 250],
  ] as const;
  const assets = await Promise.all(
    images.map(async ([key, w, h]) => {
      const png = await pngOf(
        page,
        '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect width="100%" height="100%" fill="#4d6682"/><circle cx="50%" cy="50%" r="90" fill="#f8bf7c"/></svg>',
        w,
        h,
      );
      return {
        id: key,
        contentType: "image/png",
        sizeBytes: png.length,
        url: "data:image/png;base64," + png.toString("base64"),
      };
    }),
  );
  const rolls: Record<string, unknown>[] = [];
  await storeSession(page, tokens("sheet"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /catalog": ok({ entries: populated ? [condition, rank, occultist] : [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [condition, rank, occultist, ...homebrew] }),
    [`GET /characters/${id}`]: ok(record),
    [`GET /characters/${id}/rolls`]: ok({ rolls }),
    [`POST /characters/${id}/rolls`]: ({ body }) => {
      const {
        sides,
        mode = "sum",
        count = 1,
        modifier = 0,
        label = null,
      } = body as {
        sides: number;
        mode?: string;
        count?: number;
        modifier?: number;
        label?: string;
      };
      const values = dice.shift() ?? Array(count).fill(2);
      const base =
        mode === "sum"
          ? values.reduce((a, b) => a + b, 0)
          : mode === "keep-lowest"
            ? Math.min(...values)
            : Math.max(...values);
      const roll = {
        id: `roll-${rolls.length}`,
        characterId: id,
        characterName: record.name,
        campaignId: null,
        createdAt: now,
        sides,
        mode,
        modifier,
        label,
        rolls: values,
        total: base + modifier,
      };
      rolls.unshift(roll);
      return { status: 200, body: roll };
    },
    [`PATCH /characters/${id}/vitals`]: ({ body }) => {
      const {
        addConditions = [],
        removeConditions = [],
        pe = 0,
        pd = 0,
      } = body as {
        addConditions?: string[];
        removeConditions?: string[];
        pe?: number;
        pd?: number;
      };
      record.data.vitals.pe += pe;
      record.data.vitals.pd += pd;
      record.data.conditions = [...record.data.conditions, ...addConditions].filter(
        (key) => !removeConditions.includes(key),
      );
      record.vitalsRevision += 1;
      return { status: 200, body: record };
    },
    [`PUT /characters/${id}/data`]: ({ body }) => {
      const { vitals, conditions } = record.data;
      record.data = { ...(body as { data: typeof record.data }).data, vitals, conditions };
      record.revision += 1;
      return { status: 200, body: record };
    },
    "POST /assets/sign": ok({ assets, expiresInSeconds: 3600 }),
  });
  await page.goto("/fichas/" + id);
  await expect(page.getByLabel("Nome do agente")).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

test("cabeçalho, atributos e perícias da ficha se adaptam à largura", async ({ page }) => {
  await openSheet(page);
  for (const width of [1600, 1366, 1150, 400]) {
    await page.setViewportSize({ width, height: 900 });
    const portrait = page.getByRole("button", { name: "Opções do retrato" });
    await expect(portrait).toHaveCSS("width", width === 400 ? "60px" : "88px");
    await expect(portrait.locator("img")).toHaveCSS("object-fit", "cover");
    await portrait.click();
    await expect(page.getByRole("menuitem", { name: /Trocar retrato/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("tab", { name: "Token", exact: true }).click();
    const token = page.getByRole("button", { name: "Opções do token" });
    await expect(token).toHaveCSS("border-radius", "50%");
    await token.click();
    await expect(page.getByRole("menuitem", { name: /Remover token/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("tab", { name: "Retrato", exact: true }).click();
    const attributes = page.getByRole("region", { name: "Atributos", exact: true });
    await attributes.getByRole("button", { name: "Editar" }).click();
    await expect(attributes.getByLabel("Agilidade")).toHaveValue("3");
    await attributes.getByRole("button", { name: "Pronto" }).click();
    if (width === 400) await page.getByRole("button", { name: "Perícias", exact: true }).click();
    const skills = page.getByRole("region", { name: "Perícias", exact: true });
    await expect(skills).toBeVisible();
    await expect(skills.getByRole("listitem")).toHaveCount(1);
    await expect(skills.getByRole("button", { name: /^Acrobacia/ })).toContainText("+7");
    await expect(skills.getByRole("combobox")).toHaveCount(0);
    const search = skills.getByLabel("Procurar perícia");
    await search.fill("adestramento");
    await expect(skills.getByRole("button", { name: /^Adestramento/ })).toBeVisible();
    await search.fill("");
    await skills.getByRole("button", { name: "Todas", exact: true }).click();
    await expect(skills.getByRole("listitem")).toHaveCount(28);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
    await skills.getByRole("button", { name: "Editar" }).click();
    await expect(skills.locator("tbody tr")).toHaveCount(28);
    expect(
      await skills
        .locator("tbody tr")
        .evaluateAll((rows) =>
          rows.every((row) =>
            Array.from(row.querySelectorAll("td, th")).every(
              (cell) => cell.scrollWidth <= cell.clientWidth + 1,
            ),
          ),
        ),
    ).toBe(true);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
    await skills.getByRole("button", { name: "Pronto" }).click();
    await skills.getByRole("button", { name: "Treinadas", exact: true }).click();
    await expect(skills.getByRole("listitem")).toHaveCount(1);
    await page.evaluate(() => window.scrollTo(0, 0));
  }
});

test("a impressão quebra nomes longos e mantém frente e verso em A4", async ({ page }) => {
  await openSheet(page, true);
  await page.emulateMedia({ media: "print" });
  const sheet = page.locator("[data-print-sheet]");
  await expect(sheet).toBeVisible();
  for (const width of [718, 400]) {
    await page.setViewportSize({ width, height: 1047 });
    await expect.poll(() => sheet.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  }
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
});

test("a ficha permite escolher e retirar condições e anotar resistências", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 900 });
  await openSheet(page, true);
  const conditions = page.getByRole("region", { name: "Condições", exact: true });
  await conditions.getByRole("button", { name: "Pôr condição" }).click();
  const drawer = page.getByRole("dialog", { name: "Condições" });
  const search = drawer.getByLabel("Procurar no catálogo");
  await search.fill("ausente");
  await expect(drawer.getByText("Nada com esse nome aqui.")).toBeVisible();
  await search.fill("Fadiga");
  await drawer.getByRole("button", { name: "Pôr Fadiga" }).click();
  const entry = conditions.getByRole("article", { name: "Fadiga" });
  await expect(entry.getByText("O agente precisa de descanso.")).toBeVisible();
  await entry.getByRole("button", { name: "Mais ações de Fadiga" }).click();
  await page.getByRole("menuitem", { name: "Remover" }).click();
  await expect(conditions.getByText("Nenhuma condição.")).toBeVisible();
  const defenses = page.getByRole("region", { name: "Defesas", exact: true });
  await expect(defenses.locator("dd").first()).toHaveText("13");
  await expect(defenses.getByText(/^Por turno: \d+\sdo NEX\s5%$/)).toBeVisible();
  await defenses.getByRole("button", { name: "Anotar resistência" }).click();
  await defenses.getByRole("button", { name: "Salvar" }).click();
  const remove = defenses.getByRole("button", { name: "Remover resistência a Dano", exact: true });
  await remove.click();
  await expect(remove).toHaveCount(0);
  await expect(defenses.getByText("Energia", { exact: true })).toBeVisible();
});

test("ritual mostra tudo aberto, desconta ao conjurar e avisa quando falta", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, true, [], undefined, { vitals: { pv: 20, pe: 3, san: 20, pd: 0 } });
  await page.getByRole("tab", { name: /Rituais/ }).click();
  const rituals = page.getByRole("region", { name: "Rituais", exact: true });
  const ritual = rituals.getByRole("article", { name: /Eco das memórias/ });
  await expect(rituals.getByText("3 PE para gastar")).toBeVisible();
  for (const fact of ["Execução", "Alcance", "Duração"]) {
    await expect(ritual.getByText(fact, { exact: true })).toBeVisible();
  }
  await expect(ritual.getByText("Resistência", { exact: true })).toHaveCount(0);
  await expect(ritual.getByText("3 PE", { exact: true })).toHaveCount(1);
  await expect(ritual.getByText("DT do ritual", { exact: true })).toBeVisible();
  await expect(rituals.getByText(/Ocultismo/)).toHaveCount(0);
  await ritual.getByRole("button", { name: "Ler tudo" }).click();
  await expect(ritual.getByText("todos veem o reflexo")).toBeInViewport();
  await ritual.getByRole("button", { name: "Ler menos" }).click();
  await ritual.getByRole("button", { name: /^Mais ações/ }).click();
  await expect(page.getByRole("menuitem", { name: "Editar" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Remover" })).toBeVisible();
  await page.keyboard.press("Escape");
  await ritual.getByRole("button", { name: "Conjurar" }).click();
  await rituals.getByRole("button", { name: /Normal por 3 PE/ }).click();
  await expect(ritual.getByText("Faltam 3 PE")).toBeVisible();
  await expect(ritual.getByRole("button", { name: "Conjurar" })).toHaveCount(0);
});

test("inventário conta a munição e veste a proteção sem abrir o item", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  const item = { slots: 1, quantity: 1, category: "0" };
  const items = [
    { ...item, uid: "arma", kind: "arma", name: "Revólver" },
    { ...item, uid: "colete", kind: "protecao", name: "Colete", defense: 5 },
    { ...item, uid: "balas", kind: "municao", name: "Balas curtas" },
  ];
  await openSheet(page, true, [], undefined, { inventory: { prestige: 0, credit: 0, items } }, [
    campaignLantern,
  ]);
  const openInventory = () => page.getByRole("tab", { name: /Inventário/ }).click();
  await openInventory();
  const inventory = page.getByRole("region", { name: "Inventário", exact: true });
  const row = (name: string) => inventory.getByRole("listitem").filter({ hasText: name });
  await expect(row("Revólver").getByRole("button", { name: /Equipa/ })).toHaveCount(0);
  const defense = page.getByRole("region", { name: "Defesas", exact: true }).locator("dd").first();
  await expect(defense).toHaveText("13");
  await row("Colete").getByRole("button", { name: "Equipar" }).click();
  await expect(row("Colete").getByRole("button", { name: "Equipado" })).toBeVisible();
  await expect(defense).toHaveText("18");
  await row("Balas curtas").getByRole("button", { name: "Gastar um" }).click();
  await expect(row("Balas curtas").getByRole("button", { name: "Gastar um" })).toBeDisabled();
  await expect(page.getByText("Salvo na conta")).toBeVisible();
  await page.waitForResponse((response) => response.request().method() === "PUT");
  await page.reload();
  await openInventory();
  const count = row("Balas curtas").getByRole("status");
  await expect(count).toHaveText("0");
  await row("Balas curtas").getByRole("button", { name: "Pôr mais um" }).click();
  await expect(count).toHaveText("1");
  await inventory.getByRole("button", { name: "Item do livro" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Pegar Lanterna do farol" }).click();
  await expect(row("Lanterna do farol")).toBeVisible();
});
test(`habilidade gasta PD e muda a arma escolhida no celular`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const weapon = { bonus: 0, damage: "1d8", critical: 20, multiplier: 2, skill: "luta" };
  await openSheet(page, true, [], undefined, {
    resource: "pd",
    vitals: { pv: 20, pe: 0, san: 0, pd: 5 },
    attacks: [
      { ...weapon, id: "faca", name: "Faca" },
      { ...weapon, id: "taco", name: "Taco" },
    ],
    powers: [
      {
        id: "letal",
        label: "Corte letal",
        description: "Com uma ação de movimento e 2 PE, recebe +2 na margem de ameaça da arma.",
      },
      {
        id: "mira",
        label: "Mira fatal",
        description: "Pode gastar 1 PE para +1 na margem de ameaça do próximo ataque.",
      },
      {
        id: "vigia",
        label: "Voz de comando",
        description: "Com uma ação padrão e 1 PE por aliado, dá a cada um uma ação de movimento.",
      },
    ],
  });
  const open = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).click();
  };
  await open("Habilidades");
  const abilities = page.getByRole("region", { name: "Habilidades", exact: true });
  const command = abilities.getByRole("article", { name: "Voz de comando" });
  await command.getByRole("button", { name: "Subir quanto gastar, em PD" }).click();
  await expect(command.getByText("1 PD por aliado").last()).toBeVisible();
  await command.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await abilities
    .getByRole("article", { name: "Corte letal" })
    .getByRole("button", { name: "Usar" })
    .click();
  const form = abilities.getByRole("form", { name: "Usar Corte letal" });
  await expect(form.locator("input, select")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const sheetSaved = page.waitForResponse(
    (response) => response.request().method() === "PUT" && response.url().endsWith("/data"),
  );
  await form
    .getByRole("button", { name: "Usar Corte letal em Taco: Crítico de 20/x2 para 18/x2" })
    .click();
  await expect(abilities.getByText("3 PD para gastar")).toBeVisible();
  await expect(page.getByText("Corte letal: −2 PD. Taco com margem +2.")).toBeVisible();
  await sheetSaved;
  await page.waitForTimeout(500);
  await expect(abilities.getByText("3 PD para gastar")).toBeVisible();
  await open("Combate");
  const bat = page.getByRole("article", { name: "Taco" });
  await expect(bat.getByText("Corte letal: margem +2")).toBeVisible();
  await expect(bat.getByRole("button", { name: /^Atacar/ })).toContainText("18/x2");
  await expect(
    page.getByRole("article", { name: "Faca" }).getByRole("button", { name: /^Atacar/ }),
  ).not.toContainText("18/");
  await bat.getByRole("button", { name: /^Teste/ }).click();
  await expect(bat.getByRole("button", { name: /^Atacar/ })).toContainText("teste 2");
  await bat.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await open("Habilidades");
  await abilities
    .getByRole("article", { name: "Mira fatal" })
    .getByRole("button", { name: "Usar" })
    .click();
  await abilities.getByRole("button", { name: /^Usar Mira fatal em Taco/ }).click();
  await open("Combate");
  await expect(bat.getByText("Mira fatal: margem +1 no próximo ataque")).toBeVisible();
  await expect(bat.getByRole("button", { name: /^Atacar/ })).toContainText(
    "teste 2 · crítico 17/x2",
  );
  await bat.getByRole("button", { name: /^Atacar/ }).click();
  await expect(bat.getByText("Mira fatal")).toHaveCount(0);
  await expect(bat.getByRole("button", { name: /^Atacar/ })).toContainText("18/x2");
  await bat.getByRole("button", { name: "Tirar Corte letal" }).click();
  await expect(bat.getByRole("button", { name: /^Atacar/ })).not.toContainText("18/");
});
