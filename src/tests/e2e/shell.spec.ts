import { expect, test, type Locator, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const stamp = "2026-12-01T00:00:00Z";

const campaign = (id: string, name: string, role: string) => ({
  id,
  name,
  description: null,
  deletedAt: null,
  tabletopId: `t-${id}`,
  tabletopUpdatedAt: stamp,
  role,
  createdAt: stamp,
  updatedAt: stamp,
});

const first = campaign(
  "c1",
  "A Longa Noite das Lanternas Apagadas na Serra de Santo Berço",
  "master",
);
const second = campaign("c2", "Sangue nas Trilhas", "player");

async function openShell(page: Page, path: string, playStyle: string | null = "both") {
  const user = { ...profile, displayName: "Maria Eduarda Albuquerque de Vasconcelos", playStyle };
  await storeSession(page, tokens("shell", user));
  await mockApi(page, {
    "GET /profile": ok(user),
    "GET /profile/details": ok({
      userId: user.id,
      displayName: user.displayName,
      relation: "self",
      avatarUrl: null,
      coverUrl: null,
      pronouns: "ela/dela",
      stats: { rolls: 3, naturalTwenties: 1 },
    }),
    "GET /storage": ok({ usedBytes: 120_000_000, quotaBytes: 500_000_000 }),
    "GET /campaigns": ok({ campaigns: [first, second] }),
    "GET /campaigns/c1": ok(first),
    "GET /campaigns/c2": ok(second),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/invites": ok({ invites: [] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /campaigns/c2/members": ok({ members: [] }),
    "GET /campaigns/c2/rolls": ok({ rolls: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /characters?campaignId=c2": ok({ characters: [] }),
  });
  await page.goto(path);
}

async function rect(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box ?? { x: 0, y: 0, width: 0, height: 0 };
}

test("no celular a barra do pé não cobre o conteúdo e o Mais lista todas as páginas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await openShell(page, "/campanhas");
  const bar = page.getByRole("navigation", { name: "Principal" });
  const barBox = await rect(bar);
  expect(barBox.y + barBox.height).toBe(800);
  const main = page.locator("#conteudo");
  const padding = await main.evaluate((node) => parseFloat(getComputedStyle(node).paddingBottom));
  expect(padding).toBeGreaterThanOrEqual(barBox.height);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  const item = bar.getByRole("link", { name: "Campanhas" });
  await expect(item).toHaveCSS("min-height", "54px");
  await expect(item).toHaveAttribute("aria-current", "page");

  await bar.getByRole("button", { name: "Mais" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet).toBeVisible();
  const pages = sheet.getByRole("navigation", { name: "Mais páginas" });
  await expect(pages.getByRole("link", { name: "Campanhas" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(pages.getByRole("link", { name: "Lixeira" })).toHaveCSS("min-height", "44px");
  await expect(sheet.getByRole("button", { name: "Sair da conta" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});
