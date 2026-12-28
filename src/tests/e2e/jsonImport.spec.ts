import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  mockApi,
  ok,
  profile,
  storeSession,
  tokens,
  type ApiCall,
  type MockHandler,
} from "./support";

const stamp = "2026-12-01T00:00:00Z";

const campaign = {
  id: "c1",
  name: "Sangue nas Trilhas",
  description: "",
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: stamp,
  role: "master",
  createdAt: stamp,
  updatedAt: stamp,
};

interface Sent {
  name: string;
  kind: string;
  campaignId: string | null;
  data: Record<string, unknown>;
}

const veil = {
  id: "h1",
  ownerId: null,
  campaignId: "c1",
  kind: "ritual",
  slug: "veu",
  name: "Véu Cinza",
  source: "campanha",
  draft: false,
  data: { element: "morte", circle: 1, description: "Fumaça." },
};

const sentTo = (calls: ApiCall[], path: string) =>
  calls.filter((call) => call.path === path).map(({ body }) => body as Sent);

async function open(
  page: Page,
  path: string,
  routes: Record<string, MockHandler> = {},
  role: "master" | "player" = "master",
) {
  const here = { ...campaign, role };
  await storeSession(page, tokens("json"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [here] }),
    "GET /campaigns/c1": ok(here),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/bestiary": ok({ creatures: [], tokens: [], objects: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [veil] }),
    "GET /library/tokens": ok({ items: [] }),
    "GET /library/objects": ok({ items: [] }),
    "GET /bestiary": ok({ creatures: [] }),
    ...routes,
  });
  await page.goto(path);
  return calls;
}

async function review(page: Page, title: string, content: object) {
  await page.getByRole("button", { name: "JSON", exact: true }).click();
  await page.getByRole("menuitem", { name: "Importar JSON" }).click();
  const dialog = page.getByRole("dialog", { name: title });
  await dialog.getByLabel("Ou cole o JSON aqui").fill(JSON.stringify(content));
  await dialog.getByRole("button", { name: "Ver prévia" }).click();
  return dialog;
}

test("homebrew entra na ordem, e tentar de novo repete só o que faltou", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let trailAttempts = 0;
  const calls = await open(page, "/homebrew?campanha=c1", {
    "POST /campaigns/c1/homebrew": ({ body }) => {
      const entry = body as Sent;
      if (entry.kind === "trail" && ++trailAttempts === 1) {
        return { status: 500, body: { error: { code: "internal_error", message: "caiu" } } };
      }
      const slug = `novo-${entry.kind}`;
      return { status: 201, body: { ...veil, ...entry, id: slug, slug } };
    },
  });
  const dialog = await review(page, "Importar homebrew", {
    dicenode: "homebrew",
    itens: [
      { tipo: "trilha", nome: "Sentinela", classe: "Vigia" },
      { tipo: "classe", nome: "Vigia" },
      { tipo: "ritual", nome: "Véu Cinza" },
    ],
  });
  await expect(dialog.getByText("Já existe")).toBeVisible();
  await expect(dialog.getByRole("checkbox", { name: /Véu Cinza/ })).not.toBeChecked();
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);

  await dialog.getByRole("button", { name: "Importar 2" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Sentinela");
  await dialog.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(dialog).toBeHidden();

  const sent = sentTo(calls, "POST /campaigns/c1/homebrew");
  expect(sent.map(({ name }) => name)).toEqual(["Vigia", "Sentinela", "Sentinela"]);
  expect(sent[2]?.data.classId).toBe("novo-class");
});

test("o jogador não importa nem baixa o homebrew da campanha", async ({ page }) => {
  await open(page, "/homebrew?campanha=c1", {}, "player");
  await expect(page.getByText("Véu Cinza").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "JSON", exact: true })).toHaveCount(0);
});

