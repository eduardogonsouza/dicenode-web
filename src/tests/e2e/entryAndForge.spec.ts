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

  const enter = page.getByRole("banner").getByRole("button", { name: "Entrar" });
  await enter.click();
  const panel = page.getByRole("dialog", { name: "Entrar" });
  await expect(panel).toBeFocused();
  await expect(panel.getByLabel("Senha", { exact: true })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Continuar com o Google" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(enter).toBeFocused();
});

const storedSession = (page: Page) => page.evaluate(() => localStorage.getItem("dicenode-session"));

test("login social de outro navegador pergunta antes de entrar na conta", async ({ page }) => {
  const calls = await mockApi(page, {
    "POST /auth/oauth/exchange": ({ body }) => ({
      status: 200,
      body: { ...tokens("social"), sameBrowser: (body as { browser: string }).browser !== "" },
    }),
    "POST /auth/logout": () => ({ status: 204 }),
    "GET /profile": ok(profile),
  });
  await page.goto("/auth/callback?code=de-outra-pessoa&redirect=%2Fperfil");
  await expect(page.getByText(profile.email)).toBeVisible();
  expect(await storedSession(page)).toBeNull();
  await page.getByRole("button", { name: "Não é a minha conta" }).click();
  await expect(page).toHaveURL("/");
  expect(await storedSession(page)).toBeNull();
  expect(calls.map(({ body }) => body)).toEqual([
    { code: "de-outra-pessoa", browser: "" },
    { refreshToken: "refresh-social" },
  ]);
  calls.length = 0;

  await page.getByRole("banner").getByRole("button", { name: "Entrar" }).click();
  const href = await page
    .getByRole("link", { name: "Continuar com o Google" })
    .getAttribute("href");
  const browser = new URL(href ?? "").searchParams.get("browser");
  expect(browser).toMatch(/^login-[0-9a-f]{32}$/);
  await page.goto("/auth/callback?code=meu&redirect=%2Fperfil");
  await expect(page).toHaveURL(/\/perfil/);
  expect(calls[0]?.body).toEqual({ code: "meu", browser });
});

