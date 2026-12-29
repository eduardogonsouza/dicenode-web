import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const sheet = {
  name: "Helena de Albuquerque e Vasconcelos",
  player: "Rafael",
  nex: "55%",
  currentPv: 20,
  maxPv: 40,
  movement: 9,
  futureField: "guardado",
  powers: [{ name: "Memórias de uma investigação muito longa" }],
  inventory: [{ name: "Expedição".repeat(15) }, { name: "Mapa" }, { name: "Mapa" }],
};

test("a importação permite corrigir o link e exige consentimento a cada prévia", async ({
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 900 });
  await storeSession(page, tokens("import"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "POST /imports/cris": ({ body }) =>
      (body as { link: string }).link === "privada"
        ? { status: 403, body: { error: { code: "private_sheet", message: "Privada" } } }
        : { status: 200, body: sheet },
  });
  await page.goto("/fichas");
  await page.getByRole("button", { name: "Importar do C.R.I.S." }).click();
  const dialog = page.getByRole("dialog");
  const search = async (link: string) => {
    await dialog.getByRole("textbox").fill(link);
    await dialog.getByRole("button", { name: "Buscar ficha" }).click();
  };
  await search("privada");
  await expect(dialog.getByRole("alert")).toContainText("Essa ficha é privada");
  const link = "https://crisordemparanormal.com/agente/exemplo";
  await search(link);
  await expect(dialog.getByText(sheet.name)).toBeVisible();
  await expect(dialog.getByText("Mapa ×2")).toBeVisible();
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  const create = dialog.getByRole("button", { name: "Criar agente" });
  await expect(create).toBeDisabled();
  await dialog.getByRole("checkbox").check();
  await expect(create).toBeEnabled();
  await dialog.getByRole("button", { name: "Mais links" }).click();
  await search(link);
  await expect(create).toBeDisabled();
  await dialog.getByText("Vai para as Anotações da ficha · 1").click();
  await expect(dialog.getByText("Deslocamento: 9 m")).toBeVisible();
  await dialog.getByRole("button", { name: "Fechar" }).click();
  await expect(dialog).toBeHidden();
  expect(calls.some((call) => call.path === "POST /characters")).toBe(false);
  await page.getByRole("button", { name: "Importar do C.R.I.S." }).click();
  await search(link);
  await dialog.getByRole("checkbox").check();
  await create.click();
  await expect
    .poll(() => calls.find((call) => call.path === "POST /characters")?.body)
    .toMatchObject({ importedSheet: { futureField: "guardado", movement: 9 } });
});

