import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens, type MockHandler } from "./support";

const player = { ...profile, id: "user-player", displayName: "Jogador" };
const stamps = { createdAt: profile.createdAt, updatedAt: profile.updatedAt };

const campaign = {
  id: "c1",
  name: "Mansão",
  description: null,
  deletedAt: null,
  tabletopId: "t1",
  tabletopUpdatedAt: null,
  resource: "pe",
  role: "player",
  ...stamps,
};

const tabletop = {
  id: "t1",
  campaignId: "c1",
  name: "Mansão",
  revision: 1,
  snapshotUpdatedAt: null,
  previousSnapshotAt: null,
  deletedAt: null,
  ...stamps,
};

const agent = {
  id: "ficha-1",
  ownerId: player.id,
  campaignId: "c1",
  name: "Helena",
  playerName: "Jogador",
  system: "ordem",
  imageAssetId: null,
  revision: 1,
  vitalsRevision: 1,
  data: { vitals: { pv: 12, pe: 4, san: 10, pd: 0 }, attributes: { pre: 3 } },
  notes: null,
  deletedAt: null,
  ...stamps,
};

const saveRoll: MockHandler = ({ body }) => {
  const request = body as { sides: number; count: number; label: string; mode: string };
  const rolls = Array.from({ length: request.count }, () => 3);
  return {
    status: 201,
    body: {
      id: `r-${request.sides}`,
      characterId: agent.id,
      characterName: agent.name,
      campaignId: "c1",
      userId: player.id,
      label: request.label,
      sides: request.sides,
      modifier: 0,
      mode: request.mode,
      rolls,
      total: 3 * request.count,
      createdAt: profile.createdAt,
    },
  };
};

async function openAsPlayer(page: Page, path: string, characters: object[]) {
  await storeSession(page, tokens("dice", player));
  const calls = await mockApi(page, {
    "GET /profile": ok(player),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /characters": ok({ characters }),
    "GET /characters?campaignId=c1": ok({ characters }),
    "GET /characters/ficha-1": ok(agent),
    "GET /characters/ficha-1/rolls": ok({ rolls: [] }),
    "POST /characters/ficha-1/rolls": saveRoll,
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    "GET /tabletops/t1": ok(tabletop),
    "GET /tabletops/t1/forge": ok({ documents: [] }),
  });
  await page.goto(path);
  return calls;
}

async function rollMixedDice(page: Page) {
  await page.getByRole("button", { name: "Dados", exact: true }).click();
  const dice = page.getByRole("dialog", { name: "Rolar dados" });
  await dice.getByRole("button", { name: "Acrescentar d6" }).click();
  await dice.getByRole("button", { name: "Acrescentar d6" }).click();
  await dice.getByRole("button", { name: "Acrescentar d8" }).click();
  await dice.getByRole("button", { name: "Rolar 2d6 + 1d8" }).click();
  return dice;
}

for (const { place, path } of [
  { place: "na tela dos jogadores", path: "/mesa/t1/jogadores" },
  { place: "na ficha", path: "/fichas/ficha-1" },
]) {
  test(`o jogador rola qualquer dado ${place} e a rolagem vai para o servidor`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const calls = await openAsPlayer(page, path, [agent]);
    const dice = await rollMixedDice(page);
    await expect(dice.getByText("9", { exact: true })).toBeVisible();
    const sent = calls.filter((call) => call.path === "POST /characters/ficha-1/rolls");
    expect(sent.map((call) => call.body)).toEqual([
      expect.objectContaining({ sides: 6, count: 2, mode: "sum" }),
      expect.objectContaining({ sides: 8, count: 1, mode: "sum" }),
    ]);
  });
}

test("quem ainda não tem ficha rola só para si", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openAsPlayer(page, "/mesa/t1/jogadores", []);
  const dice = await rollMixedDice(page);
  await expect(dice.getByText("2d6+1d8")).toBeVisible();
  await expect(dice.getByText("a rolagem aparece só para você")).toBeVisible();
});
