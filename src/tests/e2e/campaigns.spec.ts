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

test("a campanha mais recente fica em destaque e some quando a pessoa busca", async ({ page }) => {
  const played = {
    ...campaign,
    id: "c2",
    name: "O Segredo na Floresta",
    role: "player",
    tabletopId: "t2",
  };
  const bare = { ...campaign, id: "c3", name: "A Vigília", tabletopId: null };
  const latest = { ...campaign, tabletopUpdatedAt: "2026-12-20T00:00:00Z" };
  await openCampaign(page, "/campanhas", {
    routes: { "GET /campaigns": ok({ campaigns: [bare, played, latest] }) },
  });
  const highlight = page.getByRole("region", { name: campaign.name });
  await expect(highlight.getByRole("link", { name: "Continuar a mesa" })).toHaveAttribute(
    "href",
    "/mesa/t1",
  );
  await expect(highlight).toContainText("2 jogadores");
  const cards = page.locator("main").getByRole("group", { name: /^Ações de / });
  await expect(cards).toHaveCount(2);
  await expect(
    page
      .getByRole("group", { name: "Ações de A Vigília" })
      .getByRole("link", { name: "Criar a mesa" }),
  ).toHaveAttribute("href", "/campanhas/c3");
  await expect(
    page.getByRole("group", { name: "Ações de O Segredo na Floresta" }).getByRole("link", {
      name: "Entrar na mesa",
    }),
  ).toHaveAttribute("href", "/mesa/t2/jogadores");

  await page.getByRole("button", { name: "Jogo", exact: true }).click();
  await expect(highlight).toHaveCount(0);
  await expect(cards).toHaveCount(1);
  await page.getByRole("button", { name: "Todas", exact: true }).click();
  await page.getByLabel("Procurar nas campanhas").fill("trilhas");
  await expect(highlight).toHaveCount(0);
  await expect(page.getByRole("group", { name: `Ações de ${campaign.name}` })).toBeVisible();
  await expect(cards).toHaveCount(1);
});

test("a Visão geral do mestre mostra cenas, grupo e o que os jogadores já têm", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCampaign(page, "/campanhas/c1");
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
});

const nextFriday = () => {
  const date = new Date();
  date.setDate(date.getDate() + ((5 - date.getDay() + 7) % 7 || 7));
  date.setHours(20, 0, 0, 0);
  return date;
};

