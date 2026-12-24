import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const stamp = "2026-12-01T00:00:00Z";

async function openTable(page: Page) {
  const campaign: Record<string, unknown> = {
    id: "c1",
    name: "Sangue nas Trilhas",
    description: null,
    deletedAt: null,
    tabletopId: null,
    tabletopUpdatedAt: null,
    role: "master",
    createdAt: stamp,
    updatedAt: stamp,
  };
  const record = {
    id: "ch1",
    ownerId: profile.id,
    campaignId: "c1" as string | null,
    name: "Érica Nunes",
    playerName: null,
    system: "ordem-paranormal",
    imageAssetId: null,
    revision: 1,
    vitalsRevision: 1,
    data: { vitals: { pv: 20, pe: 9, san: 14, pd: 5 } },
    notes: null,
    deletedAt: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
  await storeSession(page, tokens("resource"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": () => ({ status: 200, body: { campaigns: [campaign] } }),
    "PATCH /campaigns/c1": ({ body }) => {
      Object.assign(campaign, body);
      return { status: 200, body: campaign };
    },
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/invites": ok({ invites: [] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /characters?campaignId=c1": () => ({ status: 200, body: { characters: [record] } }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    "GET /characters/ch1": () => ({ status: 200, body: record }),
    "GET /characters/ch1/rolls": ok({ rolls: [] }),
    "PUT /characters/ch1/data": ({ body }) => {
      record.data = (body as { data: typeof record.data }).data;
      record.revision += 1;
      return { status: 200, body: record };
    },
  });
  return { calls, record };
}

for (const size of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`a campanha escolhe PD e a ficha dela só fala em PD (${size.width}px)`, async ({ page }) => {
    await page.setViewportSize(size);
    const { calls } = await openTable(page);
    await page.goto("/campanhas/c1");
    await page.getByRole("button", { name: "Opções" }).click();
    await page.getByRole("menuitem", { name: "Editar campanha" }).click();
    const points = page.getByRole("group", { name: "Pontos dos agentes" });
    await expect(points.getByRole("button", { pressed: true })).toHaveCount(0);
    const hint = page.getByText("Enquanto você não escolher, cada ficha segue como está.");
    await expect(hint).toBeVisible();
    await points.getByRole("button", { name: "PD", exact: true }).click();
    await expect(hint).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(points).toHaveCount(0);
    expect(calls.find(({ path }) => path === "PATCH /campaigns/c1")?.body).toMatchObject({
      name: "Sangue nas Trilhas",
      resource: "pd",
    });

    await page.goto("/fichas/ch1");
    const vitals = page.getByRole("region", { name: "Vitais" });
    await expect(vitals.getByText("PD", { exact: true }).first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/\b(?:PE|SAN)\b/);
    await expect(page.getByRole("group", { name: "Recursos do agente" })).toHaveCount(0);
    await page.getByRole("button", { name: "Subir o NEX" }).click();
    await expect
      .poll(() => calls.find(({ path }) => path === "PUT /characters/ch1/data")?.body)
      .toMatchObject({
        data: { resource: "pe-san", vitals: { pv: 20, pe: 9, san: 14, pd: 5 } },
      });
  });
}

test("a ficha sem campanha continua escolhendo sozinha", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { record } = await openTable(page);
  record.campaignId = null;
  await page.goto("/fichas/ch1");
  const choice = page.getByRole("group", { name: "Recursos do agente" });
  await expect(choice.getByRole("button", { name: "PE e SAN" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await choice.getByRole("button", { name: "PD", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Vitais" }).getByText("SAN", { exact: true }),
  ).toHaveCount(0);
});
