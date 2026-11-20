import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const now = new Date().toISOString();

const campaign = {
  id: CAMPAIGN_ID,
  name: "O Segredo na Ilha",
  description: "",
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
  role: "master",
  createdAt: now,
  updatedAt: now,
};

const ownProfile = {
  userId: profile.id,
  displayName: "Mestre",
  relation: "self",
  avatarUrl: null,
  coverUrl: null,
  limits: { lines: ["Aranhas"], veils: [] },
  editable: {
    avatarAssetId: null,
    coverAssetId: null,
    showcaseCharacterIds: [],
    visibility: {
      about: "members",
      play: "members",
      discord: "masters",
      stats: "members",
      campaigns: "members",
      showcase: "members",
    },
  },
};

const player = {
  userId: "u2",
  displayName: "Caio Alves",
  relation: "master",
  avatarUrl: null,
  coverUrl: null,
  discord: "caio.alves",
  limits: { lines: ["Aranhas"], veils: [] },
};

test.beforeEach(async ({ page }) => {
  await storeSession(page, tokens("live"));
});

test("editing the profile saves the bio and the preview follows who is looking", async ({
  page,
}) => {
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /profile/details": ok(ownProfile),
    "PUT /profile/details/about": ok({ ...ownProfile, bio: "Mestre de longa data" }),
  });

  await page.goto("/perfil/editar#sobre");
  await page.getByRole("textbox", { name: "Bio" }).fill("Mestre de longa data");
  await page.getByRole("button", { name: "Salvar" }).click();

  await expect(page.getByText("Salvo")).toBeVisible();
  expect(calls.find((call) => call.path === "PUT /profile/details/about")?.body).toMatchObject({
    bio: "Mestre de longa data",
  });

  const preview = page.getByRole("complementary", { name: "Prévia do perfil" });
  await expect(preview.getByText("Aranhas")).toHaveCount(0);
  await preview.getByRole("button", { name: "Mestre" }).click();
  await expect(preview.getByText("Aranhas")).toBeVisible();
  await preview.getByRole("button", { name: "Membro" }).click();
  await expect(preview.getByText("Aranhas")).toHaveCount(0);
});

test("the master opens a player's card on the members page and goes to the profile", async ({
  page,
}) => {
  await mockApi(page, {
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /profile": ok(profile),
    [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({
      members: [
        { userId: profile.id, role: "master", displayName: "Mestre", creator: true, joinedAt: now },
        {
          userId: "u2",
          role: "player",
          displayName: "Caio Alves",
          avatarUrl: "https://example.com/caio.png",
          creator: false,
          joinedAt: now,
        },
      ],
    }),
    [`GET /campaigns/${CAMPAIGN_ID}/invites`]: ok({ invites: [] }),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [] }),
    "GET /users/u2/profile": ok(player),
  });

  await page.goto(`/campanhas/${CAMPAIGN_ID}/membros`);
  await expect(page.getByText("Gerenciar").first()).toBeVisible();
  await page.getByRole("button", { name: "Ver o perfil de Caio Alves" }).click();

  const card = page.getByRole("dialog", { name: "Perfil de Caio Alves" });
  await expect(card.getByText("Aranhas")).toBeVisible();
  await expect(card.getByText(/você vê porque é mestre/i)).toBeVisible();
  await expect(page.getByRole("button", { name: "Remover da campanha" })).toBeHidden();

  await card.getByRole("link", { name: "Ver perfil" }).click();
  await expect(page).toHaveURL(/\/perfil\/u2$/);
  await expect(page.getByRole("heading", { name: "Caio Alves" })).toBeVisible();
  await expect(page.getByRole("button", { name: /capa/ })).toHaveCount(0);
});

test("the cover can be changed or removed right on the own profile", async ({ page }) => {
  const covered = {
    ...ownProfile,
    pronouns: "ela/dela",
    coverUrl: "/capa.png",
    editable: { ...ownProfile.editable, coverAssetId: "asset-capa" },
  };
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/details": ok(covered),
    "PUT /profile/details/identity": ok({
      ...covered,
      coverUrl: null,
      editable: ownProfile.editable,
    }),
  });

  await page.goto("/perfil");
  await expect(page.getByRole("button", { name: "Trocar capa" })).toBeVisible();
  await page.getByRole("button", { name: "Tirar capa" }).click();

  await expect(page.getByRole("button", { name: "Pôr capa" })).toBeVisible();
  expect(calls.find((call) => call.path === "PUT /profile/details/identity")?.body).toEqual({
    displayName: "Mestre",
    pronouns: "ela/dela",
    discord: "",
    avatarAssetId: null,
    coverAssetId: null,
  });
});
