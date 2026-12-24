import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens, type ApiCall } from "./support";

const stamp = "2026-12-01T00:00:00Z";
const HOME = "/homebrew?campanha=c1";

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

interface Entry {
  id: string;
  kind: string;
  slug: string;
  name: string;
  draft: boolean;
  data: Record<string, unknown>;
}

const saved: Entry = {
  id: "h9",
  kind: "ritual",
  slug: "vela",
  name: "Vela que Não Apaga",
  draft: false,
  data: {
    element: "energia",
    circle: 2,
    execution: "Reação",
    range: "Toque",
    target: "1 vela",
    duration: "Até o amanhecer",
    resistance: "",
    description: "Queima azul perto de mentira.",
    upgrades: ["Discente: duas velas."],
  },
};

const combatant = { kind: "class", slug: "combatente", name: "Combatente", data: {} };

async function open(page: Page, role: "master" | "player", entries: Entry[], path = HOME) {
  const list = [...entries];
  const full = (entry: Omit<Entry, "id" | "draft"> & Partial<Entry>) => ({
    id: entry.slug,
    ownerId: null,
    campaignId: entry.id ? "c1" : null,
    source: entry.id ? "campanha" : "livro",
    draft: false,
    ...entry,
  });
  const openCampaign = { ...campaign, role };
  await storeSession(page, tokens("homebrew"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [openCampaign] }),
    "GET /campaigns/c1": ok(openCampaign),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/bestiary": ok({ creatures: [], tokens: [], objects: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /catalog?campaignId=c1": () => ({
      status: 200,
      body: { entries: [combatant, ...list].map(full) },
    }),
    "POST /campaigns/c1/homebrew": ({ body }) => {
      const entry = { ...(body as Entry), id: "h1", slug: "nova-entrada" };
      list.push(entry);
      return { status: 201, body: full(entry) };
    },
    "PATCH /campaigns/c1/homebrew/h1": ({ body }) => {
      const entry = list.find(({ id }) => id === "h1") as Entry;
      Object.assign(entry, body);
      return { status: 200, body: full(entry) };
    },
    "DELETE /campaigns/c1/homebrew/h9": () => ({ status: 204 }),
  });
  await page.goto(path);
  return calls;
}

const sent = (calls: ApiCall[], method: string) =>
  calls.filter(({ path }) => path.startsWith(method)).map(({ body }) => body as Entry);

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function createRitual(page: Page) {
  await button(page, "Criar homebrew").click();
  const kinds = page.getByRole("dialog", { name: "O que você quer criar?" });
  await expect(kinds.getByRole("listitem")).toHaveCount(9);
  await kinds.getByRole("button", { name: /^Ritual/ }).click();
  await expect(page.getByRole("heading", { name: "Como se chama?" })).toBeVisible();
}

test("criar é um clique: abre a primeira pergunta de um rascunho sem digitar nada", async ({
  page,
}) => {
  const calls = await open(page, "master", []);
  await createRitual(page);
  expect(sent(calls, "POST")).toEqual([
    expect.objectContaining({ kind: "ritual", name: "Novo ritual", draft: true }),
  ]);
  await expect(page.getByRole("textbox", { name: "Nome" })).toHaveValue("");
  await expect(page.getByPlaceholder("Ritual sem nome")).toBeVisible();
});

test("jogador lê o homebrew e não vê como criar, completar nem editar", async ({ page }) => {
  await open(page, "player", [{ ...saved, data: { ...saved.data, description: "" } }]);
  const row = page.getByRole("link", { name: /Vela que Não Apaga/ });
  await expect(row).toBeVisible();
  await expect(page.getByText("Completar")).toHaveCount(0);
  await expect(button(page, "Criar homebrew")).toHaveCount(0);
  await expect(button(page, "Me dê três ideias")).toHaveCount(0);
  await row.click();
  await expect(page.getByRole("article", { name: "Vela que Não Apaga" })).toBeVisible();
  await expect(button(page, "Apagar")).toHaveCount(0);
  await expect(page.getByText("Mais detalhes")).toHaveCount(0);
});

test("o endereço antigo de um tipo leva para a lista", async ({ page }) => {
  await open(page, "master", [saved], "/homebrew/rituais?campanha=c1");
  await expect(page).toHaveURL(/\/homebrew\?campanha=c1$/);
  await expect(page.getByRole("link", { name: /Vela que Não Apaga/ })).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`a carta anda só com Continuar e volta ao passo certo, em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const calls = await open(page, "master", []);
    await createRitual(page);
    const next = button(page, "Continuar");
    const question = (name: string) => page.getByRole("heading", { name });

    await next.click();
    await expect(question("De qual elemento ele é?")).toBeVisible();
    await button(page, "Medo").click();
    await expect(button(page, "Medo")).toHaveAttribute("aria-pressed", "true");
    await expect(question("De qual elemento ele é?")).toBeVisible();
    await next.click();
    await next.click();
    await next.click();
    await expect(question("Até onde alcança?")).toBeVisible();

    await button(page, "Completar depois").click();
    const row = page.getByRole("link", { name: /Ritual sem nome/ });
    await expect(row).toContainText("Completar");
    await row.click();
    await expect(question("Até onde alcança?")).toBeVisible();

    await next.click();
    await page.getByRole("textbox", { name: "O que faz" }).fill("Apaga as luzes.");
    await button(page, "Terminar").click();
    await expect(page.getByRole("link", { name: /Ritual sem nome/ })).not.toContainText(
      "Completar",
    );
    const last = sent(calls, "PATCH").at(-1);
    expect(last).toMatchObject({
      draft: false,
      data: { element: "medo", description: "Apaga as luzes." },
    });
    expect(last?.data).not.toHaveProperty("step");
  });

  test(`outro valor que ninguém entende não passa, em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const calls = await open(page, "master", []);
    await button(page, "Criar homebrew").click();
    await page.getByRole("dialog").getByRole("button", { name: /^Arma/ }).click();
    await button(page, "Continuar").click();
    await button(page, "Outro valor").click();
    const field = page.getByRole("textbox", { name: "Digite o valor" });
    await field.fill("abc");
    await button(page, "Continuar").click();
    await expect(page.getByRole("alert")).toHaveText("Não entendi esse valor. Escreva como 3d8+2.");
    await expect(page.getByRole("heading", { name: "Quanto machuca?" })).toBeVisible();
    await field.fill("3d8 + 2");
    await button(page, "Continuar").click();
    await expect(page.getByRole("heading", { name: "Quando dói mais?" })).toBeVisible();
    await expect.poll(() => sent(calls, "PATCH").at(-1)?.data.damage).toBe("3d8+2");
  });
}

test("entrada pronta abre inteira, guarda os outros campos e apaga com desfazer", async ({
  page,
}) => {
  const calls = await open(page, "master", [saved], "/homebrew/rituais/vela?campanha=c1&editar=1");
  await expect(button(page, "Continuar")).toHaveCount(0);
  await page.getByText("Mais detalhes").click();
  await expect(page.getByRole("textbox", { name: "Alvo" })).toHaveValue("1 vela");
  await expect(page.getByRole("textbox", { name: "Duração" })).toHaveValue("Até o amanhecer");
  await button(page, "Apagar").click();
  await expect(page.getByRole("link", { name: /Vela que Não Apaga/ })).toHaveCount(0);
  await button(page, "Desfazer").click();
  await expect(page.getByRole("link", { name: /Vela que Não Apaga/ })).toBeVisible();
  expect(sent(calls, "DELETE")).toEqual([]);
  expect(sent(calls, "PATCH")).toEqual([]);
});