test("várias fichas vêm de uma vez, com foto, e as que falham podem ser tentadas de novo", async ({
  page,
}) => {
  const assetId = "22222222-2222-4222-8222-222222222222";
  const sheetPictureURL = "https://firebasestorage.googleapis.com/foto";
  const pictured = {
    sheetPictureHurtURL: "ferido",
    attacks: [{ name: "Faca", pictureURL: "faca" }],
    inventory: [{ name: "Mapa", pictureURL: "sumiu" }, { name: "Mapa" }],
  };
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  let isFull = true;
  let isPrivate = true;
  await page.setViewportSize({ width: 400, height: 900 });
  await storeSession(page, tokens("import"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "POST /imports/cris": ({ body }) => {
      const { link } = body as { link: string };
      return link === "privada" && isPrivate
        ? { status: 403, body: { error: { code: "private_sheet", message: "Privada" } } }
        : {
            status: 200,
            body: { ...sheet, name: link, sheetPictureURL, ...(link === "Ana" ? pictured : {}) },
          };
    },
    "POST /imports/cris/picture": ({ body }) => {
      const { link, address } = body as { link: string; address: string };
      return link === "semfoto" || address === "sumiu"
        ? { status: 404, body: { error: { code: "not_found", message: "Sem foto" } } }
        : { status: 200, raw: png, contentType: "image/png" };
    },
    "POST /assets/upload": ok({
      id: assetId,
      contentType: "image/webp",
      sizeBytes: 10,
      sha256: "a".repeat(64),
      createdAt: "2026-12-22T12:00:00Z",
    }),
    "POST /characters": ({ body }) => {
      const draft = body as { name: string; imageAssetId: string | null };
      if (draft.name === "Bruno" && isFull) {
        isFull = false;
        return { status: 409, body: { error: { code: "conflict", message: "Cheio" } } };
      }
      return {
        status: 201,
        body: {
          ...draft,
          id: "11111111-1111-4111-8111-111111111111",
          ownerId: profile.id,
          revision: 0,
          vitalsRevision: 0,
          notes: null,
          deliveredUnseen: false,
          deletedAt: null,
          createdAt: "2026-12-22T12:00:00Z",
          updatedAt: "2026-12-22T12:00:00Z",
        },
      };
    },
  });
  await page.goto("/fichas");
  await page.getByRole("button", { name: "Importar do C.R.I.S." }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("Ana\nBruno\nprivada\nsemfoto\nAna");
  await dialog.getByRole("button", { name: "Buscar fichas" }).click();
  await expect(dialog.getByRole("img", { name: "Foto de Ana" })).toBeVisible();
  await expect(dialog.getByRole("alert")).toContainText("Essa ficha é privada");
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await dialog.getByText("Ana", { exact: true }).click();
  await expect(dialog.getByText("Mapa ×2").first()).toBeVisible();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Criar 3 agentes" }).click();
  await expect(dialog.getByText("Não deu para criar: Bruno")).toBeVisible();
  await dialog.getByRole("button", { name: "Criar agente" }).click();
  await expect(dialog.getByRole("heading", { name: "3 agentes criados" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Abrir ficha de Ana" })).toBeVisible();
  await expect(
    dialog.getByText(/^Sem a foto: semfoto\. Faltaram imagens: Ana \(1\)\./),
  ).toBeVisible();
  isPrivate = false;
  await dialog.getByRole("button", { name: "Tentar de novo" }).click();
  await dialog.getByRole("button", { name: "Criar agente" }).click();
  await expect(dialog.getByRole("heading", { name: "4 agentes criados" })).toBeVisible();
  await dialog.getByRole("button", { name: "Concluir" }).click();
  await expect(dialog).toBeHidden();
  const created = calls
    .filter((call) => call.path === "POST /characters")
    .map((call) => call.body as { name: string; imageAssetId: string | null; data: unknown });
  expect(created[0]?.data).toMatchObject({
    attacks: [{ name: "Faca", imageAssetId: assetId }],
    tokenVariants: [{ assetId }],
  });
  expect(created[0]?.data).not.toHaveProperty("inventory.items.0.imageAssetId");
  expect(created.map(({ name, imageAssetId }) => [name, imageAssetId])).toEqual([
    ["Ana", assetId],
    ["Bruno", assetId],
    ["semfoto", null],
    ["Bruno", assetId],
    ["privada", assetId],
  ]);
});

const longStory = "Passou anos catalogando sussurros da capela submersa. ".repeat(400).trim();
const longName = "Ritual das Sete Lanternas Afogadas de Santo Berço";

const entry = (kind: string, slug: string, name: string, data: Record<string, unknown>) => ({
  id: `${kind}-${slug}`,
  kind,
  slug,
  name,
  source: "livro",
  ownerId: null,
  campaignId: null,
  data,
});

const hardSheet = {
  name: "Agente Sem Registro",
  className: "Ocultista",
  description: { history: longStory },
  powers: [{ name: "Criar Selo" }, { name: "Olhar do Afogado", description: "Enxerga no escuro." }],
  rituals: [
    { name: "Decadência" },
    {
      name: longName,
      description: longStory,
      effect: "Apaga as luzes",
      element: "Morte",
      circle: "3",
    },
  ],
  attacks: [{ name: "Lâmina Ritual", damage: "2d6+1d8" }],
  inventory: [{ name: "Espelho Partido", itemType: "cursedItem", element: "Sangue" }],
};

test("uma ficha difícil chega inteira da prévia ao agente criado", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 900 });
  await storeSession(page, tokens("import"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /catalog": ok({
      entries: [
        entry("power", "criar-selo", "Criar Selo", { classId: "ocultista" }),
        entry("ritual", "decadencia", "Decadência", { circle: 1, element: "morte" }),
      ],
    }),
    "POST /imports/cris": ok(hardSheet),
    "POST /characters": ({ body }) => ({
      status: 201,
      body: {
        ...(body as object),
        id: "11111111-1111-4111-8111-111111111111",
        ownerId: profile.id,
        revision: 0,
        vitalsRevision: 0,
        notes: null,
        deliveredUnseen: false,
        deletedAt: null,
        createdAt: "2026-12-22T12:00:00Z",
        updatedAt: "2026-12-22T12:00:00Z",
      },
    }),
  });
  await page.goto("/fichas");
  await page.getByRole("button", { name: "Importar do C.R.I.S." }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("https://crisordemparanormal.com/agente/exemplo");
  await dialog.getByRole("button", { name: "Buscar ficha" }).click();
  const origin = (region: RegExp, name: string) =>
    dialog.getByRole("region", { name: region }).getByRole("listitem").filter({ hasText: name });
  for (const name of [longName, "Olhar do Afogado", "Lâmina Ritual"]) {
    await expect(origin(/^Poderes/, name)).toContainText("Jogador");
  }
  await expect(origin(/^Poderes/, "Decadência")).toContainText("Livro");
  await expect(origin(/^Inventário/, "Espelho Partido")).toContainText("Jogador");
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Criar agente" }).click();
  await expect
    .poll(() => calls.find((call) => call.path === "POST /characters")?.body)
    .toMatchObject({
      name: hardSheet.name,
      playerName: null,
      data: {
        attributes: { agi: 1, for: 1, int: 1, pre: 1, vig: 1 },
        progression: { nex: 5 },
        identity: { background: longStory },
        powers: [
          { id: "criar-selo" },
          { label: "Olhar do Afogado", description: "Enxerga no escuro." },
        ],
        rituals: [
          { id: "decadencia" },
          {
            id: expect.stringMatching(/^morte:/),
            label: longName,
            description: `${longStory}\nEfeito: Apaga as luzes`,
            circle: 3,
          },
        ],
        attacks: [{ name: "Lâmina Ritual", damage: "2d6", extraDamage: "1d8" }],
        inventory: {
          items: [{ name: "Espelho Partido", kind: "amaldicoado", element: "sangue" }],
        },
      },
    });
});
