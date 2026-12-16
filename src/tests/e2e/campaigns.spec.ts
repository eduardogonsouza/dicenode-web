import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const stamp = "2026-12-01T00:00:00Z";

const campaign = {
  id: "c1",
  name: "Sangue nas Trilhas",
  description: "Investigação em Santo Berço.",
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: stamp,
  role: "master",
  createdAt: stamp,
  updatedAt: stamp,
};

const member = (userId: string, role: string, displayName: string, creator = false) => ({
  userId,
  role,
  displayName,
  creator,
  joinedAt: stamp,
});

const members = [
  member(profile.id, "master", "Mestre", true),
  member("u2", "player", "Joana"),
  member("u3", "player", "Rafael"),
];

async function openCampaign(page: Page, path: string) {
  await storeSession(page, tokens("campaigns"));
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/members": ok({ members }),
    "GET /campaigns/c1/invites": ok({
      invites: [{ id: "i1", email: null, status: "pending", expiresAt: stamp, createdAt: stamp }],
    }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
  });
  await page.goto(path);
}

test("o grupo da página da campanha usa cartões sem moldura separados por linha", async ({
  page,
}) => {
  await openCampaign(page, "/campanhas/c1");
  const group = page.getByRole("region", { name: "Grupo" });
  const items = group.getByRole("listitem");
  await expect(items).toHaveCount(4);
  const card = items.first().locator(":scope > div");
  await expect(card).toHaveCSS("border-top-width", "0px");
  await expect(card).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(card).toHaveCSS("padding-left", "0px");
  await expect(items.first()).toHaveCSS("border-bottom-width", "1px");
  await expect(items.last()).toHaveCSS("border-bottom-width", "0px");
  await expect(items.last()).toContainText("1 convite esperando");
  const title = page.getByRole("heading", { level: 1, name: campaign.name });
  const size = await title.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  expect(size).toBeGreaterThanOrEqual(30);
  expect(size).toBeLessThanOrEqual(46);
});

test("Membros abre o Gerenciar no cartão e o guia ocupa a coluna lateral", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openCampaign(page, "/campanhas/c1/membros");
  const count = page.getByRole("list", { name: "Resumo do grupo" }).locator("li > span").first();
  await expect(count).toHaveCSS("font-variant-numeric", "tabular-nums");
  const remove = page.getByRole("button", { name: "Remover da campanha" }).first();
  await expect(remove).toBeHidden();
  const manage = page.getByRole("button", { name: "Gerenciar" }).first();
  await manage.click();
  await expect(manage).toHaveAttribute("aria-expanded", "true");
  await expect(manage).toHaveCSS("background-color", "rgba(176, 38, 255, 0.15)");
  await expect(remove).toBeVisible();
  await manage.click();
  await expect(remove).toBeHidden();
  const layout = page.getByRole("region", { name: "Grupo da campanha" }).locator("..");
  const columns = () =>
    layout.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(" ").length);
  expect(await columns()).toBe(2);
  await page.getByRole("button", { name: "Esconder" }).click();
  expect(await columns()).toBe(1);
  await page.locator("summary").filter({ hasText: "Convidar jogador" }).click();
  const email = page.locator("label").filter({ hasText: "Link só para um e-mail" });
  await email.click();
  await expect(email).toHaveCSS("border-top-color", "rgb(176, 38, 255)");
  await expect(page.getByLabel("E-mail do jogador")).toBeVisible();
});
