import { expect, test, type Page, type Route } from "@playwright/test";
import { creatures, ids, objectItems, signedAssets, tokenItems } from "./fixtures/archive";
import { mockApi, ok, storeSession, tokens } from "./support";

function echo(base: Record<string, unknown>) {
  return (route: Route) => ({
    status: 200,
    body: { ...base, ...(route.request().postDataJSON() as Record<string, unknown>) },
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

test("the wall groups creatures by element and opens a creature's page beside it", async ({
  page,
}) => {
  await openArchive(page);

  await expect(page.getByRole("heading", { name: /Sangue/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Morte/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Tokens sem ficha/ })).toBeVisible();

  await page.getByRole("link", { name: /Zumbi de Sangue/ }).click();
  await expect(page).toHaveURL(`/arquivo/${ids.zumbi}`);
  const creaturePage = page.getByRole("article", { name: "Página de Zumbi de Sangue" });
  await expect(creaturePage.getByLabel("Nome", { exact: true })).toHaveValue("Zumbi de Sangue");
  await expect(creaturePage.getByLabel("VD")).toHaveValue("40");
  await expect(creaturePage.getByLabel("Nome do ataque 1")).toHaveValue("Garras");
});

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

test("an orphan sheet's action text becomes rollable attacks", async ({ page }) => {
  await openArchive(page, `/arquivo/${encodeURIComponent(`criatura:${ids.espectroSheet}`)}`, {
    [`PATCH /bestiary/${ids.espectroSheet}`]: echo(creatures[2] ?? {}),
  });
  const creaturePage = page.getByRole("article", { name: "Página de Espectro" });

  await creaturePage.getByRole("button", { name: "Transformar em ataques roláveis" }).click();

  await expect(creaturePage.getByLabel("Nome do ataque 1")).toHaveValue("Toque gélido");
  await expect(creaturePage.getByLabel("Dano do ataque 1")).toHaveValue("3d8");
});

test("a new creature comes with its token and opens right away", async ({ page }) => {
  const createdToken = {
    ...tokenItems[1],
    id: "e5e5e5e5-0000-4000-8000-000000000001",
    name: "Nova criatura",
  };
  await openArchive(page, "/arquivo", {
    "POST /library/tokens": () => ({ status: 201, body: createdToken }),
    "POST /bestiary": (route: Route) => ({
      status: 201,
      body: {
        ...creatures[1],
        id: "e5e5e5e5-0000-4000-8000-000000000002",
        name: "Nova criatura",
        data: (route.request().postDataJSON() as { data: unknown }).data,
      },
    }),
  });

  await page.getByRole("button", { name: "Nova criatura" }).click();

  await expect(page).toHaveURL(`/arquivo/${createdToken.id}`);
  await expect(page.getByRole("article", { name: "Página de Nova criatura" })).toBeVisible();
});

test("objects live in their own tab", async ({ page }) => {
  await openArchive(page);

  await page.getByRole("link", { name: "Objetos", exact: true }).click();
  await page.getByRole("link", { name: /Baú/ }).click();

  const objectPage = page.getByRole("article", { name: "Página de Baú" });
  await expect(objectPage.getByLabel("Largura em quadros")).toHaveValue("2");
});
