import { expect, test, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

interface ForgeSetup {
  role?: "master" | "player";
  handlers?: Parameters<typeof mockApi>[1];
}

test.use({ viewport: { width: 400, height: 900 } });

test("a entrada abre a mesa num clique e o painel de login fecha com Esc devolvendo o foco", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Abrir uma mesa agora" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "Abrir uma mesa agora" })).toHaveAttribute(
    "href",
    "/guest",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const enter = page.getByRole("banner").getByRole("link", { name: "Entrar" });
  await enter.click();
  const panel = page.getByRole("dialog", { name: "Entrar" });
  await expect(panel).toBeFocused();
  await expect(panel.getByLabel("Senha", { exact: true })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Continuar com o Google" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(enter).toBeFocused();
});

test("cadastro, senha esquecida e convite pendente abrem a entrada no painel certo", async ({
  page,
}) => {
  const token = "b".repeat(64);
  await mockApi(page, {
    "POST /auth/login": ok(tokens("invite")),
    "GET /profile": ok(profile),
    [`GET /invites/${token}`]: ok({ status: "expired", campaignName: "Porão" }),
  });
  await page.goto("/auth/cadastro");
  const create = page.getByRole("dialog", { name: "Criar conta" });
  await expect(create.getByLabel("Repita a senha")).toBeVisible();
  await expect(create.getByText("pelo menos 13 anos")).toBeVisible();

  await page.goto("/auth/esqueci");
  const forgot = page.getByRole("dialog", { name: "Criar uma senha nova" });
  await expect(forgot.getByRole("button", { name: "Enviar link" })).toBeVisible();

  await page.evaluate(
    (value) =>
      localStorage.setItem(
        "dicenode-pending-invite",
        JSON.stringify({ token: value, savedAt: Date.now() }),
      ),
    token,
  );
  await page.goto("/");
  const enter = page.getByRole("dialog", { name: "Entrar" });
  await expect(enter.getByText("para aceitar o convite da campanha")).toBeVisible();
  await enter.getByLabel("E-mail").fill(profile.email);
  await enter.getByLabel("Senha", { exact: true }).fill("lanterna-acesa");
  await enter.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/convite/${token}$`));
});

async function prepareForge(page: Page, { role = "master", handlers = {} }: ForgeSetup = {}) {
  const user = { ...profile, playStyle: "both" };
  const campaign = {
    id: "c1",
    name: "A Longa Noite das Lanternas Apagadas",
    description: null,
    deletedAt: null,
    tabletopId: "t1",
    tabletopUpdatedAt: profile.updatedAt,
    role,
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
  const letter = { ...document, id: "d2", title: "Carta da Dona Lúcia", shared: true };
  await storeSession(page, tokens("forge", user));
  await mockApi(page, {
    "GET /profile": ok(user),
    "GET /campaigns": ok({ campaigns: [campaign] }),
    "GET /campaigns/c1": ok(campaign),
    "GET /campaigns/c1/forge": ok({
      documents: [document, letter],
      canEdit: role === "master",
      expiresInSeconds: 3600,
    }),
    "GET /campaigns/c1/members": ok({ members: [] }),
    ...handlers,
  });
  return { document, letter };
}

const hasSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test("a Forja filtra, revela no lugar, desfaz e volta atrás quando a API recusa", async ({
  page,
}) => {
  const sent: unknown[] = [];
  let shared = false;
  let refuse = false;
  const base = {
    id: "d1",
    campaignId: "c1",
    uploadedBy: profile.id,
    title: "Retrato do arquivo de investigação da campanha",
    kind: "image",
    contentType: "image/png",
    sizeBytes: 4300,
    createdAt: profile.createdAt,
  };
  await prepareForge(page, {
    handlers: {
      "GET /campaigns/c1/forge": () => ({
        status: 200,
        body: {
          documents: [
            { ...base, shared },
            { ...base, id: "d2", title: "Carta da Dona Lúcia", shared: true },
          ],
          canEdit: true,
          expiresInSeconds: 3600,
        },
      }),
      "PATCH /campaigns/c1/forge/d1": ({ body }) => {
        sent.push(body);
        if (refuse) return { status: 500, body: { error: { code: "internal", message: "x" } } };
        shared = (body as { shared: boolean }).shared;
        return { status: 200, body: { ...base, shared } };
      },
    },
  });
  await page.goto("/campanhas/c1/forja");
  const filters = page.getByRole("group", { name: "Mostrar documentos" });
  await expect(filters.getByRole("button", { name: "Tudo 2" })).toBeVisible();
  await filters.getByRole("button", { name: "Os jogadores têm 1" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Retrato" })).toHaveCount(0);
  await filters.getByRole("button", { name: "Só você vê 1" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Carta" })).toHaveCount(0);
  await filters.getByRole("button", { name: "Tudo 2" }).click();
  expect(await hasSideScroll(page)).toBe(false);

  const cards = page.getByRole("list", { name: "Documentos" }).getByRole("listitem");
  const [first, second] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
  expect(first?.y).toBe(second?.y);

  await page.getByRole("button", { name: /^Guardado: Retrato/ }).click();
  await expect(page.getByRole("button", { name: /^Revelado: Retrato/ })).toBeVisible();
  await expect(cards.nth(0)).toContainText("Retrato");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("button", { name: /^Guardado: Retrato/ })).toBeVisible();
  await expect.poll(() => sent).toEqual([{ shared: true }, { shared: false }]);

  refuse = true;
  await page.getByRole("button", { name: /^Guardado: Retrato/ }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Guardado: Retrato/ })).toBeVisible();
});
