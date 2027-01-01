import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, storeSession, tokens } from "./support";

async function openFree(page: Page, data: Record<string, unknown>, system = "livre") {
  const record = freeCharacter({ data, system });
  await storeSession(page, tokens("livre"));
  await mockApi(page, {
    "GET /campaigns": ok({ campaigns: [] }),
    ...freeCharacterApi(record),
  });
  await page.goto(`/fichas/${record.id}`);
  return record;
}

const openPart = async (page: Page, width: number, name: string) => {
  if (width < 760) await page.getByRole("button", { name, exact: true }).click();
};

for (const width of [1440, 390]) {
  test(`monta e usa a ficha Livre em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const record = await openFree(page, {
      v: 1,
      bars: [{ id: "vida", name: "Vida", max: 10 }],
      vitals: { vida: 10 },
    });

    const bars = page.getByRole("region", { name: "Barras" });
    await bars.getByRole("button", { name: "Criar barra" }).click();
    await bars.getByLabel("Nome").fill("Mana");
    await bars.getByRole("textbox", { name: "Máximo" }).fill("12");
    await bars.getByRole("button", { name: "Salvar" }).click();
    for (let step = 0; step < 3; step += 1) {
      await bars.getByRole("button", { name: "Tirar 1 de Mana" }).click();
    }
    await expect(bars.getByLabel("Mana atual")).toHaveValue("9");
    await expect.poll(() => Object.values(record.data.vitals)).toContain(9);

    await openPart(page, width, "Rolagens");
    const rolls = page.getByRole("region", { name: "Rolagens", exact: true });
    await rolls.getByRole("button", { name: "Criar rolagem" }).click();
    await rolls.getByLabel("Nome").fill("Ataque com espada");
    await rolls.getByLabel("Dados").fill("dois dados");
    await rolls.getByRole("button", { name: "Salvar" }).click();
    await expect(rolls.getByRole("alert")).toContainText("Não entendi esses dados");
    await rolls.getByLabel("Dados").fill("2d6+1");
    await rolls.getByRole("button", { name: "Salvar" }).click();
    await rolls.getByRole("button", { name: /^Ataque com espada/ }).click();
    await expect(page.locator("[data-attack-dock]")).toContainText("5");
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();

    await openPart(page, width, "Números");
    const numbers = page.getByRole("region", { name: "Números", exact: true });
    await numbers.getByRole("button", { name: "Criar número" }).click();
    await numbers.getByLabel("Nome").fill("Defesa");
    await numbers.getByRole("textbox", { name: "Valor" }).fill("14");
    await numbers.getByRole("button", { name: "Salvar" }).click();
    await expect(numbers.getByRole("textbox", { name: "Defesa" })).toHaveValue("14");

    await openPart(page, width, "Status");
    const conditions = page.getByRole("region", { name: "Condições", exact: true });
    await conditions.getByRole("button", { name: "Pôr condição" }).click();
    await conditions.getByLabel("Condição", { exact: true }).last().fill("Envenenado");
    await conditions.getByRole("button", { name: "Salvar" }).click();
    await expect(conditions.getByRole("article", { name: "Envenenado" })).toBeVisible();
    await expect.poll(() => record.data.numbers?.length).toBe(1);
    await expect(page.getByText("salvo na conta")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );

    await page.reload();
    await expect(bars.getByLabel("Mana atual")).toHaveValue("9");
    await expect(conditions.getByRole("article", { name: "Envenenado" })).toBeVisible();
    await openPart(page, width, "Números");
    await expect(numbers.getByRole("textbox", { name: "Defesa" })).toHaveValue("14");
    await openPart(page, width, "Rolagens");
    await expect(rolls.getByRole("button", { name: /^Ataque com espada/ })).toBeVisible();
  });
}

test("avisa quando não conhece o sistema da ficha", async ({ page }) => {
  await openFree(page, { v: 1 }, "sistema-de-amanha");
  await expect(
    page.getByText("Esta ficha é de um sistema que esta versão do site não conhece."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Voltar aos agentes" })).toBeVisible();
});

test("no limite de barras o botão some e o texto diz o limite", async ({ page }) => {
  await openFree(page, {
    v: 1,
    bars: Array.from({ length: 6 }, (_, index) => ({
      id: `b${index}`,
      name: `Barra ${index}`,
      max: 5,
    })),
  });
  const bars = page.getByRole("region", { name: "Barras" });
  await expect(bars.getByText("Esta ficha já tem 6 barras, o máximo.")).toBeVisible();
  await expect(bars.getByRole("button", { name: "Criar barra" })).toHaveCount(0);
});

for (const width of [1440, 390]) {
  test(`item da ficha Livre guarda texto e rola os dados em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const record = await openFree(page, { v: 1 });
    const saved = () => record.data.items as Record<string, unknown>[] | undefined;
    await openPart(page, width, "Itens");
    const items = page.getByRole("region", { name: "Itens", exact: true });
    await expect(items).toContainText("Nenhum item ainda.");

    await items.getByRole("button", { name: "Criar item" }).click();
    await items.getByLabel("Nome").fill("Nave");
    await items.getByLabel("Descrição").fill("Leva quatro pessoas.");
    await items.getByLabel("Rolagens").fill("Canhão: muitos dados");
    await items.getByRole("button", { name: "Salvar" }).click();
    await expect(items.getByRole("alert")).toContainText("Não entendi");
    await items.getByLabel("Rolagens").fill("Canhão: 2d6+1\n1d20");
    await items.getByRole("button", { name: "Salvar" }).click();

    const ship = items.getByRole("article", { name: "Nave" });
    await ship.getByRole("button", { name: /^Canhão/ }).click();
    await expect(page.locator("[data-attack-dock]")).toContainText("5");
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();
    await ship.getByLabel("Ler Nave").click();
    await expect(ship.getByText("Leva quatro pessoas.")).toBeVisible();
    await ship.getByLabel("Nave, quantidade").fill("2");
    await expect.poll(saved).toEqual([
      expect.objectContaining({
        quantity: 2,
        rolls: [
          { name: "Canhão", dice: "2d6+1" },
          { name: "Nave", dice: "1d20" },
        ],
      }),
    ]);
    expect(record.data.v).toBe(2);

    await ship.getByRole("button", { name: "Mais ações de Nave" }).click();
    await page.getByRole("menuitem", { name: "Editar" }).click();
    await items.getByLabel("Nome").fill("Nave velha");
    await items.getByRole("button", { name: "Salvar" }).click();
    await items.getByRole("button", { name: "Mais ações de Nave velha" }).click();
    await page.getByRole("menuitem", { name: "Remover" }).click();
    await expect(items).toContainText("Nenhum item ainda.");
    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(items.getByRole("article", { name: "Nave velha" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );

    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("heading", { name: "Itens", exact: true })).toBeVisible();
    await expect(page.getByRole("row", { name: /Nave velha.*Canhão 2d6\+1/ })).toBeVisible();
  });
}
