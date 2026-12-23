import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

test.use({ viewport: { width: 400, height: 900 } });

test("a entrada oferece login, cadastro e mesa rápida sem cliques prévios", async ({ page }) => {
  await page.goto("/");
  const panel = page.locator("#entrar");
  await expect(panel.locator('input[type="email"]')).toBeInViewport();
  await expect(panel.locator('input[type="password"]')).toBeInViewport();
  await expect(panel.getByRole("link", { name: "Continuar com o Google" })).toBeInViewport();
  await expect(panel.getByRole("link", { name: "Abrir mesa sem conta" })).toHaveAttribute(
    "href",
    "/guest",
  );
  await expect(panel.getByRole("link", { name: "Criar conta" })).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(panel.locator('input[type="email"]')).toBeInViewport();
  await expect(panel.getByRole("link", { name: "Continuar com o Google" })).toBeInViewport();
  await page.locator('header a[href="#entrar"]').click();
  await expect(panel.getByRole("link", { name: "Esqueci a senha" })).toBeVisible();
});

async function prepareForge(page: import("@playwright/test").Page) {
  const user = { ...profile, playStyle: "both" };
  const campaign = {
    id: "c1",
    name: "A Longa Noite das Lanternas Apagadas",
    description: null,
    deletedAt: null,
    tabletopId: "t1",
    tabletopUpdatedAt: profile.updatedAt,
    role: "master",
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
  const document = {
    id: "d1",
    campaignId: campaign.id,
    uploadedBy: profile.id,
    title: "Retrato do arquivo de investigação da campanha",
    kind: "image",
    contentType: "image/png",
    sizeBytes: 4300,
    createdAt: profile.createdAt,
    shared: false,
  };
  await storeSession(page, tokens("forge", user));
  await mockApi(page, {
    "GET /profile": ok(user),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/forge": ok({ documents: [document], canEdit: true, expiresInSeconds: 3600 }),
    "GET /campaigns/c1/members": ok({ members: [] }),
  });
}
test("a Forja no celular alterna colunas e abre o menu do documento privado", async ({ page }) => {
  await prepareForge(page);
  await page.goto("/campanhas/c1/forja");
  await page.getByText("Só você · 1").click();
  await expect(page.locator('[data-side="shared"]')).toBeHidden();
  const trigger = page.getByRole("button", { name: /Opções de Retrato/ });
  await trigger.click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect
    .poll(() =>
      menu.evaluate((element) => {
        const { left, right } = element.getBoundingClientRect();
        return left >= 0 && right <= innerWidth;
      }),
    )
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("baixar e reabrir um projeto preserva as camadas e mantém a prévia aberta", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await prepareForge(page);
  await page.goto("/campanhas/c1/forja/editor?modelo=carta-lacrada");
  const download = async () => {
    await page.getByRole("button", { name: "Menu do editor" }).click();
    await page.getByRole("menuitem", { name: "Baixar…" }).click();
    const dialog = page.getByRole("dialog", { name: "Baixar documento" });
    await dialog.getByLabel("Formato").selectOption("forja");
    const file = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Baixar projeto" }).click();
    const result = await file;
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    return result.path();
  };
  const original = await download();
  const { readFile } = await import("node:fs/promises");
  const buffer = await readFile(original);
  const before = JSON.parse(buffer.toString()).design.objects;
  expect(before.length).toBeGreaterThan(0);
  await page
    .locator('input[accept=".forja"]')
    .setInputFiles({ name: "Cópia.forja", mimeType: "application/json", buffer });
  await page.getByRole("alertdialog").getByRole("button", { name: "Abrir projeto" }).click();
  await expect(page.getByLabel("Nome do documento")).toHaveValue("Cópia");
  const after = JSON.parse(await readFile(await download(), "utf8")).design.objects;
  expect(after).toHaveLength(before.length);
  expect(after.map((o: { type: string }) => o.type)).toEqual(
    before.map((o: { type: string }) => o.type),
  );
});
