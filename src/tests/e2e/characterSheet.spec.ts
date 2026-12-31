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
) {
  const id = "11111111-1111-4111-8111-111111111111";
  const now = "2026-12-15T10:00:00Z";
  const record = {
    id,
    ownerId: profile.id,
    campaignId: null,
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

test("ficha sem perícia treinada abre com todas", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, false, [], {});
  const skills = page.getByRole("region", { name: "Perícias", exact: true });
  await expect(skills.getByRole("listitem")).toHaveCount(28);
});

test("o bônus do mestre abre nas perícias, vale no combate e some depois de usado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, true);
  const skills = page.getByRole("region", { name: "Perícias", exact: true });
  const attacks = page.getByRole("region", { name: "Ataques", exact: true });
  const steps = page.getByRole("button", { name: /no próximo teste/ });
  const add = skills.getByRole("button", { name: "Somar 5 no próximo teste" });
  await expect(steps).toHaveCount(0);
  await skills.getByRole("button", { name: "O mestre deu um bônus?" }).click();
  await add.click();
  await skills.getByRole("button", { name: "Tirar 5 no próximo teste" }).click();
  await add.click();
  await expect(skills.getByRole("button", { name: /^Acrobacia/ })).toContainText("+12");
  await expect(attacks.getByText("+5 no próximo teste")).toBeVisible();
  await page.getByRole("button", { name: /^Atacar ·/ }).click();
  await expect(page.locator("[data-attack-dock]")).toContainText("momento +5");
  await expect(page.getByRole("button", { name: "O mestre deu um bônus?" })).toHaveCount(2);
  await expect(steps).toHaveCount(0);
});

test("pontos ficam embaixo dos atributos e defesas no alto", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, true);
  const boxOf = async (name: string) => {
    const box = await page.getByRole("region", { name, exact: true }).boundingBox();
    if (!box) throw new Error(`${name} não apareceu`);
    return { ...box, right: box.x + box.width, bottom: box.y + box.height };
  };
  const attributes = await boxOf("Atributos");
  const vitals = await boxOf("Vitais");
  const defenses = await boxOf("Defesas");
  const skills = await boxOf("Perícias");
  const attacks = await boxOf("Ataques");
  expect(vitals.y).toBeGreaterThanOrEqual(attributes.bottom);
  expect(vitals.x).toBe(attributes.x);
  expect((await boxOf("Condições")).y).toBeGreaterThanOrEqual(vitals.bottom);
  expect(defenses.x).toBeGreaterThanOrEqual(attributes.right);
  expect(Math.abs(defenses.y - attributes.y)).toBeLessThanOrEqual(2);
  expect(skills.y).toBeGreaterThanOrEqual(defenses.bottom);
  expect(attacks.y).toBeGreaterThanOrEqual(defenses.bottom);
  expect(attacks.x).toBeGreaterThanOrEqual(skills.right);
  await page.setViewportSize({ width: 400, height: 900 });
  await expect(page.getByRole("region", { name: "Perícias", exact: true })).toHaveCount(0);
  let previousBottom = 0;
  for (const name of ["Atributos", "Vitais", "Defesas", "Condições"]) {
    const box = await boxOf(name);
    expect(box.y).toBeGreaterThanOrEqual(previousBottom);
    previousBottom = box.bottom;
  }
});

test("o botão Histórico fica no topo e não cobre a ficha ao rolar", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openSheet(page, true);
  await page.getByRole("tab", { name: /Inventário/ }).click();
  const options = page.getByRole("button", { name: "Mais ações de Mapa das ilhas" });
  await expect(options).toBeVisible();
  const history = page.getByRole("button", { name: /^Histórico/ });
  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await expect(history).toBeInViewport();
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight }));
  await expect(history).not.toBeInViewport();
  await options.click({ trial: true });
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

