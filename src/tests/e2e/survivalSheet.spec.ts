import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, storeSession, tokens } from "./support";

interface Thrown {
  sides: number;
  count: number;
  mode?: string;
  modifier?: number;
  riskDice?: number;
  pushedFrom?: string;
}

const survivor = () =>
  freeCharacter({
    system: "sobrevivencia-zumbi",
    data: {
      v: 1,
      bars: [
        { id: "vida", name: "Vida", max: 5 },
        { id: "tensao", name: "Tensão", max: 7 },
      ],
      vitals: { vida: 5, tensao: 2 },
      attributes: { forca: 2 },
      supplies: [{ id: "agua", name: "Água", level: 3 }],
    },
  });

async function openSurvivor(page: Page, faces: (thrown: Thrown) => number[], refusePush = false) {
  const record = survivor();
  const asked: Thrown[] = [];
  const rolls: object[] = [];
  await storeSession(page, tokens("zumbi"));
  await mockApi(page, {
    "GET /campaigns": ok({ campaigns: [] }),
    ...freeCharacterApi(record),
    [`POST /characters/${record.id}/rolls`]: ({ body }) => {
      const thrown = body as Thrown;
      asked.push(thrown);
      if (refusePush && thrown.pushedFrom) {
        return { status: 409, body: { error: { code: "conflict", message: "" } } };
      }
      const values = faces(thrown);
      const face = { "count-sixes": 6, "count-ones": 1 }[thrown.mode ?? ""];
      const roll = {
        id: `roll-${asked.length}`,
        characterId: record.id,
        characterName: record.name,
        campaignId: null,
        createdAt: "2026-12-15T10:00:00Z",
        label: null,
        modifier: 0,
        ...thrown,
        mode: thrown.mode ?? "sum",
        rolls: values,
        total: face
          ? values.filter((value) => value === face).length
          : values.reduce((sum, value) => sum + value, thrown.modifier ?? 0),
      };
      rolls.unshift(roll);
      return { status: 200, body: roll };
    },
  });
  await page.goto(`/fichas/${record.id}`);
  return { record, asked };
}

const firstTest = ({ pushedFrom, mode, count }: Thrown) => {
  if (mode === "count-ones") return [1, 4, 1];
  if (mode === "count-sixes") return pushedFrom ? [6, 6, 3, 1, 2] : [6, 2, 3, 1];
  return Array<number>(count).fill(3);
};

for (const width of [1440, 390]) {
  test(`joga com a ficha de sobrevivência em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const { record, asked } = await openSurvivor(page, firstTest);
    const openPart = async (name: string) => {
      if (width < 760) await page.getByRole("button", { name, exact: true }).click();
    };
    const tension = page.getByLabel("Tensão atual");
    await expect(tension).toHaveValue("2");

    await page.getByRole("button", { name: "Briga", exact: true }).click();
    const panel = page.getByRole("group", { name: "Teste de Briga" });
    await expect(panel).toContainText("2 dados e mais 2 de Tensão");
    await panel.getByRole("button", { name: "Rolar" }).click();
    const dock = page.locator("[data-attack-dock]");
    await expect(dock).toContainText("acerto");
    await expect(dock.getByText("Tensão", { exact: true })).toBeVisible();
    await expect(dock.locator("[data-risk]")).toHaveCount(2);
    expect(asked[0]).toMatchObject({ count: 4, riskDice: 2, mode: "count-sixes" });

    await dock.getByRole("button", { name: "Forçar" }).dblclick();
    await expect(dock).toContainText("acertos");
    await expect(dock.getByRole("button", { name: "Forçar" })).toHaveCount(0);
    await expect(tension).toHaveValue("3");
    expect(asked.filter(({ pushedFrom }) => pushedFrom)).toEqual([
      expect.objectContaining({ count: 5, riskDice: 3, pushedFrom: "roll-1" }),
    ]);

    await dock.getByRole("button", { name: "Ver o que acontece" }).click();
    await expect(dock).toContainText("Barulho");
    await expect(tension).toHaveValue("2");
    expect(asked.at(-1)).toMatchObject({ sides: 6, count: 1, modifier: 1 });
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();

    await openPart("Itens");
    await page.getByRole("button", { name: "Usar Água" }).click();
    await expect(page.getByLabel("Água, nível")).toHaveValue("1");
    await expect(dock).toContainText("gastos");
    await page.getByRole("button", { name: "Fechar a rolagem" }).click();

    await openPart("Laços");
    await page.getByRole("button", { name: "Criar laço" }).click();
    await page.getByRole("textbox", { name: "Nome", exact: true }).fill("Helena");
    await page.getByRole("button", { name: "Salvar" }).click();
    await page.getByRole("button", { name: "Buscar apoio de Helena" }).click();
    await expect(page.getByRole("button", { name: "Usado nesta sessão" })).toBeDisabled();
    await expect.poll(() => record.data.vitals.tensao).toBe(1);

    await openPart("Perícias");
    await page.getByRole("button", { name: "Mais ações" }).first().click();
    await page.getByRole("menuitem", { name: "Trocar os nomes" }).click();
    await page.getByRole("textbox", { name: "Tensão" }).fill("Medo");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByLabel("Medo atual")).toHaveValue("1");
    await expect(page.getByLabel("Tensão atual")).toHaveCount(0);
    await expect.poll(() => record.data.bars?.[1]?.name).toBe("Medo");
    const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wider).toBeLessThanOrEqual(0);
  });
}

test("forçar de novo é recusado e a Tensão volta", async ({ page }) => {
  await openSurvivor(page, firstTest, true);
  await page.getByRole("button", { name: "Briga", exact: true }).click();
  await page.getByRole("button", { name: "Rolar" }).click();
  await page.getByRole("button", { name: "Forçar" }).click();
  await expect(page.getByText("Este teste já foi forçado.")).toBeVisible();
  await expect(page.getByLabel("Tensão atual")).toHaveValue("2");
});

test("cria a ficha num clique, já pronta", async ({ page }) => {
  const record = survivor();
  let created: Record<string, unknown> = {};
  await storeSession(page, tokens("zumbi"));
  await mockApi(page, {
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [] }),
    ...freeCharacterApi(record),
    "POST /characters": ({ body }) => {
      created = body as Record<string, unknown>;
      return { status: 201, body: record };
    },
  });
  await page.goto("/fichas/nova");
  await page.getByRole("button", { name: /Sobrevivência Zumbi/ }).click();
  await expect(page).toHaveURL(new RegExp(record.id));
  expect(created).toMatchObject({
    system: "sobrevivencia-zumbi",
    data: { vitals: { vida: 5, tensao: 0 }, attributes: { forca: 2, empatia: 2 } },
  });
});
