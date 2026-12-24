import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const entry = (kind: string, slug: string, name: string, data: object) => ({
  id: `${kind}-${slug}`,
  ownerId: null,
  campaignId: null,
  kind,
  slug,
  name,
  source: "base",
  data,
});

const book = [
  entry("origin", "faroleira", "Faroleira", {
    description: "Cresceu cuidando da luz do farol.",
    grants: [],
  }),
  entry("ritual", "luz", "Luz", {
    circle: 1,
    element: "energia",
    description: "Um objeto passa a brilhar.",
  }),
  entry("ritual", "cinerária", "Cinerária", { circle: 1, element: "morte", description: "Névoa." }),
  entry("condition", "abalado", "Abalado", { group: "medo", description: "Perde um dado." }),
];

const agent = {
  id: "11111111-1111-4111-8111-111111111111",
  ownerId: profile.id,
  campaignId: null,
  name: "Helena Prado",
  playerName: null,
  system: "ordem",
  imageAssetId: null,
  revision: 4,
  data: { v: 1, rituals: [] as { id: string }[] },
  notes: null,
  deletedAt: null,
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
};

async function openCatalog(page: Page, path: string, { conflictAt }: { conflictAt?: number } = {}) {
  await storeSession(page, tokens("catalog"));
  let record = agent;
  let writes = 0;
  const bodies: { expectedRevision: number; data: typeof agent.data }[] = [];
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /catalog": ok({ entries: book }),
    "GET /characters": () => ({ status: 200, body: { characters: [record] } }),
    [`GET /characters/${agent.id}`]: () => ({ status: 200, body: record }),
    [`PUT /characters/${agent.id}/data`]: ({ body }) => {
      const sent = body as (typeof bodies)[number];
      bodies.push(sent);
      writes += 1;
      if (writes === conflictAt) {
        return { status: 409, body: { error: { code: "conflict", message: "conflict" } } };
      }
      record = { ...record, revision: record.revision + 1, data: sent.data };
      return { status: 200, body: record };
    },
  });
  await page.goto(path);
  return bodies;
}

test("a busca olha todas as categorias e conta quantas há em cada", async ({ page }) => {
  await openCatalog(page, "/catalogo");
  const kinds = page.getByRole("navigation", { name: "Categorias" });
  await expect(kinds.getByRole("link", { name: /Rituais/ })).toContainText("2");

  await page.getByRole("searchbox", { name: "Pesquisar em todo o catálogo" }).fill("luz");
  const results = page.getByRole("list", { name: "Resultados" });
  await expect(results.getByRole("link")).toHaveCount(2);
  await expect(results.getByRole("link", { name: /Faroleira/ })).toContainText("Origem");
  await expect(kinds.getByRole("link", { name: /Rituais/ })).toContainText("1");
  await expect(kinds.getByRole("link", { name: /Origens/ })).toContainText("1");
  await expect(kinds.getByRole("link", { name: /Condições/ })).toContainText("0");
});

test("Pôr numa ficha grava com a revisão e o aviso desfaz", async ({ page }) => {
  const bodies = await openCatalog(page, "/catalogo/rituais/luz");
  await expect(page.getByRole("article", { name: "Luz" })).toBeVisible();
  const give = async () => {
    await page.getByRole("button", { name: "Pôr numa ficha" }).click();
    await page.getByRole("menuitem", { name: "Helena Prado" }).click();
  };
  await give();
  await expect(page.getByText("Luz foi para a ficha de Helena Prado.")).toBeVisible();
  expect(bodies[0]?.expectedRevision).toBe(4);
  expect(bodies[0]?.data.rituals.map(({ id }) => id)).toEqual(["luz"]);

  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect.poll(() => bodies.length).toBe(2);
  expect(bodies[1]?.expectedRevision).toBe(5);
  expect(bodies[1]?.data.rituals).toEqual([]);

  await give();
  await expect.poll(() => bodies.length).toBe(3);
  await give();
  await expect(page.getByText("Helena Prado: Esse ritual já está na ficha.")).toBeVisible();
  expect(bodies).toHaveLength(3);
});

test("ficha mudada em outro lugar avisa e não é sobrescrita", async ({ page }) => {
  const bodies = await openCatalog(page, "/catalogo/rituais/luz", { conflictAt: 1 });
  await page.getByRole("button", { name: "Pôr numa ficha" }).click();
  await page.getByRole("menuitem", { name: "Helena Prado" }).click();
  await expect(page.getByText(/A ficha de Helena Prado mudou em outro lugar/)).toBeVisible();
  expect(bodies).toHaveLength(1);
});

test("no celular aparece uma parte por vez", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCatalog(page, "/catalogo");
  const kinds = page.getByRole("navigation", { name: "Categorias" });
  const list = page.getByRole("list", { name: "Rituais" });
  const reading = page.getByRole("article", { name: "Luz" });

  await kinds.getByRole("link", { name: /Rituais/ }).click();
  await expect(list).toBeVisible();
  await expect(kinds).toBeHidden();
  await list.getByRole("link", { name: /Luz/ }).click();
  await expect(reading).toBeVisible();
  await expect(list).toBeHidden();
  await page.getByRole("link", { name: "Rituais", exact: true }).click();
  await expect(list).toBeVisible();
  await page.getByRole("link", { name: "Categorias" }).click();
  await expect(kinds).toBeVisible();
});
