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
