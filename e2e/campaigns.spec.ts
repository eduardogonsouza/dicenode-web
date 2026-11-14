import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN = "a".repeat(64);
const CHARACTER_ID = "f6f6f6f6-0000-4000-8000-000000000001";
const HOMEBREW_ID = "abababab-0000-4000-8000-000000000001";
const catalog = JSON.parse(
  readFileSync(new URL("./fixtures/catalog.json", import.meta.url), "utf8"),
) as { entries: unknown[] };
const now = new Date().toISOString();

const campaign = {
  id: CAMPAIGN_ID,
  name: "O Segredo na Ilha",
  description: "Investigação na ilha de Santo Berço.",
  deletedAt: null,
  tabletopId: TABLETOP_ID,
  tabletopUpdatedAt: now,
  role: "master",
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
  await folder.getByRole("link", { name: "Membros e convites" }).click();
  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}/membros$`));
  await expect(folder.getByRole("region", { name: "Membros" })).toContainText("Beto");
  await expect(folder.getByRole("region", { name: "Convites" })).toBeVisible();
});

test("a signed-in player accepts an invite and lands on their agent", async ({ page }) => {
  await mockApi(page, {
    ...folderApi,
    "GET /campaigns": ok({ campaigns: [{ ...campaign, role: "player" }] }),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [] }),
    [`GET /invites/${TOKEN}`]: ok({ status: "pending", campaignName: "O Segredo na Ilha" }),
    [`POST /invites/${TOKEN}/accept`]: ok({ campaignId: CAMPAIGN_ID, alreadyMember: false }),
  });

  await page.goto(`/convite/${TOKEN}`);
  await page.getByRole("button", { name: "Aceitar convite" }).click();

  await expect(page).toHaveURL(new RegExp(`/campanhas/${CAMPAIGN_ID}/meu-agente$`));
  const folder = page.locator(`#pasta-${CAMPAIGN_ID}`);
  await expect(folder.getByText("Você ainda não tem agente nesta campanha")).toBeVisible();
  await expect(folder.getByRole("link", { name: "Criar agente" })).toHaveAttribute(
    "href",
    `/fichas/nova?campanha=${CAMPAIGN_ID}`,
  );
  await expect(folder.getByRole("link", { name: "Bestiário" })).toHaveCount(0);
});

test("the master creates homebrew and a campaign sheet finds it in the drawer", async ({
  page,
}) => {
  const stored: unknown[] = [];
  const agent = {
    id: CHARACTER_ID,
    ownerId: profile.id,
    campaignId: CAMPAIGN_ID,
    name: "Agatha Volkova",
    playerName: "Bia",
    system: "ordem-paranormal",
    imageAssetId: null,
    revision: 1,
    data: {
      v: 1,
      attributes: { agi: 2, for: 1, int: 1, pre: 2, vig: 2 },
      klass: { id: "combatente", label: "Combatente" },
      progression: { nex: 5 },
    },
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await mockApi(page, {
    ...folderApi,
    [`GET /campaigns/${CAMPAIGN_ID}/homebrew`]: () => ({
      status: 200,
      body: { entries: stored },
    }),
    [`POST /campaigns/${CAMPAIGN_ID}/homebrew`]: ({ body }) => {
      const draft = body as { kind: string; name: string; data: Record<string, unknown> };
      const entry = {
        ...draft,
        id: HOMEBREW_ID,
        slug: HOMEBREW_ID,
        source: "campanha",
        ownerId: profile.id,
        campaignId: CAMPAIGN_ID,
      };
      stored.push(entry);
      return { status: 201, body: entry };
    },
    [`GET /characters/${CHARACTER_ID}`]: ok(agent),
    [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: () => ({
      status: 200,
      body: { entries: [...catalog.entries, ...stored] },
    }),
  });

  await page.goto(`/campanhas/${CAMPAIGN_ID}/homebrew`);
  await page.getByRole("button", { name: "Criar homebrew" }).click();
  const dialog = page.getByRole("dialog", { name: "Criar homebrew" });
  await dialog.getByRole("button", { name: "Arma", exact: true }).click();
  await dialog.getByLabel("Nome").fill("Lança de osso");
  await dialog.getByRole("button", { name: "Criar" }).click();
  await expect(page.getByRole("article", { name: "Lança de osso" })).toContainText(
    "Arma da campanha",
  );

  await page.goto(`/fichas/${CHARACTER_ID}`);
  await page.getByRole("button", { name: "Arma do catálogo" }).click();
  const weapons = page.getByRole("dialog", { name: "Arma do catálogo" });
  await expect(weapons.getByRole("article", { name: "Lança de osso" })).toContainText(
    "Arma da campanha",
  );
});
