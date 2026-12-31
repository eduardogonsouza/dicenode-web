import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, storeSession, tokens } from "./support";

interface Thrown {
  sides: number;
  count: number;
  mode?: string;
  modifier?: number;
}

const bookFireball = {
  id: "spell-bola-de-fogo",
  kind: "spell",
  slug: "bola-de-fogo",
  name: "Bola de Fogo",
  source: "SRD 5.2.1",
  ownerId: null,
  campaignId: null,
  data: {
    originalName: "Fireball",
    level: 3,
    school: "Evocação",
    classes: ["Feiticeiro", "Mago"],
    time: "Ação",
    range: "45 m",
    components: "V, S, M (guano de morcego e enxofre)",
    duration: "Instantânea",
    concentration: false,
    ritual: false,
    saves: ["des"],
    attack: null,
    rolls: [{ name: "Dano de fogo", dice: "8d6", higher: "1d6", ability: false }],
    text: "Um risco brilhante estoura em uma explosão de fogo.",
    higher: "O dano aumenta 1d6 para cada círculo acima do 3º.",
  },
};

const bookCleric = {
  id: "class-clerigo",
  kind: "class",
  slug: "clerigo",
  name: "Clérigo",
  source: "SRD 5.2.1",
  ownerId: null,
  campaignId: null,
  data: {
    originalName: "Cleric",
    primary: "Sabedoria",
    hitDie: 8,
    saves: ["sab", "car"],
    skills: { choose: 2, from: ["religiao", "medicina"] },
    weapons: "Simples",
    tools: "",
    armor: "Leves, médias e escudos",
    equipment: "110 po",
    spellAbility: "sab",
    pactSlots: false,
    columns: ["Canalizar Divindade"],
    table: Array.from({ length: 20 }, () => ["2"]),
    slots: Array.from({ length: 20 }, () => [4, 3, 2, 0, 0, 0, 0, 0, 0]),
    features: [
      {
        level: 2,
        name: "Canalizar Divindade",
        originalName: "Channel Divinity",
        text: "Dois efeitos.",
        uses: { reset: "long", column: "Canalizar Divindade" },
      },
      { level: 7, name: "Golpes Abençoados", originalName: "Blessed Strikes", text: "Escolha." },
    ],
    subclass: { name: "Domínio da Vida", originalName: "Life Domain", features: [] },
  },
};

async function openCleric(page: Page, data: Record<string, unknown>, die = 12) {
  const record = freeCharacter({
    system: "fantasia-5e",
    data: {
      v: 1,
      klass: "Clérigo",
      level: 5,
      bars: [{ id: "pv", name: "Pontos de vida", max: 38 }],
      vitals: { pv: 20 },
      abilities: { sab: 16, con: 14 },
      ...data,
    },
  });
  const asked: Thrown[] = [];
  await storeSession(page, tokens("fantasia"));
  await mockApi(page, {
    "GET /campaigns": ok({ campaigns: [] }),
    ...freeCharacterApi(record),
    "GET /catalog?system=fantasia-5e&kind=class": () => ({
      status: 200,
      body: { entries: [bookCleric] },
    }),
    "GET /catalog?system=fantasia-5e&kind=spell": () => ({
      status: 200,
      body: { entries: [bookFireball] },
    }),
    [`POST /characters/${record.id}/rolls`]: ({ body }) => {
      const thrown = body as Thrown;
      asked.push(thrown);
      const rolls = Array.from({ length: thrown.count }, (_, index) =>
        Math.min(thrown.sides, index === 0 ? die : 3),
      );
      const kept = thrown.mode?.startsWith("keep")
        ? Math[thrown.mode === "keep-lowest" ? "min" : "max"](...rolls)
        : rolls.reduce((sum, value) => sum + value, 0);
      return {
        status: 200,
        body: {
          id: `roll-${asked.length}`,
          characterId: record.id,
          characterName: record.name,
          campaignId: null,
          createdAt: "2026-12-15T10:00:00Z",
          label: null,
          ...thrown,
          rolls,
          total: kept + (thrown.modifier ?? 0),
        },
      };
    },
  });
  await page.goto(`/fichas/${record.id}`);
  return { record, asked };
}

