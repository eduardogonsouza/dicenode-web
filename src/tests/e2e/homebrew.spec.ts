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

test(`a carta anda só com Continuar e volta ao passo certo no celular`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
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
  await expect(page.getByRole("link", { name: /Ritual sem nome/ })).not.toContainText("Completar");
  const last = sent(calls, "PATCH").at(-1);
  expect(last).toMatchObject({
    draft: false,
    data: { element: "medo", description: "Apaga as luzes." },
  });
  expect(last?.data).not.toHaveProperty("step");
});
