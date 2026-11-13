import { expect, test, type Page } from "@playwright/test";
import { creatures, ids, objectItems, signedAssets, tokenItems } from "./fixtures/archive";
import { mockApi, ok, storeSession, tokens } from "./support";

function echo(base: Record<string, unknown>) {
  return ({ body }: { body: unknown }) => ({
    status: 200,
    body: { ...base, ...(body as Record<string, unknown>) },
  });
}

async function openArchive(page: Page, path = "/arquivo", extra = {}) {
  await storeSession(page, tokens("archive"));
  const calls = await mockApi(page, {
    "GET /library/tokens": ok({ items: tokenItems }),
    "GET /bestiary": ok({ creatures }),
    "GET /library/objects": ok({ items: objectItems }),
    "POST /assets/sign": ok(signedAssets),
    "GET /campaigns": ok({ campaigns: [] }),
    ...extra,
  });
  await page.goto(path);
  return calls;
}

test("editing the sheet saves it, and an attack rolls in place", async ({ page }) => {
  const zumbi = creatures[0];
  const calls = await openArchive(page, `/arquivo/${ids.zumbi}`, {
    [`PATCH /bestiary/${ids.zumbiSheet}`]: echo(zumbi ?? {}),
  });
  const creaturePage = page.getByRole("article", { name: "Página de Zumbi de Sangue" });

  await creaturePage.getByLabel("VD").fill("60");
  await expect(creaturePage.getByRole("status")).toHaveText("salvo");
  const saved = calls.find((call) => call.path === `PATCH /bestiary/${ids.zumbiSheet}`);
  expect((saved?.body as { data: { vd: number } }).data.vd).toBe(60);

  await creaturePage.getByRole("button", { name: "Teste" }).click();
  await expect(creaturePage.getByText(/^Garras/)).toBeVisible();
});