test("baixar tudo gera um arquivo que o app lê de volta", async ({ page }) => {
  await open(page, "/homebrew?campanha=c1");
  await page.getByRole("button", { name: "JSON", exact: true }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Baixar tudo em JSON" }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe("sangue-nas-trilhas.homebrew.dicenode.json");
  const content = JSON.parse(await readFile(await file.path(), "utf8")) as object;
  expect(content).toMatchObject({ dicenode: "homebrew", itens: [{ nome: "Véu Cinza" }] });
  const dialog = await review(page, "Importar homebrew", content);
  await expect(dialog.getByRole("checkbox", { name: /Véu Cinza/ })).toBeEnabled();
});

test("a janela diz o que está errado no texto colado", async ({ page }) => {
  await open(page, "/homebrew?campanha=c1");
  const dialog = await review(page, "Importar homebrew", { dicenode: "criaturas", itens: [{}] });
  await expect(dialog.getByRole("alert")).toContainText("Este arquivo é de criaturas.");
});

for (const [path, campaignId] of [
  ["/fichas", null],
  ["/fichas?campanha=c1", "c1"],
] as const) {
  test(`agente entra em ${path}`, async ({ page }) => {
    const calls = await open(page, path, {
      "POST /characters": () => ({ status: 201, body: {} }),
    });
    const dialog = await review(page, "Importar agentes", {
      dicenode: "agente",
      nome: "Lia Prado",
    });
    await dialog.getByRole("button", { name: "Importar 1" }).click();
    await expect
      .poll(() => sentTo(calls, "POST /characters"))
      .toMatchObject([{ name: "Lia Prado", campaignId }]);
  });
}

const busy = {
  status: 429,
  body: { error: { code: "rate_limited", message: "Muitos pedidos" } },
};

test("criatura cria um token só e a ficha ligada a ele, mesmo com a API cheia", async ({
  page,
}) => {
  const token = {
    id: "t9",
    color: "#e06a52",
    frame: "circle",
    opacity: 1,
    defaultSize: 50,
    rotation: 0,
    mirrorX: false,
    mirrorY: false,
    showLabel: true,
    imageAssetId: null,
    variantAssetIds: [],
    campaignId: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
  let sheetAttempts = 0;
  const calls = await open(page, "/arquivo", {
    "POST /library/tokens": ({ body }) => ({
      status: 201,
      body: { ...token, ...(body as object) },
    }),
    "DELETE /library/tokens/t9": () => busy,
    "POST /bestiary": ({ body }) =>
      ++sheetAttempts === 1
        ? busy
        : {
            status: 201,
            body: {
              ...(body as object),
              id: "b9",
              imageAssetId: null,
              campaignId: null,
              createdAt: stamp,
              updatedAt: stamp,
            },
          },
  });
  const dialog = await review(page, "Importar criaturas", {
    dicenode: "criatura",
    nome: "Vulto",
    vd: 40,
  });
  await dialog.getByRole("button", { name: "Importar 1" }).click();
  await expect(dialog).toBeHidden({ timeout: 10_000 });
  expect(sentTo(calls, "POST /library/tokens")).toHaveLength(1);
  expect(sentTo(calls, "POST /bestiary").at(-1)).toMatchObject({
    name: "Vulto",
    data: { vd: 40, libraryItemId: "t9" },
  });
});

test("objeto entra uma vez só na campanha com a API cheia", async ({ page }) => {
  const object = {
    id: "o9",
    name: "Mesa",
    defaultWidth: 100,
    defaultHeight: 100,
    defaultLayer: "below-tokens",
    lockAspectRatio: true,
    imageAssetId: null,
    campaignId: "c1",
    sourceId: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
  let updates = 0;
  const calls = await open(page, "/arquivo/objetos?campanha=c1", {
    "POST /campaigns/c1/bestiary/objects": () => ({ status: 201, body: { object } }),
    "DELETE /library/objects/o9": () => busy,
    "PATCH /library/objects/o9": ({ body }) =>
      ++updates === 1 ? busy : { status: 200, body: { ...object, ...(body as object) } },
  });
  const dialog = await review(page, "Importar objetos", {
    dicenode: "objeto",
    nome: "Mesa",
    largura: 200,
  });
  await dialog.getByRole("button", { name: "Importar 1" }).click();
  await expect(dialog).toBeHidden({ timeout: 10_000 });
  expect(sentTo(calls, "POST /campaigns/c1/bestiary/objects")).toHaveLength(1);
  expect(sentTo(calls, "PATCH /library/objects/o9").at(-1)).toMatchObject({ defaultWidth: 200 });
});