test("o histórico mostra o dado mantido e fecha com Escape", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openSheet(page);
  const toggle = page.getByRole("button", { name: /^Histórico/ });
  const history = page.getByRole("region", { name: "Histórico de rolagens" });
  await toggle.click();
  await expect(history).toContainText("Nenhuma rolagem ainda");
  await page.keyboard.press("Escape");
  await expect(history).toBeHidden();
  await page.getByRole("button", { name: "Rolar Agilidade" }).click();
  await toggle.click();
  await expect(history.getByRole("listitem")).toHaveCount(1);
  await expect(history.locator("[data-kept]").first()).toHaveCSS("color", "rgb(245, 245, 245)");
  await history.getByRole("button", { name: "Rolar Agilidade de novo" }).click();
  await expect(history.getByRole("listitem")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("o histórico junta o ataque e o dano da mesma jogada", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openSheet(page, true, [
    [20, 7, 9, 1],
    [1, 3, 11],
  ]);
  await page.getByRole("button", { name: /^Atacar ·/ }).click();
  await expect(page.locator("[data-attack-dock]")).toContainText("Dado natural: 20");
  await page.getByRole("button", { name: /^Histórico/ }).click();
  const plays = page.getByRole("region", { name: "Histórico de rolagens" }).getByRole("listitem");
  await expect(plays).toHaveCount(1);
  await expect(plays.locator("strong")).toHaveText("Lâmina");
  await expect(plays).toContainText("Ataque · 20 natural");
  await expect(plays).toContainText("Dano crítico");
});

test("a impressão mostra apenas a ficha com a estrela de 62 mm", async ({ page }) => {
  await openSheet(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByLabel("Nome do agente")).toBeHidden();
  const star = page.locator("[data-print-sheet] [data-point=agi]").locator("..");
  await expect(star).toBeVisible();
  expect(await star.evaluate((element) => element.getBoundingClientRect().width)).toBeCloseTo(
    (62 * 96) / 25.4,
    0,
  );
});

test.describe("Ficha por toque", () => {
  test.use({ hasTouch: true, viewport: { width: 400, height: 900 } });
  test("a rolagem com nome longo cabe acima da navegação e não cobre o fim da ficha", async ({
    page,
  }) => {
    await openSheet(page, true);
    await page.getByRole("button", { name: "Combate", exact: true }).click();
    await page.getByRole("button", { name: /^Atacar ·/ }).click();
    const dock = page.locator("[data-attack-dock]");
    await expect(dock).toBeVisible();
    await expect
      .poll(() =>
        dock.evaluate((element) => {
          const sheet = element.closest("[data-rolling]")!;
          const styles = getComputedStyle(sheet);
          const reserved =
            parseFloat(styles.paddingBottom) - parseFloat(getComputedStyle(element).bottom);
          return element.scrollWidth <= element.clientWidth && reserved >= element.clientHeight;
        }),
      )
      .toBe(true);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(() =>
        dock.evaluate(
          (element) =>
            element.getBoundingClientRect().top >=
            document.querySelector("fieldset")!.getBoundingClientRect().bottom,
        ),
      )
      .toBe(true);
  });
  test("os controles cabem nas linhas e as seções abrem no menu Mais", async ({ page }) => {
    await openSheet(page);
    const buttons = page.getByRole("button", { name: "Definir máximo" });
    await expect(buttons).toHaveCount(3);
    expect(
      await buttons.evaluateAll((items) =>
        items.every((item) => item.clientHeight <= item.parentElement!.clientHeight),
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Mais", exact: true }).click();
    const summary = page.locator("summary").filter({ hasText: "Descrição" });
    await summary.click();
    await expect(summary.locator("svg").last()).toHaveCSS("rotate", "180deg");
  });
  test("no celular o Histórico fica no topo e abre a janela Rolagens presa embaixo", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openSheet(page, true, [
      [20, 7, 9, 1],
      [1, 3, 11],
    ]);
    const back = page.getByRole("link", { name: "Agentes" }).first();
    const history = page.getByRole("button", { name: /^Histórico/ });
    const more = page.getByRole("button", { name: "Mais ações", exact: true });
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      const boxes = await Promise.all([back, history, more].map((item) => item.boundingBox()));
      expect(boxes.map((box) => box?.height)).toEqual([44, 44, 44]);
      expect(new Set(boxes.map((box) => box?.y)).size).toBe(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Mais", exact: true }).click();
    await expect(page.locator("summary").filter({ hasText: "Descrição" })).toBeVisible();
    await expect(page.locator("summary").filter({ hasText: "Rolagens" })).toHaveCount(0);
    await page.getByRole("button", { name: "Combate", exact: true }).click();
    await page.getByRole("button", { name: /^Atacar ·/ }).click();
    await expect(page.locator("[data-attack-dock]")).toContainText("Dado natural: 20");
    await history.click();
    const dialog = page.getByRole("dialog", { name: "Rolagens" });
    const plays = dialog.getByRole("listitem");
    await expect(plays).toHaveCount(1);
    await expect(plays).toContainText("Ataque");
    await expect(plays).toContainText("Dano crítico");
    await expect
      .poll(async () => {
        const box = await dialog.boundingBox();
        return box && [box.x, box.width, box.y + box.height];
      })
      .toEqual([0, 390, 844]);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(history).toBeFocused();
  });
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

test("habilidades preservam a foto e as ações, sempre abertas", async ({ page }) => {
  await openSheet(page, true);
  await page.getByRole("tab", { name: /Habilidades/ }).click();
  const entry = page.getByRole("article", { name: investigation });
  const image = entry.getByRole("button", { name: /Ver a imagem/ });
  await expect(image.locator("img")).toHaveCSS("width", "132px");
  await image.click();
  const dialog = page.getByRole("dialog", { name: investigation });
  await expect(dialog.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await entry.getByRole("button", { name: /^Mais ações/ }).click();
  await page.getByRole("menuitem", { name: "Editar" }).click();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(image).toBeVisible();
  await page.getByRole("button", { name: "Poder do livro" }).click();
  await expect(page.getByRole("dialog", { name: "Poder do livro" })).toBeVisible();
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

test("habilidades separam o que se usa do que sempre vale, na unidade da ficha", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, true, [], undefined, {
    klass: { id: "ocultista", label: "Ocultista" },
    progression: { nex: 15 },
    resource: "pd",
    vitals: { pv: 20, pe: 9, san: 9, pd: 5 },
  });
  await page.getByRole("tab", { name: /Habilidades/ }).click();
  const abilities = page.getByRole("region", { name: "Habilidades", exact: true });
  await expect(abilities.getByText("5 PD para gastar")).toBeVisible();
  const using = abilities.getByRole("region", { name: "Para usar" });
  const always = abilities.getByRole("region", { name: "Sempre valendo" });
  const memory = using.getByRole("article", { name: investigation });
  await expect(memory.getByText("2 PD", { exact: true }).last()).toBeVisible();
  await expect(memory.getByRole("button", { name: "Usar" })).toBeVisible();
  const variable = using.getByRole("article", { name: "Escolhido pelo Outro Lado" });
  await expect(variable).toContainText("PD variável");
  await variable.getByRole("button", { name: "Subir quanto gastar, em PD" }).click();
  await variable.getByRole("button", { name: "Usar" }).click();
  await expect(abilities.getByText("3 PD para gastar")).toBeVisible();
  await memory.getByRole("button", { name: "Usar" }).click();
  await expect(abilities.getByText("1 PD para gastar")).toBeVisible();
  await expect(memory.getByText("Falta 1 PD")).toBeVisible();
  await expect(always.getByRole("article", { name: "Sentir a membrana" })).toBeVisible();
  await expect(abilities).not.toContainText(/\bPE\b/);
  const top = async (name: RegExp) =>
    (await abilities.getByRole("button", { name }).boundingBox())?.y ?? Infinity;
  const groupTop = (await using.boundingBox())?.y ?? 0;
  expect(await top(/^Subir para NEX 20%/)).toBeLessThan(groupTop);
  expect(await top(/^Escolher trilha/)).toBeLessThan(groupTop);
});

test("inventário conta a munição e veste a proteção sem abrir o item", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  const item = { slots: 1, quantity: 1, category: "0" };
  await openSheet(page, true, [], undefined, {
    inventory: {
      prestige: 0,
      credit: 0,
      items: [
        { ...item, uid: "arma", kind: "arma", name: "Revólver" },
        { ...item, uid: "colete", kind: "protecao", name: "Colete", defense: 5 },
        { ...item, uid: "balas", kind: "municao", name: "Balas curtas" },
      ],
    },
  });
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
});

test("ataque mostra as três rolagens e guarda detalhe, editar e remover no menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, true);
  const attacks = page.getByRole("region", { name: "Ataques", exact: true });
  const attack = attacks.getByRole("article").first();
  const pick = async (name: string) => {
    await attack.getByRole("button", { name: /^Mais ações/ }).click();
    await page.getByRole("menuitem", { name }).click();
  };
  await expect(attack.getByRole("button", { name: /^(Teste|Atacar|Extra)/ })).toHaveCount(3);
  await expect(attack.locator("dl")).toHaveCount(0);
  await pick("Ver detalhes");
  await expect(attack.getByText("Crítico", { exact: true })).toBeVisible();
  await pick("Editar");
  await expect(attacks.getByRole("button", { name: "Criar ataque" })).toHaveCount(0);
  await attacks.getByRole("button", { name: "Cancelar" }).click();
  await attacks.getByRole("button", { name: "Arma do livro" }).click();
  await expect(page.getByRole("dialog", { name: "Arma do livro" })).toBeVisible();
  await page.keyboard.press("Escape");
  await pick("Remover");
  await expect(attacks.getByText(/Nenhum ataque anotado/)).toBeVisible();
});

for (const width of [360, 1600]) {
  test(`margem de crítico usa o dado natural em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openSheet(page, true, [
      [2, 7, 9, 1],
      [1, 3, 11],
      [18, 5, 3, 2],
      [2, 11, 4, 7, 10, 2, 8, 6, 5, 12, 8, 9],
    ]);
    if (width < 768) await page.getByRole("button", { name: "Combate", exact: true }).click();
    const attack = page.getByRole("button", { name: /^Atacar ·/ });
    const dock = page.locator("[data-attack-dock]");
    await attack.click();
    await expect(dock).toContainText("Dado natural: 9");
    await expect(dock).toContainText("Margem de crítico: 14+");
    await expect(dock).toContainText("Dano · 3d12+4");
    await expect(dock.locator("[data-critical]")).toHaveCount(0);
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();
    await attack.click();
    await expect(dock.locator("[data-critical]")).toHaveText("18");
    await expect(dock).toContainText("Crítico ×4");
    await expect(dock).toContainText("Dano crítico · 3d12 → 12d12+4");
    await expect(dock.locator("p strong")).toHaveText(["28", "88"]);
    await expect
      .poll(() =>
        dock.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.firstElementChild!.scrollHeight <= el.firstElementChild!.clientHeight,
        ),
      )
      .toBe(true);
  });
}

test.describe("o ataque aproveita o teste já rolado", () => {
  const dice = [
    [2, 7, 9, 1],
    [1, 3, 11],
    [1, 3, 11],
  ];
  const buttons = (page: Page) => ({
    test: page.getByRole("button", { name: /^Teste .* de Lâmina/ }),
    extra: page.getByRole("button", { name: /^Extra .* de Lâmina/ }),
    attack: page.getByRole("button", { name: /^Atacar ·/ }),
    dock: page.locator("[data-attack-dock]"),
  });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await openSheet(page, true, structuredClone(dice));
  });

  test("mesmo depois de fechar o resultado", async ({ page }) => {
    const { test: roll, attack, dock } = buttons(page);
    await roll.click();
    await expect(dock).toContainText("Lâmina");
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();
    await expect(attack).toContainText("teste 19");
    await attack.click();
    await expect(dock).toContainText("Dado natural: 9");
    await expect(attack).not.toContainText("teste 19");
  });

  test("mesmo clicando antes de o servidor responder", async ({ page }) => {
    const { test: roll, attack, dock } = buttons(page);
    const sent: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().endsWith("/rolls")) {
        sent.push(request.postDataJSON().label);
      }
    });
    await roll.evaluate(async (element: HTMLButtonElement) => {
      element.click();
      await new Promise((resolve) => setTimeout(resolve));
      element
        .closest("article")
        ?.querySelector<HTMLButtonElement>("[aria-label^='Atacar']")
        ?.click();
    });
    await expect(dock).toContainText("Dado natural: 9");
    await expect(attack).not.toContainText("teste 19");
    expect(sent.filter((label) => label.startsWith("Teste"))).toHaveLength(1);
  });

  test("mesmo com outra rolagem no meio", async ({ page }) => {
    const { test: roll, extra, attack, dock } = buttons(page);
    await roll.click();
    await expect(dock).toContainText("Lâmina · Luta");
    await extra.click();
    await expect(dock).toContainText("Extra");
    await attack.click();
    await expect(dock).toContainText("Dado natural: 9");
  });

  test("e soma nele o bônus que chegou depois", async ({ page }) => {
    const { test: roll, attack, dock } = buttons(page);
    await roll.click();
    await expect(dock).toContainText("Lâmina · Luta");
    const skills = page.getByRole("region", { name: "Perícias", exact: true });
    await skills.getByRole("button", { name: "O mestre deu um bônus?" }).click();
    await skills.getByRole("button", { name: "Somar 5 no próximo teste" }).click();
    await attack.click();
    await expect(dock).toContainText("Dado natural: 9");
    await expect(dock.locator("p strong").first()).toHaveText("24");
  });
});

for (const width of [390, 768, 1440]) {
  test(`habilidade gasta PD e muda a arma escolhida em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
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
      const tab = page.getByRole("tab", { name: new RegExp(name) });
      await (width < 761 ? page.getByRole("button", { name, exact: true }) : tab).click();
    };
    await open("Habilidades");
    const abilities = page.getByRole("region", { name: "Habilidades", exact: true });
    const command = abilities.getByRole("article", { name: "Voz de comando" });
    await command.getByRole("button", { name: "Subir quanto gastar, em PD" }).click();
    await expect(command.getByText("1 PD por aliado").last()).toBeVisible();
    await command.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await abilities
      .getByRole("article", { name: "Corte letal" })
      .getByRole("button", { name: "Usar" })
      .click();
    const form = abilities.getByRole("form", { name: "Usar Corte letal" });
    await expect(form.locator("input, select")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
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
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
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
}

test("combate e rituais abrem e fecham os resultados sem trocar de aba", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, true);
  const result = page.locator("[data-attack-dock]");
  const close = page.getByRole("button", { name: "Fechar a rolagem" });
  await page.getByRole("button", { name: /^Atacar ·/ }).click();
  await expect(result).toContainText("Faísca de aurora");
  await expect(result).toHaveCSS("bottom", "0px");
  for (const name of ["Recolher o menu", "Abrir o menu"]) {
    const toggle = page.getByRole("button", { name });
    await expect
      .poll(() =>
        result.evaluate((dock) => {
          const menu = document.querySelector("header:has(a[href='/campanhas'])")!;
          const rows = dock.firstElementChild!;
          return (
            dock.getBoundingClientRect().left >= menu.getBoundingClientRect().right &&
            rows.scrollHeight <= rows.clientHeight
          );
        }),
      )
      .toBe(true);
    await toggle.click();
  }
  await close.click();
  await expect(result).toBeHidden();
  await page.getByRole("tab", { name: /Rituais/ }).click();
  const ritual = page.getByRole("article", { name: /Eco das memórias/ });
  await expect(
    ritual.getByRole("list", { name: "Versões do ritual" }).getByRole("listitem"),
  ).toHaveCount(2);
  await ritual.getByRole("button", { name: /^Mais ações/ }).click();
  await page.getByRole("menuitem", { name: "Rolar 4d6 (Verdadeiro)" }).click();
  await expect(result).toContainText("Verdadeiro");
  await close.click();
  await expect(result).toBeHidden();
  await page.getByRole("button", { name: "Ritual do livro" }).click();
  await expect(page.getByRole("dialog", { name: "Ritual do livro" })).toBeVisible();
});

test("inventário mostra sobrecarga, uso, melhorias e limites da patente", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 900 });
  await openSheet(page, true);
  await page.getByRole("button", { name: "Mais", exact: true }).click();
  await page.locator("summary").filter({ hasText: "Inventário" }).click();
  const inventory = page.getByRole("region", { name: "Inventário", exact: true });
  await expect(inventory.getByText("sobrecarregado")).toBeVisible();
  const wear = inventory.getByRole("button", { name: /^Equipa/ });
  await expect(wear).toHaveText("Equipar");
  await wear.click();
  await expect(wear).toHaveText("Equipado");
  const entry = inventory.getByRole("listitem").filter({ hasText: "Diário das" }).first();
  await entry.getByRole("button", { name: /^Diário das/ }).click();
  await expect(entry.getByText("Protege as páginas da chuva.")).toBeVisible();
  await expect(entry.getByRole("button", { name: "Pôr melhoria" })).toBeVisible();
  await entry.getByRole("button", { name: /^Mais ações/ }).click();
  await page.getByRole("menuitem", { name: "Editar" }).click();
  await inventory.getByText("Mais detalhes", { exact: true }).click();
  await inventory.getByRole("button", { name: "Melhoria em branco" }).click();
  await inventory.getByLabel("Nome da melhoria 2").fill("Índice remissivo");
  await inventory.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(entry).toContainText("Índice remissivo");
  await inventory.getByRole("button", { name: /Patente:/ }).click();
  await expect(inventory.locator("td[data-over]")).toHaveText("3");
  await inventory.getByRole("button", { name: "Pronto" }).click();
  await expect(wear).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(400);
});

