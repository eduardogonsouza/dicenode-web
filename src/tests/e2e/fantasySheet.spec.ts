import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, storeSession, tokens } from "./support";

interface Thrown {
  sides: number;
  count: number;
  mode?: string;
  modifier?: number;
}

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
