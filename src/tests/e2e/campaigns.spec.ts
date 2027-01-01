import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens, type MockHandler } from "./support";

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

const fantasyCampaign = {
  id: "c2",
  name: "Mina Perdida",
  description: null as string | null,
  system: "fantasia-5e",
  rules: {} as Record<string, string>,
  deletedAt: null,
  tabletopId: null,
  tabletopUpdatedAt: null,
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
  member("u2", "player", "Ana"),
  member("u3", "player", "Rafael"),
];

const agent = {
  id: "ch1",
  ownerId: "u2",
  campaignId: "c1",
  name: "Iara Monteiro",
  playerName: "Ana",
  system: "ordem",
  imageAssetId: null,
  revision: 1,
  vitalsRevision: 0,
  data: { progression: { nex: 35 }, vitals: { pv: 12, pe: 4, san: 9, pd: 0 } },
  notes: null,
  deliveredUnseen: false,
  deletedAt: null,
  createdAt: stamp,
  updatedAt: stamp,
};

const snapshot = {
  version: 3,
  title: "Mansão",
  activeSceneId: "s1",
  playerSceneId: "s1",
  shownToPlayers: false,
  scenes: [
    { id: "s1", name: "Recepção" },
    { id: "s2", name: "Porão" },
  ],
};

const forgeDocument = (id: string, title: string, shared: boolean) => ({
  id,
  campaignId: "c1",
  uploadedBy: profile.id,
  title,
  kind: "image",
  contentType: "image/png",
  sizeBytes: 1200,
  createdAt: stamp,
  shared,
});

const invite = {
  id: "i1",
  email: "tomas@exemplo.org",
  status: "pending",
  expiresAt: stamp,
  createdAt: stamp,
};

async function openCampaign(
  page: Page,
  path: string,
  {
    opened = campaign,
    routes = {},
  }: { opened?: object; routes?: Record<string, MockHandler> } = {},
) {
  await storeSession(page, tokens("campaigns"));
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [opened] }),
    "GET /campaigns/c1": ok(opened),
    "GET /campaigns/c1/members": ok({ members }),
    "GET /campaigns/c1/invites": ok({ invites: [invite] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /campaigns/c1/forge": ok({
      documents: [
        forgeDocument("d1", "Carta da Dona Lúcia", true),
        forgeDocument("d2", "Laudo guardado", false),
      ],
      canEdit: true,
      expiresInSeconds: 3600,
    }),
    "GET /characters?campaignId=c1": ok({ characters: [agent] }),
    "GET /catalog": ok({ entries: [] }),
    "GET /catalog?campaignId=c1": ok({ entries: [] }),
    "GET /tabletops/t1": ok({ ...tabletop, snapshot: undefined }),
    "GET /tabletops/t1/snapshot": ok(tabletop),
    "GET /tabletops/t1/forge": ok({ documents: [], canEdit: true, expiresInSeconds: 3600 }),
    "GET /library/tokens": ok({ items: [] }),
    "GET /library/objects": ok({ items: [] }),
    "GET /bestiary": ok({ creatures: [] }),
    ...routes,
  });
  await page.goto(path);
  return calls;
}

const tabletop = {
  id: "t1",
  campaignId: "c1",
  name: "Mansão",
  revision: 1,
  snapshotUpdatedAt: stamp,
  previousSnapshotAt: null,
  deletedAt: null,
  createdAt: stamp,
  updatedAt: stamp,
  snapshot,
};