test("o editor de itens respeita limites, aceita texto e descarta mudanças ao cancelar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openSheet(page, true);
  await page.getByRole("tab", { name: /Inventário/ }).click();
  const inventory = page.getByRole("region", { name: "Inventário", exact: true });
  const edit = async () => {
    await inventory.getByRole("button", { name: /^Mais ações de Diário/ }).click();
    await page.getByRole("menuitem", { name: "Editar" }).click();
  };
  await edit();
  const quantity = inventory.getByLabel("Quantidade", { exact: true });
  await quantity.press("ArrowDown");
  await expect(quantity).toHaveValue("1");
  await expect(inventory.getByRole("button", { name: "Baixar quantidade" })).toBeDisabled();
  await inventory.getByRole("button", { name: "Subir quantidade" }).click();
  await expect(quantity).toHaveValue("2");
  await inventory.getByText("Mais detalhes", { exact: true }).click();
  const editor = inventory.locator('[contenteditable="true"]').first();
  await editor.click();
  await page.keyboard.insertText("Nova pista");
  await expect(editor).toContainText("Nova pista");
  await inventory.getByRole("button", { name: "Remover", exact: true }).click();
  await expect(inventory.getByRole("button", { name: "Pôr imagem" })).toBeVisible();
  await inventory.getByRole("button", { name: "Cancelar", exact: true }).click();
  await edit();
  await inventory.getByText("Mais detalhes", { exact: true }).click();
  await expect(editor).toContainText("Anotações de campo");
  await expect(editor).not.toContainText("Nova pista");
  await expect(inventory.getByRole("button", { name: "Trocar imagem" })).toBeVisible();
});
