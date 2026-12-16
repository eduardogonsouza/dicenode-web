import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

test.use({ viewport: { width: 400, height: 900 } });

test("a entrada alterna entre autenticação e mesa rápida", async ({ page }) => {
  await page.goto("/");
  const quick = page.getByRole("tab", { name: "Mesa rápida" });
  await quick.click();
  await expect(quick).toHaveAttribute("aria-selected", "true");
  await expect(quick).not.toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("link", { name: "Abrir mesa rápida" })).toBeVisible();
  await page.getByRole("tab", { name: "Entrar" }).click();
  await expect(panel.getByRole("link", { name: "Esqueci a senha" })).toBeVisible();
});

test("a Forja no celular alterna colunas e abre o menu do documento privado", async ({ page }) => {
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