test("o link do e-mail entra direto só no navegador do cadastro", async ({ page }) => {
  await mockApi(page, {
    "POST /auth/register": ok({ emailVerificationRequired: true }),
    "POST /auth/verify": ok(tokens("verify")),
    "GET /profile": ok(profile),
  });
  await page.goto("/auth/verify?token=aberto-no-celular");
  await expect(page.getByRole("heading", { name: "E-mail confirmado" })).toBeVisible();
  expect(await storedSession(page)).toBeNull();
  await page.getByRole("button", { name: "Entrar nesta conta" }).click();
  await expect(page).toHaveURL(/\/campanhas/);

  await page.evaluate(() => localStorage.clear());
  await page.goto("/auth/cadastro");
  const create = page.getByRole("dialog", { name: "Criar conta" });
  await create.getByLabel("E-mail").fill("Mestre@Example.com");
  await create.getByLabel("Senha", { exact: true }).fill("senha-bem-longa-1");
  await create.getByLabel("Repita a senha").fill("senha-bem-longa-1");
  await create.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Confira seu e-mail")).toBeVisible();
  await page.goto("/auth/verify?token=aberto-no-mesmo-navegador");
  await expect(page).toHaveURL(/\/campanhas/);
  expect(await page.evaluate(() => localStorage.getItem("dicenode-signup-email"))).toBeNull();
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

test("arrastar um token ou usar as setas ilumina o mapa da entrada", async ({ page }) => {
  await page.goto("/");
  const map = page.getByRole("group", { name: /Mapa de demonstração/ });
  const guilhermina = map.getByRole("button", { name: /^Guilhermina/ });
  const lights = map.locator('mask circle[fill="black"]');
  const tip = page.getByText("Arraste a Guilhermina para iluminar o mapa");
  await expect(tip).toBeVisible();
  await expect(lights).toHaveCount(3);

  await guilhermina.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(lights).toHaveCount(5);
  await expect(tip).toHaveCount(0);

  const box = (await guilhermina.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 10, box.y + 90, { steps: 6 });
  await page.mouse.up();
  expect(await lights.count()).toBeGreaterThan(5);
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

test("abrir um documento mostra ele grande e leva à mesa para mostrar na tela", async ({
  page,
}) => {
  await prepareForge(page);
  await page.goto("/campanhas/c1/forja");
  await page.getByRole("button", { name: /^Abrir Carta/ }).click();
  const viewer = page.getByRole("dialog", { name: "Carta da Dona Lúcia" });
  await expect(viewer.getByText("Abra a mesa para mostrar na tela")).toBeVisible();
  await expect(viewer.getByRole("link", { name: "Abrir a mesa" })).toHaveAttribute(
    "href",
    "/mesa/t1",
  );
  await viewer.getByRole("button", { name: "Renomear" }).click();
  await expect(page.getByRole("dialog", { name: "Renomear documento" })).toBeVisible();
});

test("o jogador vê só os documentos revelados, sem controles nem contagem", async ({ page }) => {
  await prepareForge(page, { role: "player" });
  await page.goto("/campanhas/c1/forja");
  await expect(page.getByRole("button", { name: /^Abrir Carta/ })).toBeVisible();
  await expect(page.getByText(/Retrato do arquivo/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Revelado|Guardado|Opções de/ })).toHaveCount(0);
  await expect(page.getByText("Só você vê")).toHaveCount(0);
});

test("os modelos aparecem de cara, filtram por categoria e têm a mesma altura", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await prepareForge(page);
  await page.goto("/campanhas/c1/forja/modelos");
  const cards = page.getByRole("list", { name: "Modelos" }).getByRole("listitem");
  await expect(cards.first().getByText(/./).first()).toBeInViewport({ ratio: 1 });
  const heights = await cards.evaluateAll((items) => [
    ...new Set(items.map((item) => Math.round(item.getBoundingClientRect().height))),
  ]);
  expect(heights).toHaveLength(1);

  await page.getByRole("button", { name: /^Livros/ }).click();
  await expect(cards.first()).toContainText("Livros");
  expect(await cards.count()).toBe(await cards.filter({ hasText: "Livros" }).count());

  await page.getByLabel("Procurar nos modelos").fill("zzzzz");
  await expect(cards).toHaveCount(0);
  await page.getByRole("button", { name: "Ver todos os modelos" }).click();
  await expect(cards).toHaveCount(201);
});

test("o menu do documento cabe no celular e devolve o foco", async ({ page }) => {
  await prepareForge(page);
  await page.goto("/campanhas/c1/forja");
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

test("o editor simples escreve com um clique, desfaz e guarda a escolha de mais ferramentas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await prepareForge(page);
  await page.goto("/campanhas/c1/forja/editor?modelo=carta-lacrada");
  const dock = page.getByRole("toolbar", { name: "Acrescentar" });
  const quick = page.getByRole("toolbar", { name: "Texto escolhido" });
  const layers = page.getByRole("complementary", { name: "Camadas" });
  await expect(dock).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Menus" })).toHaveCount(0);
  await expect(layers).toHaveCount(0);
  await expect(quick).toHaveCount(0);

  const canvas = page.locator("canvas.upper-canvas");
  const greeting = await page.evaluate(() => {
    const board = [...document.querySelectorAll("div")].find(
      (item) => item.style.width === "800px",
    );
    const box = board?.getBoundingClientRect();
    return box && { x: box.left + box.width * 0.22, y: box.top + box.height * 0.198 };
  });
  if (!greeting) throw new Error("sem papel");
  await page.mouse.click(greeting.x, greeting.y);
  await expect(quick).toBeVisible();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("Querida Rosa,");
  await quick.getByRole("button", { name: "Aumentar letra" }).click();
  await expect(quick.getByLabel("Tamanho da letra")).toHaveText("38");
  await canvas.click({ position: { x: 60, y: 400 } });
  await expect(quick).toHaveCount(0);
  await expect(page.getByText("Alterações não salvas")).toBeVisible();

  const texts = async () => {
    await page.getByRole("button", { name: "Baixar documento" }).click();
    const dialog = page.getByRole("dialog", { name: "Baixar documento" });
    await dialog.getByLabel("Formato").selectOption("forja");
    const file = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Baixar projeto" }).click();
    const path = await (await file).path();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    const { readFile } = await import("node:fs/promises");
    const { design } = JSON.parse(await readFile(path, "utf8"));
    return design.objects.map((item: { text?: string }) => item.text);
  };
  expect(await texts()).toContain("Querida Rosa,");

  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect.poll(texts).toContain("Querida Helena,");

  await page.getByRole("button", { name: "Camadas", exact: true }).click();
  await expect(layers).toBeVisible();
  await layers.getByRole("button", { name: "Fechar camadas" }).click();
  await expect(layers).toHaveCount(0);

  await page.getByRole("button", { name: "Menu do editor" }).click();
  await page.getByRole("menuitem", { name: "Mais ferramentas" }).click();
  await expect(page.getByRole("navigation", { name: "Menus" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
  await expect(dock).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
  await page.getByRole("button", { name: "Desfazer (Ctrl Z)" }).waitFor();
  await page.getByRole("button", { name: "Voltar à tela simples" }).click();
  await expect(dock).toBeVisible();
});

test("baixar e reabrir um projeto preserva as camadas e mantém a prévia aberta", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await prepareForge(page);
  await page.goto("/campanhas/c1/forja/editor?modelo=carta-lacrada");
  const download = async () => {
    await page.getByRole("button", { name: "Menu do editor" }).click();
    await page.getByRole("menuitem", { name: "Baixar…" }).click();
    const dialog = page.getByRole("dialog", { name: "Baixar documento" });
    await dialog.getByLabel("Formato").selectOption("forja");
    const file = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Baixar projeto" }).click();
    const result = await file;
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    return result.path();
  };
  const original = await download();
  const { readFile } = await import("node:fs/promises");
  const buffer = await readFile(original);
  const before = JSON.parse(buffer.toString()).design.objects;
  expect(before.length).toBeGreaterThan(0);
  await page
    .locator('input[accept=".forja"]')
    .setInputFiles({ name: "Cópia.forja", mimeType: "application/json", buffer });
  await page.getByRole("alertdialog").getByRole("button", { name: "Abrir projeto" }).click();
  await expect(page.getByLabel("Nome do documento")).toHaveValue("Cópia");
  const after = JSON.parse(await readFile(await download(), "utf8")).design.objects;
  expect(after).toHaveLength(before.length);
  expect(after.map((o: { type: string }) => o.type)).toEqual(
    before.map((o: { type: string }) => o.type),
  );
});