test("a Visão geral do mestre mostra cenas, grupo e o que os jogadores já têm", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  let savedFantasy = { ...fantasyCampaign };
  const calls = await openCampaign(page, "/campanhas/c1", {
    routes: {
      "GET /campaigns": () => ({ status: 200, body: { campaigns: [campaign, savedFantasy] } }),
      "GET /campaigns/c2": () => ({ status: 200, body: savedFantasy }),
      "GET /campaigns/c2/members": ok({ members }),
      "GET /campaigns/c2/invites": ok({ invites: [] }),
      "GET /campaigns/c2/rolls": ok({ rolls: [] }),
      "GET /campaigns/c2/forge": ok({ documents: [], canEdit: true, expiresInSeconds: 3600 }),
      "GET /characters?campaignId=c2": ok({ characters: [] }),
      "GET /catalog?campaignId=c2": ok({ entries: [] }),
      "PATCH /campaigns/c2": ({ body }) => {
        const sent = body as {
          name: string;
          description: string | null;
          rules?: Record<string, string>;
        };
        savedFantasy = { ...savedFantasy, ...sent, rules: sent.rules ?? savedFantasy.rules };
        return { status: 200, body: savedFantasy };
      },
    },
  });
  const group = page.getByRole("region", { name: "Grupo", exact: true });
  await expect(group.getByRole("link", { name: /Iara Monteiro/ })).toHaveAttribute(
    "href",
    "/fichas/ch1",
  );
  await expect(group.getByRole("listitem").filter({ hasText: "Rafael" })).toContainText(
    "Ainda não criou o agente",
  );
  await expect(group).toContainText("1 convite esperando");
  const clues = page.getByRole("region", { name: "Os jogadores já têm" });
  await expect(clues.getByRole("listitem")).toHaveText(["Carta da Dona Lúcia"]);

  const scenes = page.getByRole("region", { name: "Cenas" });
  await expect(scenes.getByRole("listitem").filter({ hasText: "Recepção" })).toContainText(
    "Última aberta",
  );
  await scenes.getByRole("link", { name: /Porão/ }).click();
  await expect(page).toHaveURL(/\/mesa\/t1$/);
  await expect(page.getByRole("tab", { name: /Porão/ })).toHaveAttribute("aria-selected", "true");

  await page.goto("/campanhas/c2");
  await page.getByRole("button", { name: "Opções de Mina Perdida" }).click();
  await page.getByRole("menuitem", { name: "Editar campanha" }).click();
  const dialog = page.getByRole("dialog", { name: "Editar campanha" });
  await expect(dialog.getByRole("button", { name: "Dobrar os dados" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dialog.getByRole("button", { name: "Dados normais mais o máximo" }).click();
  await dialog.getByRole("button", { name: "Salvar" }).click();
  await expect(dialog).toHaveCount(0);
  const patch = calls.find(({ path }) => path === "PATCH /campaigns/c2");
  expect(patch?.body).toEqual({
    name: "Mina Perdida",
    description: null,
    rules: { critico: "maximo" },
  });
});

test("Membros troca o papel na linha e volta atrás quando a API recusa", async ({ page }) => {
  let role = "player";
  let refuse = false;
  const calls = await openCampaign(page, "/campanhas/c1/membros", {
    routes: {
      "GET /campaigns/c1/members": () => ({
        status: 200,
        body: {
          members: members.map((entry) => (entry.userId === "u2" ? { ...entry, role } : entry)),
        },
      }),
      "PATCH /campaigns/c1/members/u2": ({ body }) => {
        if (refuse) {
          return { status: 409, body: { error: { code: "conflict", message: "último mestre" } } };
        }
        role = (body as { role: string }).role;
        return { status: 200, body: { ...members[1], role } };
      },
      "DELETE /campaigns/c1/members/u3": () => ({ status: 204 }),
    },
  });
  const people = page.getByRole("region", { name: "Na campanha" });
  const select = people.getByLabel("Papel de Ana");
  await expect(select).toHaveValue("player");
  await expect(people.getByLabel("Papel de Mestre")).toHaveCount(0);
  await expect(people.getByRole("listitem")).toHaveCount(4);
  await expect(people.getByRole("listitem").last()).toContainText("tomas@exemplo.org");
  await expect(people.getByRole("button", { name: "Cancelar convite" })).toBeVisible();

  await select.selectOption("master");
  await expect
    .poll(() => calls.find(({ path }) => path.startsWith("PATCH"))?.body)
    .toEqual({ role: "master" });
  await expect(select).toBeEnabled();
  await expect(select).toHaveValue("master");
  refuse = true;
  await select.selectOption("player");
  await expect(people.getByRole("alert")).toContainText("pelo menos um mestre");
  await expect(select).toHaveValue("master");

  await people.getByRole("button", { name: "Opções de Rafael" }).click();
  await page.getByRole("menuitem", { name: "Remover da campanha" }).click();
  expect(calls.some(({ path }) => path.startsWith("DELETE"))).toBe(false);
  await page.getByRole("button", { name: "Remover", exact: true }).click();
  await expect.poll(() => calls.some(({ path }) => path.startsWith("DELETE"))).toBe(true);
});
