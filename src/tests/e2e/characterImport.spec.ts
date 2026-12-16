import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const sheet = {
  name: "Helena de Albuquerque e Vasconcelos",
  player: "Rafael",
  nex: "55%",
  currentPv: 20,
  maxPv: 40,
  powers: [{ name: "Memórias de uma investigação muito longa" }],
  inventory: [{ name: "Expedição".repeat(15) }, { name: "Mapa" }, { name: "Mapa" }],
};

test("a importação permite corrigir o link e exige consentimento a cada prévia", async ({ page }) => {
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
  await dialog.getByRole("button", { name: "Usar outro link" }).click();
  await search(link);
  await expect(create).toBeDisabled();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  expect(calls.some((call) => call.path === "POST /characters")).toBe(false);
});