for (const width of [1440, 390]) {
  test(`joga com a ficha 5E em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const phone = width < 760;
    const { record, asked } = await openCleric(page, {
      attacks: [{ id: "a", name: "Maça", bonus: 6, damage: "1d8+3", damageType: "contundente" }],
      spellAbility: "sab",
      slots: [{ max: 2, spent: 0 }],
    });
    const openPart = async (name: string) => {
      if (phone) await page.getByRole("button", { name, exact: true }).click();
      else await page.getByRole("tab", { name: new RegExp(`^${name}`) }).click();
    };

    await page.getByRole("button", { name: "Vantagem", exact: true }).click();
    await page.getByRole("button", { name: "Rolar Sabedoria" }).click();
    await expect.poll(() => asked.at(-1)).toMatchObject({ count: 2, mode: "keep-highest" });
    expect(asked[0]).toMatchObject({ sides: 20, modifier: 3 });
    await page.getByRole("button", { name: "Rolar Iniciativa" }).click();
    await expect.poll(() => asked.length).toBe(2);
    expect(asked[1]).toMatchObject({ count: 1, modifier: 0 });
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();

    await openPart("Combate");
    await page.getByRole("button", { name: "Crítico de Maça" }).click();
    await expect.poll(() => asked.at(-1)).toMatchObject({ sides: 8, count: 2, modifier: 3 });
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();

    await openPart("Magias");
    await page.getByRole("button", { name: "Gastar 1 de espaços de 1º círculo" }).last().click();
    await expect(page.getByRole("group", { name: /1º círculo: 1 de 2/ })).toBeVisible();
    await expect
      .poll(() => (record.data as { slots?: { spent: number }[] }).slots?.[0]?.spent)
      .toBe(1);

    if (phone) await openPart("Combate");
    await page.getByRole("button", { name: "Descanso longo" }).click();
    await expect.poll(() => record.data.vitals.pv).toBe(38);
    await page.getByRole("button", { name: "Desfazer" }).last().click();
    await expect.poll(() => record.data.vitals.pv).toBe(20);
    await openPart("Magias");
    await expect(page.getByRole("group", { name: /1º círculo: 1 de 2/ })).toBeVisible();
  });
}

test("o teste contra a morte só aparece caído, e a cura limpa as marcas", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { record } = await openCleric(page, { vitals: { pv: 0 } }, 1);
  const death = page.getByRole("region", { name: "Testes contra a morte" });
  await death.getByRole("button", { name: "Rolar teste contra a morte" }).click();
  await expect(death.getByRole("group", { name: "Falhas: 2 de 3" })).toBeVisible();
  await page.getByRole("button", { name: "Gastar 1 dado de vida" }).click();
  await expect(death).toHaveCount(0);
  await expect.poll(() => record.data.vitals.pv).toBe(3);
  await expect.poll(() => record.data.deathSaves).toEqual({ passed: 0, failed: 0 });
});

test("a classe do livro preenche a ficha no nível atual e o desfazer volta tudo", async ({
  page,
}) => {
  const { record } = await openCleric(page, {
    klass: "",
    abilities: { sab: 16 },
    hitDice: { size: 6, spent: 1 },
  });
  const klass = page.getByRole("textbox", { name: "Classe", exact: true });
  await page.getByRole("button", { name: "Escolher classe do livro" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("cleric");
  await dialog
    .getByRole("button", { name: /Clérigo/ })
    .first()
    .click();
  await expect(dialog.getByText("nenhum → 4 de 1º círculo")).toBeVisible();
  await dialog.getByRole("button", { name: "Usar Clérigo" }).click();

  await expect(klass).toHaveValue("Clérigo");
  await expect(page.getByRole("tab", { name: /^Características/ })).toContainText("1");
  await expect
    .poll(() => record.data)
    .toMatchObject({
      klass: "Clérigo",
      hitDice: { size: 8, spent: 1 },
      spellAbility: "sab",
      saves: { sab: true, car: true },
      features: [{ name: "Canalizar Divindade", uses: { max: 2, spent: 0, reset: "long" } }],
    });

  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(klass).toHaveValue("");
  await expect
    .poll(() => record.data)
    .toMatchObject({ klass: "", hitDice: { size: 6 }, spellAbility: null, features: [] });
});

test("acha Fireball pelo nome em inglês, põe na ficha e lança no 4º círculo", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { record, asked } = await openCleric(page, {
    klass: "Mago",
    level: 7,
    spellAbility: "int",
    slots: [
      { max: 4, spent: 0 },
      { max: 3, spent: 0 },
      { max: 3, spent: 0 },
      { max: 1, spent: 0 },
    ],
  });
  await page.getByRole("tab", { name: /^Magias/ }).click();
  await page.getByRole("button", { name: "Escolher magia do livro" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("switch", { name: "Só Mago, até 4º círculo" })).toBeChecked();
  await dialog.getByRole("searchbox").fill("fireball");
  await dialog.getByRole("button", { name: /^Bola de Fogo/ }).click();
  await dialog.getByRole("button", { name: "Pôr Bola de Fogo na ficha" }).click();
  await expect(dialog.getByRole("button", { name: "Já está na ficha" })).toBeDisabled();
  await page.keyboard.press("Escape");

  const spell = page.getByRole("article", { name: "Bola de Fogo" });
  await expect(spell.getByRole("button", { name: "Dano de fogo 8d6" })).toBeVisible();
  await spell.getByRole("button", { name: "Lançar Bola de Fogo" }).click();
  await page.getByRole("menuitem", { name: /4º círculo/ }).click();
  await expect.poll(() => asked.at(-1)).toMatchObject({ sides: 6, count: 9, mode: "sum" });
  await expect(page.getByRole("group", { name: /4º círculo: 0 de 1/ })).toBeVisible();
  await expect(spell.getByRole("button", { name: "Dano de fogo 9d6" })).toBeVisible();
  await expect
    .poll(() => (record.data as { slots?: { spent: number }[] }).slots?.map(({ spent }) => spent))
    .toEqual([0, 0, 0, 1, 0, 0, 0, 0, 0]);
});

test("o Catálogo 5E busca pelo nome em inglês e não pede o de Ordem", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith("/catalog")) asked.push(url.search);
  });
  await storeSession(page, tokens("fantasia"));
  await mockApi(page, {
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /catalog?system=fantasia-5e&kind=class": ok({ entries: [bookCleric] }),
  });
  await page.goto("/catalogo/classes?sistema=fantasia-5e&q=channel");
  await expect(page.getByRole("article", { name: "Clérigo" })).toBeVisible();
  await page.getByText("Ver os 20 níveis").click();
  await expect(page.getByText("Canalizar Divindade: 2").first()).toBeVisible();
  expect(asked.every((query) => query.includes("fantasia-5e"))).toBe(true);
});
