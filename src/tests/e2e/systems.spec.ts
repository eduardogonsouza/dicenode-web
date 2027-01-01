import { expect, test, type Page } from "@playwright/test";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const campaignOf = (
  system: string,
  name = "Vale do Moinho",
  id = "c1",
  rules: Record<string, string> = {},
) => ({
  id,
  name,
  description: null,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "master",
  resource: null,
  rules,
  system,
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

async function open(page: Page, path: string, campaigns: ReturnType<typeof campaignOf>[]) {
  const record = freeCharacter({ name: "Ficha sem nome" });
  const sent: Record<string, unknown>[] = [];
  await storeSession(page, tokens("systems"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": () => ({ status: 200, body: { campaigns } }),
    "GET /characters": ok({ characters: [] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /campaigns/c1/homebrew": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    ...freeCharacterApi(record),
    "POST /campaigns": ({ body }) => {
      const draft = body as { name: string; system: string };
      sent.push(draft);
      campaigns.push(campaignOf(draft.system, draft.name));
      return { status: 201, body: campaigns.at(-1) };
    },
    "POST /characters": ({ body }) => {
      const draft = body as { campaignId: string | null; data: Record<string, unknown> };
      sent.push(draft);
      record.campaignId = draft.campaignId;
      Object.assign(record.data, draft.data);
      return { status: 201, body: record };
    },
  });
  await page.goto(path);
  return sent;
}

test("na campanha Livre, o guia guarda o rascunho e cada botão cria uma ficha só", async ({
  page,
}) => {
  const campaigns = [
    campaignOf("livre"),
    campaignOf("livre", "Navios de Vidro", "c2", { modelo: "herois" }),
  ];
  const sent = await open(page, "/fichas/nova?campanha=c1", campaigns);
  const footer = page.locator("main footer");
  const model = (name: string) =>
    page.getByRole("list", { name: "Modelos" }).getByRole("button", { name });
  await expect(footer.getByRole("button", { name: "Barras e números" })).toBeDisabled();
  await model("Heróis").click();
  await footer.getByRole("button", { name: "Barras e números" }).click();
  await page.getByRole("textbox", { name: "Energia" }).fill("15");
  await page.getByRole("textbox", { name: "Energia" }).blur();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Energia" })).toHaveValue("15");
  expect(sent).toHaveLength(0);
  const drafts = await page.evaluate(() =>
    Object.keys(localStorage).filter((key) => key.startsWith("dicenode-wizard")),
  );
  expect(drafts).toEqual(["dicenode-wizard-livre:c1"]);

  await footer.getByRole("button", { name: "Modelo" }).click();
  await model("Vazio").click();
  await page.getByRole("button", { name: "Manter" }).click();
  await expect(model("Heróis")).toHaveAttribute("aria-pressed", "true");
  for (const step of ["Barras e números", "Rolagens", "Quem é"]) {
    await footer.getByRole("button", { name: step }).click();
  }
  await page.getByLabel("Nome do agente").fill("Bia");
  await footer.getByRole("button", { name: "Criar agente" }).dblclick();
  await expect(page.getByRole("region", { name: "Barras" })).toContainText("Energia");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    name: "Bia",
    system: "livre",
    campaignId: "c1",
    data: { vitals: { vida: 20, energia: 15 } },
  });

  await page.goto("/fichas/nova?campanha=c1");
  await expect(model("Heróis")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Ficha em branco" }).dblclick();
  await expect(page).toHaveURL(/fichas\/2/);
  expect(sent).toHaveLength(2);
  expect(sent[1]).toMatchObject({
    name: "Ficha sem nome",
    system: "livre",
    campaignId: "c1",
    data: { bars: [{ name: "Vida" }] },
  });

  await page.goto("/fichas/nova?campanha=c2");
  await expect(model("Heróis")).toHaveAttribute("aria-pressed", "true");
  await expect(footer.getByRole("button", { name: "Barras e números" })).toBeEnabled();
  await model("Investigação").click();
  await page.reload();
  await expect(model("Investigação")).toHaveAttribute("aria-pressed", "true");
});
