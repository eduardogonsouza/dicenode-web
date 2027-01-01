import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const HOME = "/homebrew?campanha=c1";
const stamp = "2026-12-01T00:00:00Z";
const FANTASY = "fantasia-5e";

interface Entry {
  id: string;
  kind: string;
  slug: string;
  name: string;
  draft: boolean;
  data: Record<string, unknown>;
}

const bookSpell = {
  id: "b1",
  kind: "spell",
  slug: "chama",
  name: "Chama Antiga",
  data: {
    originalName: "Old Flame",
    level: 3,
    school: "Evocação",
    classes: ["Mago"],
    time: "Ação",
    range: "36 m",
    components: "V, S",
    duration: "Instantânea",
    concentration: false,
    ritual: false,
    saves: ["des"],
    rolls: [{ name: "Dano", dice: "8d6", higher: "1d6", ability: false }],
    text: "Queima tudo em volta.",
    higher: "",
  },
};

interface Options {
  role?: "master" | "player";
  entries?: Entry[];
  path?: string;
}

async function open(
  page: Page,
  system: string,
  { role = "master", entries = [], path = HOME }: Options = {},
) {
  const list = [...entries];
  const full = (entry: Partial<Entry>) => ({
    ownerId: null,
    campaignId: "c1",
    source: "campanha",
    draft: false,
    ...entry,
  });
  const campaign = {
    id: "c1",
    name: "Vale do Moinho",
    description: "",
    deletedAt: null,
    tabletopId: null,
    tabletopUpdatedAt: null,
    role,
    resource: null,
    system,
    createdAt: stamp,
    updatedAt: stamp,
  };
  await storeSession(page, tokens("homebrew-systems"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/bestiary": ok({ creatures: [], tokens: [], objects: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    [`GET /catalog?system=${FANTASY}&kind=spell`]: ok({
      entries: [{ ...full(bookSpell), campaignId: null, source: "Livro" }],
    }),
    "GET /campaigns/c1/homebrew": () => ({
      status: 200,
      body: { entries: list.filter(({ draft }) => role === "master" || !draft).map(full) },
    }),
    "POST /campaigns/c1/homebrew": ({ body }) => {
      const id = `h${list.length + 1}`;
      const entry = { ...(body as Entry), id, slug: `entrada-${id}` };
      list.push(entry);
      return { status: 201, body: full(entry) };
    },
    ...Object.fromEntries(
      Array.from({ length: 12 }, (_, index) => `h${index + 1}`).map((id) => [
        `PATCH /campaigns/c1/homebrew/${id}`,
        ({ body }: { body: unknown }) => {
          const entry = list.find((each) => each.id === id)!;
          Object.assign(entry, body);
          return { status: 200, body: full(entry) };
        },
      ]),
    ),
  });
  await page.goto(path);
  return { calls, list };
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function begin(page: Page, kind: RegExp) {
  await button(page, "Criar homebrew").click();
  await page
    .getByRole("dialog", { name: "O que você quer criar?" })
    .getByRole("button", { name: kind })
    .click();
  await expect(page.getByRole("heading", { name: "Como se chama?" })).toBeVisible();
}

async function answer(page: Page, question: string, option: string) {
  await expect(page.getByRole("heading", { name: question })).toBeVisible();
  await button(page, option).click();
  await button(page, "Continuar").click();
}

test("Fantasia: uma magia passa pelo guia inteiro e abre igual depois", async ({ page }) => {
  const { list } = await open(page, FANTASY);
  await begin(page, /^Magia/);
  await page.getByRole("textbox", { name: "Nome" }).fill("Ponte de Luz");
  await button(page, "Continuar").click();
  await answer(page, "Quão forte ela é?", "3º");
  await button(page, "Completar depois").click();
  await expect(page.getByRole("link", { name: /Ponte de Luz.*Completar/ })).toBeVisible();
  await page.getByRole("link", { name: /Ponte de Luz/ }).click();
  await answer(page, "De qual escola ela é?", "Conjuração");
  await answer(page, "Quanto tempo leva para conjurar?", "Reação");
  await answer(page, "Até onde alcança?", "36 m");
  await answer(page, "Quanto tempo dura?", "1 hora");
  await page.getByRole("textbox", { name: "O que faz" }).fill("Aguenta quem você escolher.");
  await button(page, "Terminar").click();
  await expect(page.getByRole("link", { name: /Ponte de Luz.*Magia · 3º círculo/ })).toBeVisible();
  await expect(page.getByText("Completar", { exact: true })).toHaveCount(0);
  expect(list).toEqual([
    expect.objectContaining({
      kind: "spell",
      name: "Ponte de Luz",
      draft: false,
      data: expect.objectContaining({
        level: 3,
        school: "Conjuração",
        time: "Reação",
        range: "36 m",
        duration: "1 hora",
        text: "Aguenta quem você escolher.",
      }),
    }),
  ]);
  await page.getByRole("link", { name: /Ponte de Luz/ }).click();
  await page.getByText("Mais detalhes").click();
  await expect(page.getByLabel("Componentes")).toHaveValue("V, S");
});

test("baixar tudo de Zumbi e importar de volta", async ({ page }) => {
  const { list } = await open(page, "sobrevivencia-zumbi");
  await button(page, "Me dê três ideias").click();
  await button(page, "Usar esta").first().click();
  await button(page, "Pronto").click();
  await button(page, "JSON").click();
  const waiting = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Baixar tudo em JSON" }).click();
  const text = await readFile(await (await waiting).path(), "utf8");
  expect(JSON.parse(text).itens[0]).toMatchObject({ sistema: "sobrevivencia-zumbi" });

  const [original] = list;
  const name = "Trazido do arquivo";
  const copied = text.replace(JSON.stringify(original!.name), JSON.stringify(name));
  await button(page, "JSON").click();
  await page.getByRole("menuitem", { name: "Importar JSON…" }).click();
  await page.getByLabel("Ou cole o JSON aqui").fill(copied);
  await button(page, "Ver prévia").click();
  await button(page, "Importar 1").click();
  await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
  const { kind, draft, data } = original!;
  expect(list[1]).toMatchObject({ kind, name, draft, data });
});
