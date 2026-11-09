import { readFileSync } from "node:fs";
import { expect, test, type Page, type Route } from "@playwright/test";
import { failure, mockApi, ok, storeSession, tokens } from "./support";

const catalog: unknown = JSON.parse(
  readFileSync(new URL("./fixtures/catalog.json", import.meta.url), "utf8"),
);
const CHARACTER_ID = "f6f6f6f6-0000-4000-8000-000000000001";
const now = "2026-11-08T21:00:00Z";

function record(data: unknown, revision = 1) {
  return {
    id: CHARACTER_ID,
    campaignId: null,
    name: "Agatha Volkova",
    playerName: "Bia",
    system: "ordem-paranormal",
    imageAssetId: null,
    revision,
    data,
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

const agentData = {
  v: 1,
  attributes: { agi: 2, for: 1, int: 1, pre: 2, vig: 2 },
  origin: { id: "militar", label: "Militar" },
  klass: { id: "combatente", label: "Combatente" },
  progression: { nex: 5 },
  skills: { luta: { trained: 5, other: 0 }, pontaria: { trained: 5, other: 0 } },
  vitals: { pv: 22, pe: 4, san: 12, pd: 0 },
  attacks: [{ id: "atk-1", name: "Faca", bonus: 5, damage: "1d4+2 corte", notes: "" }],
};

async function signIn(
  page: Page,
  handlers: Record<string, (route: Route) => { status: number; body?: unknown }>,
) {
  await storeSession(page, tokens("characters"));
  return mockApi(page, {
    "GET /catalog": ok(catalog),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [record(agentData)] }),
    ...handlers,
  });
}

test("the wizard builds an agent from the catalog and opens the sheet", async ({ page }) => {
  let created: unknown = null;
  const calls = await signIn(page, {
    "POST /characters": (route) => {
      const body = route.request().postDataJSON() as { name: string; data: unknown };
      created = { ...record(body.data, 0), name: body.name, playerName: null };
      return { status: 201, body: created };
    },
    [`GET /characters/${CHARACTER_ID}`]: () => ({ status: 200, body: created }),
  });
  await page.goto("/fichas/nova");

  await page.getByRole("radio", { name: "Militar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("radio", { name: "Combatente" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();

  for (const attribute of ["Agilidade", "Força", "Vigor", "Presença"]) {
    await page.getByRole("button", { name: `Subir ${attribute}` }).click();
  }
  await expect(page.getByText("0 pontos sobrando")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();

  const slots = page.getByRole("group");
  for (const [slot, skill] of [
    [0, "Luta"],
    [1, "Fortitude"],
    [2, "Investigação"],
    [2, "Percepção"],
  ] as const) {
    await slots.nth(slot).getByRole("button", { name: skill, exact: true }).click();
  }
  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByLabel("Nome do agente").fill("Agatha Volkova");
  await expect(page.getByText(/Começa com 22 PV, 4 PE e 12 SAN/)).toBeVisible();
  await page.getByRole("button", { name: "Criar a ficha" }).click();

  await expect(page).toHaveURL(`/fichas/${CHARACTER_ID}`);
  await expect(page.getByLabel("Nome do agente")).toHaveValue("Agatha Volkova");
  const post = calls.find((call) => call.path === "POST /characters");
  expect(post?.body).toMatchObject({
    system: "ordem-paranormal",
    data: { klass: { id: "combatente" }, origin: { id: "militar" }, vitals: { pv: 22 } },
  });
});

test("spending on the sheet saves with the revision, and a conflict stops the edits", async ({
  page,
}) => {
  let revision = 1;
  const calls = await signIn(page, {
    [`GET /characters/${CHARACTER_ID}`]: ok(record(agentData)),
    [`PUT /characters/${CHARACTER_ID}/data`]: (route) => {
      const body = route.request().postDataJSON() as { expectedRevision: number; data: unknown };
      if (revision > 1) {
        return { status: 409, body: { error: { code: "conflict", message: "conflict" } } };
      }
      revision += 1;
      return { status: 200, body: record(body.data, body.expectedRevision + 1) };
    },
  });
  await page.goto(`/fichas/${CHARACTER_ID}`);

  const vitals = page.getByRole("region", { name: "Vitais" });
  await expect(vitals.getByLabel(/Pontos de vida: 22 de 22/)).toBeVisible();
  await vitals.getByRole("button", { name: "Tirar 5 de PV" }).click();
  await expect(vitals.getByLabel(/Pontos de vida: 17 de 22/)).toBeVisible();
  await expect
    .poll(() => calls.find((call) => call.path === `PUT /characters/${CHARACTER_ID}/data`)?.body)
    .toMatchObject({ expectedRevision: 1, data: { vitals: { pv: 17 } } });
  await expect(page.getByRole("status").filter({ hasText: "salva" })).toBeVisible();

  await vitals.getByRole("button", { name: "Tirar 1 de PE" }).click();
  await expect(page.getByText(/Alguém salvou esta ficha/)).toBeVisible();
  await expect(vitals.getByRole("button", { name: "Tirar 1 de PE" })).toBeDisabled();
});

test("a skill test rolls the attribute dice in place", async ({ page }) => {
  await signIn(page, { [`GET /characters/${CHARACTER_ID}`]: ok(record(agentData)) });
  await page.goto(`/fichas/${CHARACTER_ID}`);

  await page
    .getByRole("region", { name: "Perícias" })
    .getByRole("button", { name: /Luta/ })
    .click();

  await expect(page.getByText(/^Luta/).last()).toBeVisible();
});

test("a sheet the visitor cannot edit says so", async ({ page }) => {
  await signIn(page, {
    [`GET /characters/${CHARACTER_ID}`]: ok(record(agentData)),
    [`PUT /characters/${CHARACTER_ID}/data`]: failure(404, "not_found"),
  });
  await page.goto(`/fichas/${CHARACTER_ID}`);

  await page
    .getByRole("region", { name: "Vitais" })
    .getByRole("button", { name: "Tirar 1 de SAN" })
    .click();
  await expect(page.getByText(/Só quem criou a ficha e o mestre da campanha/)).toBeVisible();
});

test("the catalog reads a class and follows an origin to its power", async ({ page }) => {
  await signIn(page, {});
  await page.goto("/catalogo/classes");

  await page.getByRole("link", { name: "Combatente" }).click();
  await expect(page.getByRole("article", { name: "Combatente" })).toContainText("PV 20 + VIG");

  await page.getByRole("link", { name: "Origens" }).click();
  await page.getByRole("link", { name: "Acadêmico" }).click();
  await page.getByRole("link", { name: /Poder: Saber é Poder/ }).click();
  await expect(page.getByRole("article", { name: "Saber é Poder" })).toContainText("2 PE");
});
