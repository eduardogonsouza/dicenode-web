import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, storeSession, tokens } from "./support";

interface Thrown {
  sides: number;
  count: number;
  mode?: string;
  modifier?: number;
  label?: string;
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

const bookPoisoned = {
  id: "condition-envenenado",
  kind: "condition",
  slug: "envenenado",
  name: "Envenenado",
  source: "SRD 5.2.1",
  ownerId: null,
  campaignId: null,
  data: { description: "Desvantagem em ataques e testes." },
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
  const rules: Record<string, string> = {};
  const campaign = {
    id: "f1",
    name: "Mina Perdida",
    description: null,
    system: "fantasia-5e",
    resource: null,
    rules,
    deletedAt: null,
    tabletopId: null,
    tabletopUpdatedAt: null,
    role: "master",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
  };
  const record = freeCharacter({
    system: "fantasia-5e",
    campaignId: "f1",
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
    "GET /campaigns": () => ({
      status: 200,
      body: { campaigns: [{ ...campaign, rules: { ...rules } }] },
    }),
    "GET /campaigns/f1/homebrew": ok({ entries: [] }),
    ...freeCharacterApi(record),
    "GET /catalog?system=fantasia-5e&kind=class": () => ({
      status: 200,
      body: { entries: [bookCleric] },
    }),
    "GET /catalog?system=fantasia-5e&kind=condition": ok({ entries: [bookPoisoned] }),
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
  return { record, asked, rules };
}

test(`joga com a ficha 5E no celular`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { record, asked, rules } = await openCleric(page, {
    attacks: [{ id: "a", name: "Maça", bonus: 6, damage: "1d8+3", damageType: "contundente" }],
    spellAbility: "sab",
    slots: [{ max: 2, spent: 0 }],
  });
  const openPart = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).click();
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
  expect(asked.at(-1)?.label).toBe("Crítico · Maça (contundente)");
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  rules.critico = "maximo";
  await page.reload();
  await openPart("Combate");
  await expect(page.getByRole("button", { name: "Crítico de Maça" })).toHaveAttribute(
    "title",
    "1d8+11",
  );
  await page.getByRole("button", { name: "Crítico de Maça" }).click();
  await expect.poll(() => asked.at(-1)).toMatchObject({ sides: 8, count: 1, modifier: 11 });
  expect(asked[2]).toMatchObject({ sides: 8, count: 2, modifier: 3 });
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  await openPart("Magias");
  await page.getByRole("button", { name: "Criar magia" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Chama");
  await page.getByLabel("O que faz").fill("Queima\ntudo.");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByLabel("Ler Chama").click();
  await expect(page.getByText("Queima tudo.")).toBeVisible();
  await expect
    .poll(() => (record.data as { spells?: { text: string }[] }).spells?.[0]?.text)
    .toBe("Queima\ntudo.");
  await page.getByRole("button", { name: "Gastar 1 de espaços de 1º círculo" }).last().click();
  await expect(page.getByRole("group", { name: /1º círculo: 1 de 2/ })).toBeVisible();
  await expect
    .poll(() => (record.data as { slots?: { spent: number }[] }).slots?.[0]?.spent)
    .toBe(1);

  await openPart("Combate");
  await page.getByRole("button", { name: "Descanso longo" }).click();
  await expect.poll(() => record.data.vitals.pv).toBe(38);
  await page.getByRole("button", { name: "Desfazer" }).last().click();
  await expect.poll(() => record.data.vitals.pv).toBe(20);
  await openPart("Magias");
  await expect(page.getByRole("group", { name: /1º círculo: 1 de 2/ })).toBeVisible();

  await openPart("Combate");
  await page.getByRole("button", { name: "Pôr condição" }).click();
  await page.getByLabel("Condição", { exact: true }).selectOption("Envenenado");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByLabel("Ler Envenenado").click();
  await expect(page.getByText("Desvantagem em ataques e testes.")).toBeVisible();

  const attack = page.getByRole("button", { name: "Atacar com Maça" });
  const ignore = page.getByRole("button", { name: "Ignorar Envenenado na próxima rolagem" });
  await attack.click();
  await expect
    .poll(() => asked.at(-1))
    .toMatchObject({
      count: 2,
      mode: "keep-lowest",
      label: "Ataque · Maça · Envenenado: desvantagem",
    });
  await expect(page.locator("[data-attack-dock]")).toContainText("Envenenado: desvantagem");
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  await ignore.click();
  await expect(ignore).toHaveAttribute("aria-pressed", "true");
  await attack.click();
  await expect.poll(() => asked.at(-1)).toMatchObject({ count: 1, label: "Ataque · Maça" });
  await expect(ignore).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  await page.getByRole("button", { name: "Vantagem", exact: true }).click();
  await attack.click();
  await expect.poll(() => asked.at(-1)?.label).toContain("anula a vantagem");
  expect(asked.at(-1)).toMatchObject({ count: 1 });
  await page.getByRole("button", { name: "Fechar a rolagem" }).click();

  expect(record.data).toMatchObject({ v: 1 });
  await page.getByRole("button", { name: "Marcar defesas" }).click();
  const resistances = page.getByRole("group", { name: "Resistências", exact: true });
  await resistances.getByRole("button", { name: "fogo" }).click();
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect.poll(() => record.data).toMatchObject({ v: 3, defenses: { resistant: ["fogo"] } });
  const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wider).toBeLessThanOrEqual(0);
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
  await page.getByRole("button", { name: "Escolher magia do catálogo" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("switch", { name: "Só Mago, até 4º círculo" })).toBeChecked();
  await dialog.getByRole("searchbox").fill("fireball");
  await dialog.getByRole("button", { name: /^Bola de Fogo/ }).click();
  await dialog.getByRole("button", { name: "Pôr Bola de Fogo na ficha" }).click();
  await expect(dialog.getByRole("button", { name: "Pôr Bola de Fogo na ficha" })).toBeDisabled();
  await expect(dialog).toContainText("Essa magia já está na ficha.");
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
