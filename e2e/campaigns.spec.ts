import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN = "a".repeat(64);
const now = new Date().toISOString();

const campaign = {
  id: CAMPAIGN_ID,
  name: "O Segredo na Ilha",
  description: "Investigação na ilha de Santo Berço.",
  deletedAt: null,
  tabletopId: TABLETOP_ID,
  tabletopUpdatedAt: now,
  createdAt: now,
  updatedAt: now,
};

const tabletop = {
  id: TABLETOP_ID,
  campaignId: CAMPAIGN_ID,
  name: "Mansão, térreo",
  revision: 3,
  snapshotUpdatedAt: now,
  deletedAt: null,
  previousSnapshotAt: null,
  createdAt: now,
  updatedAt: now,
};

const members = [
  { userId: profile.id, role: "master", displayName: "Mestre", creator: true, joinedAt: now },
  { userId: "user-2", role: "player", displayName: "Beto", creator: false, joinedAt: now },
];

const folderApi = {
  "GET /campaigns": ok({ campaigns: [campaign] }),
  "GET /profile": ok(profile),
  [`GET /tabletops/${TABLETOP_ID}`]: ok(tabletop),
  [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({ members }),
  [`GET /campaigns/${CAMPAIGN_ID}/invites`]: ok({ invites: [] }),
};

test.beforeEach(async ({ page }) => {
  await storeSession(page, tokens("live"));
});

test("pulling a folder from the drawer shows its table, members and invites", async ({ page }) => {
  await mockApi(page, folderApi);

  await page.goto("/campanhas");
  await page.getByRole("link", { name: /O Segredo na Ilha/ }).click();

  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}$`));
  const folder = page.locator(`#pasta-${CAMPAIGN_ID}`);
  await expect(folder.getByText("Mansão, térreo")).toBeVisible();
  await expect(folder.getByRole("region", { name: "Membros" })).toContainText("Beto");
  await expect(folder.getByRole("region", { name: "Convites" })).toBeVisible();
});

test("a signed-in player accepts an invite and lands in the campaign", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    [`GET /invites/${TOKEN}`]: ok({ status: "pending", campaignName: "O Segredo na Ilha" }),
    [`POST /invites/${TOKEN}/accept`]: ok({ campaignId: CAMPAIGN_ID, alreadyMember: false }),
  });

  await page.goto(`/convite/${TOKEN}`);
  await page.getByRole("button", { name: "Aceitar convite" }).click();

  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}$`));
});