const typedDate = (date: Date) => {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T20:00`;
};

function sessionRoutes(start: { at: string | null; answers: object[] }, opened: object) {
  let session = start;
  const reply = () => ({ status: 200, body: session });
  return {
    "GET /campaigns": () => ({
      status: 200,
      body: { campaigns: [{ ...opened, nextSessionAt: session.at }] },
    }),
    "GET /campaigns/c1/session": reply,
    "PUT /campaigns/c1/session": ({ body }) => {
      session = { at: (body as { at: string | null }).at, answers: [] };
      return reply();
    },
    "PUT /campaigns/c1/session/answer": ({ body }) => {
      session = { ...session, answers: [{ userId: profile.id, ...(body as object) }] };
      return reply();
    },
    "GET /campaigns/c1/tasks": ok({ tasks: [] }),
  } satisfies Record<string, MockHandler>;
}

test("o mestre marca o dia, vê quem confirmou e copia o lembrete", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const friday = nextFriday();
  const label = friday.getTime() - Date.now() > 6 * 86_400_000 ? /, 20h$/ : /^(Sexta|Amanhã), 20h$/;
  const routes = sessionRoutes({ at: null, answers: [] }, campaign);
  const calls = await openCampaign(page, "/campanhas/c1", { routes });
  const panel = page.getByRole("region", { name: "Próxima sessão" });
  await panel.getByRole("button", { name: "Marcar o dia" }).click();
  await panel.getByLabel("Dia e hora").fill("2020-01-01T20:00");
  await panel.getByRole("button", { name: "Salvar" }).click();
  await expect(panel.getByRole("alert")).toContainText("ainda não passou");
  await panel.getByLabel("Dia e hora").fill(typedDate(friday));
  await panel.getByRole("button", { name: "Salvar" }).click();
  await expect(panel.getByRole("time")).toHaveText(label);
  await expect(panel).toContainText("Ninguém respondeu ainda.");
  expect(calls.filter(({ path }) => path === "PUT /campaigns/c1/session")).toMatchObject([
    { body: { at: friday.toISOString() } },
  ]);

  await panel.getByRole("button", { name: "Copiar lembrete" }).click();
  await expect(page.getByText("Lembrete copiado.")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(
    /^Sangue nas Trilhas\s+Próxima sessão: sexta-feira, .+, 20h\s+http.+\/campanhas\/c1$/,
  );

  await page.goto("/campanhas");
  await expect(page.getByRole("region", { name: campaign.name })).toContainText(
    /Próxima sessão: .+, 20h/,
  );
});

test("o jogador responde se vai e não pede as tarefas do mestre", async ({ page }) => {
  const opened = { ...campaign, role: "player" };
  const start = { at: nextFriday().toISOString(), answers: [{ userId: "u2", going: true }] };
  const calls = await openCampaign(page, "/campanhas/c1", {
    opened,
    routes: {
      ...sessionRoutes(start, opened),
      "GET /campaigns/c1/members": ok({
        members: [
          member("m1", "master", "Joana", true),
          member("u2", "player", "Ana"),
          member(profile.id, "player", "Luíza"),
        ],
      }),
    },
  });
  const panel = page.getByRole("region", { name: "Próxima sessão" });
  await expect(panel).toContainText("1 confirmou. Falta Luíza.");
  await panel.getByRole("button", { name: "Não vou" }).click();
  await expect(panel.getByRole("button", { name: "Não vou" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(panel).toContainText("Luíza não vai. Falta Ana.");
  await expect(panel.getByRole("button", { name: /lembrete|dia/ })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Antes da sessão" })).toHaveCount(0);
  expect(calls.filter(({ path }) => path.includes("/tasks"))).toEqual([]);
});

test("data passada some, e com a API antiga a parte não existe", async ({ page }) => {
  let opened: object = { ...campaign, role: "player", nextSessionAt: "2026-01-01T20:00:00Z" };
  const missing = () => ({
    status: 404,
    body: { error: { code: "not_found", message: "rota nao encontrada" } },
  });
  const calls = await openCampaign(page, "/campanhas/c1", {
    routes: {
      "GET /campaigns": () => ({ status: 200, body: { campaigns: [opened] } }),
      "GET /campaigns/c1/session": missing,
      "GET /campaigns/c1/tasks": missing,
    },
  });
  const group = page.getByRole("region", { name: "Grupo", exact: true });
  await expect(group).toContainText("Iara Monteiro");
  await expect(page.getByRole("region", { name: "Próxima sessão" })).toHaveCount(0);

  opened = campaign;
  await page.reload();
  await expect(group).toContainText("Iara Monteiro");
  await expect(page.getByRole("region", { name: /sessão/ })).toHaveCount(0);
  expect(calls.filter(({ path }) => /session|tasks/.test(path))).toEqual([]);
});

test("as tarefas do mestre acrescentam, marcam, apagam com desfazer e voltam na falha", async ({
  page,
}) => {
  const task = (id: string, body: string, done: boolean) => ({ id, body, done });
  let failing = false;
  let tasks = [
    task("k1", "Esconder a porta", true),
    task("k2", "Preparar a carta", true),
    task("k3", "Ajustar o Vigia", false),
  ];
  let created = 0;
  const finish = (done: string) => {
    tasks = tasks.map((item) => (item.id === done ? { ...item, done: true } : item));
    return { status: 200, body: tasks.find(({ id }) => id === done) };
  };
  const broken = { status: 500, body: { error: { code: "internal_error", message: "falhou" } } };
  const opened = { ...campaign, nextSessionAt: null };
  await openCampaign(page, "/campanhas/c1", {
    opened,
    routes: {
      "GET /campaigns/c1/tasks": () => ({ status: 200, body: { tasks } }),
      "POST /campaigns/c1/tasks": ({ body }) => {
        created += 1;
        const added = task(`n${created}`, (body as { body: string }).body, false);
        tasks = [...tasks, added];
        return { status: 201, body: added };
      },
      "PATCH /campaigns/c1/tasks/k3": () => (failing ? broken : finish("k3")),
      "PATCH /campaigns/c1/tasks/n2": () => finish("n2"),
      "DELETE /campaigns/c1/tasks/k1": () => {
        tasks = tasks.filter(({ id }) => id !== "k1");
        return { status: 204 };
      },
    },
  });
  const panel = page.getByRole("region", { name: "Antes da sessão" });
  await expect(panel).toContainText("2/3");
  const field = panel.getByLabel("Nova tarefa");
  await field.fill("Escolher a trilha");
  await field.press("Enter");
  await expect(panel).toContainText("2/4");
  await expect(field).toHaveValue("");

  failing = true;
  await panel.getByRole("checkbox", { name: "Ajustar o Vigia" }).click();
  await expect(page.getByText(/O servidor não conseguiu responder/)).toBeVisible();
  await expect(panel.getByRole("checkbox", { name: "Ajustar o Vigia" })).not.toBeChecked();
  failing = false;
  await panel.getByRole("checkbox", { name: "Ajustar o Vigia" }).click();
  await expect(panel).toContainText("3/4");

  await panel.getByRole("button", { name: "Apagar Esconder a porta" }).click();
  await expect(panel).toContainText("2/3");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(panel).toContainText("3/4");
  await expect(panel.getByRole("checkbox", { name: "Esconder a porta" })).toBeChecked();
});

test("cena desconhecida no endereço abre a de sempre", async ({ page }) => {
  await openCampaign(page, "/mesa/t1?cena=nada");
  await expect(page.getByRole("tab", { name: /Recepção/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("mesa vazia convida o mestre a montar a primeira cena", async ({ page }) => {
  await openCampaign(page, "/campanhas/c1", {
    opened: { ...campaign, tabletopUpdatedAt: null },
    routes: { "GET /tabletops/t1/snapshot": ok({ ...tabletop, snapshot: null }) },
  });
  await expect(page.getByRole("link", { name: "Montar a primeira cena" })).toHaveAttribute(
    "href",
    "/mesa/t1",
  );
});

test("a Visão geral do jogador não pede nem mostra nada do mestre", async ({ page }) => {
  const calls = await openCampaign(page, "/campanhas/c1", {
    opened: { ...campaign, role: "player" },
  });
  const clues = page.getByRole("region", { name: "Pistas do grupo" });
  await expect(clues.getByRole("listitem")).toHaveText(["Carta da Dona Lúcia"]);
  await expect(page.getByRole("region", { name: "Grupo", exact: true })).toContainText(
    "Iara Monteiro",
  );
  await expect(page.getByRole("region", { name: "Cenas" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Convidar jogador" })).toHaveCount(0);
  await clues.getByRole("button", { name: "Carta da Dona Lúcia" }).click();
  await expect(page.getByRole("dialog", { name: "Carta da Dona Lúcia" })).toBeVisible();
  expect(
    calls.map(({ path }) => path).filter((path) => /snapshot|invites|rolls/.test(path)),
  ).toEqual([]);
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

test("o convite sai com um clique", async ({ page }) => {
  await openCampaign(page, "/campanhas/c1/membros?convidar=1", {
    routes: {
      "POST /campaigns/c1/invites": ok({ ...invite, email: null, token: "abc123" }),
    },
  });
  const generate = page.getByRole("button", { name: "Gerar link de convite" });
  await expect(generate).toBeFocused();
  await generate.click();
  await expect(page.getByLabel("Link do convite")).toHaveValue(/\/convite\/abc123$/);
  await expect(page.getByRole("button", { name: "Outro link" })).toBeVisible();
});

test("jogador vê os membros sem papel para mudar nem opção de remover", async ({ page }) => {
  await openCampaign(page, "/campanhas/c1/membros", { opened: { ...campaign, role: "player" } });
  const people = page.getByRole("region", { name: "Na campanha" });
  await expect(people.getByRole("listitem")).toHaveCount(3);
  await expect(people.getByRole("combobox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Gerar link/ })).toHaveCount(0);
  await people.getByRole("button", { name: "Opções de Ana" }).click();
  await expect(page.getByRole("menuitem", { name: "Ver perfil" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Remover da campanha" })).toHaveCount(0);
});
