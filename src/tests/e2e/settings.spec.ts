import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

const failure = () => ({
  status: 500,
  body: { error: { code: "internal_error", message: "fora do ar" } },
});

const linkedGoogle = ok({ identities: [{ provider: "google", email: "a@gmail.com" }] });

const visibility = {
  about: "members",
  play: "members",
  discord: "masters",
  stats: "members",
  campaigns: "members",
  showcase: "members",
};

const ownProfile = {
  userId: profile.id,
  displayName: "Mestre",
  relation: "self",
  avatarUrl: null,
  coverUrl: null,
  editable: { avatarAssetId: null, coverAssetId: null, showcaseCharacterIds: [], visibility },
};

test.beforeEach(async ({ page }) => {
  await storeSession(page, tokens("live"));
});

test("the account section shows the email, the password state and the linked providers", async ({
  page,
}) => {
  await storeSession(page, { ...tokens("live"), profile: { ...profile, hasPassword: false } });
  await mockApi(page, {
    "GET /profile": ok({ ...profile, hasPassword: false }),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/identities": linkedGoogle,
  });

  await page.goto("/configuracoes/conta");
  const content = page.getByRole("region", { name: "Conta" });
  await expect(content.getByText("mestre@example.com")).toBeVisible();
  await expect(content.getByText("Confirmado")).toBeVisible();
  await expect(content.getByText("Não definida")).toBeVisible();
  const google = content
    .getByRole("listitem")
    .filter({ has: page.getByText("Google", { exact: true }) });
  await expect(google).toContainText("Vinculado");
  await expect(google).toContainText("a@gmail.com");
  await expect(
    content.getByRole("listitem").filter({ has: page.getByText("Discord", { exact: true }) }),
  ).toContainText("Não vinculado");

  await content.getByText("Definir senha").first().click();
  await expect(content.getByLabel("Senha nova", { exact: true })).toBeVisible();
  await expect(content.getByLabel("Senha atual")).toHaveCount(0);
});

test("the account section does not claim a provider is unlinked when it cannot tell", async ({
  page,
}) => {
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/identities": failure,
  });

  await page.goto("/configuracoes");
  const content = page.getByRole("region", { name: "Conta" });
  await expect(content.getByText("Não foi possível carregar").first()).toBeVisible();
  await expect(content.getByText("Não vinculado")).toHaveCount(0);
});

test("deleting the account asks for the email inside the confirmation", async ({ page }) => {
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "DELETE /profile": () => ({ status: 204 }),
  });

  await page.goto("/configuracoes/excluir");
  await expect(page.getByLabel(/e-mail da conta/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Excluir minha conta…" }).click();
  const dialog = page.getByRole("alertdialog");
  const confirm = dialog.getByRole("button", { name: "Excluir a conta" });
  await expect(confirm).toBeDisabled();

  await dialog.getByLabel(/e-mail da conta/i).fill("outro@example.com");
  await expect(confirm).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Excluir minha conta…" }).click();
  await expect(dialog.getByLabel(/e-mail da conta/i)).toHaveValue("");

  await dialog.getByLabel(/e-mail da conta/i).fill("MESTRE@example.com ");
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect
    .poll(() => calls.find(({ path }) => path === "DELETE /profile")?.body)
    .toEqual({
      confirmEmail: "MESTRE@example.com",
    });
});

test("signing out of every device asks first", async ({ page }) => {
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "POST /auth/logout": () => ({ status: 204 }),
  });

  await page.goto("/configuracoes/aparelhos");
  await page.getByRole("button", { name: "Sair de todos os aparelhos" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Sair de todos" }).click();
  await expect
    .poll(() => calls.find(({ path }) => path === "POST /auth/logout")?.body)
    .toMatchObject({ all: true });
});

test("an unknown section goes back to the settings", async ({ page }) => {
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/identities": linkedGoogle,
  });

  await page.goto("/configuracoes/xyz");
  await expect(page).toHaveURL(/\/configuracoes$/);
  await expect(page.getByRole("region", { name: "Conta" })).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("the sections are a list that opens one section at a time", async ({ page }) => {
    await mockApi(page, {
      "GET /profile": ok(profile),
      "GET /campaigns": ok({ campaigns: [] }),
      "GET /profile/identities": linkedGoogle,
    });

    await page.goto("/configuracoes");
    const sections = page.getByRole("navigation", { name: "Seções" });
    await expect(sections.getByRole("link", { name: "Aparelhos" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Conta" })).toBeHidden();

    await sections.getByRole("link", { name: "Aparelhos" }).click();
    await expect(page.getByRole("region", { name: "Aparelhos" })).toBeVisible();
    await expect(sections).toBeHidden();
    await page.getByRole("main").getByRole("link", { name: "Configurações" }).click();
    await expect(page).toHaveURL(/\/configuracoes$/);
  });
});

test("privacy saves the six choices together and keeps the saved one on failure", async ({
  page,
}) => {
  let failing = false;
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/details": ok(ownProfile),
    "PUT /profile/details/visibility": ({ body }) =>
      failing
        ? failure()
        : {
            status: 200,
            body: { ...ownProfile, editable: { ...ownProfile.editable, visibility: body } },
          },
  });

  await page.goto("/configuracoes/privacidade");
  const content = page.getByRole("region", { name: "Privacidade" });
  await expect(
    content.getByText("Rolagens, 20 naturais, maior rolagem e dado azarado."),
  ).toBeVisible();
  await expect(content.getByText("Só você e os mestres das suas campanhas")).toBeVisible();

  await content.getByLabel("Quem vê: Campanhas").selectOption("masters");
  await expect
    .poll(() => calls.find(({ path }) => path === "PUT /profile/details/visibility")?.body)
    .toEqual({ ...visibility, campaigns: "masters" });

  failing = true;
  await content.getByLabel("Quem vê: Discord").selectOption("self");
  await expect(content.getByRole("alert")).toBeVisible();
  await expect(content.getByLabel("Quem vê: Discord")).toHaveValue("masters");
});

test("preferences keep the play style, the motion and the sound", async ({ page }) => {
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "PUT /profile/play-style": ({ body }) => ({
      status: 200,
      body: { ...profile, ...(body as object) },
    }),
  });

  await page.goto("/configuracoes/preferencias");
  const content = page.getByRole("region", { name: "Preferências" });
  await content.getByRole("button", { name: "Vou mestrar" }).click();
  await expect
    .poll(() => calls.find(({ path }) => path === "PUT /profile/play-style")?.body)
    .toEqual({ playStyle: "master" });

  const root = page.locator("html");
  await content.getByRole("button", { name: "Sempre reduzir" }).click();
  await expect(root).toHaveAttribute("data-reduce-motion", "");
  await page.reload();
  await expect(root).toHaveAttribute("data-reduce-motion", "");
  await content.getByRole("button", { name: "Seguir o aparelho" }).click();
  await expect(root).not.toHaveAttribute("data-reduce-motion");

  await content.getByRole("switch", { name: "Mudo" }).click();
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem("dicenode-audio") ?? "{}").muted),
    )
    .toBe(true);
});

const accountProfile = {
  ...ownProfile,
  pronouns: "ela/dela",
  discord: "mestre.dn",
  campaigns: [
    { id: "c1", name: "Ilha", role: "master", players: 3, shared: true },
    { id: "c2", name: "Porto", role: "master", players: 2, shared: true },
    { id: "c3", name: "Mansão", role: "player", players: 4, shared: true },
  ],
  stats: { rolls: 120, naturalTwenties: 41 },
};

test("the folded board opens the account card with the numbers", async ({ page }) => {
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/details": ok(accountProfile),
  });

  await page.goto("/campanhas");
  await page.getByRole("button", { name: "Conta de Mestre" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Mestrou")).toBeVisible();
  await expect(menu).toContainText("Mestrou2");
  await expect(menu).toContainText("Jogou1");
  await expect(menu).toContainText("20 natural41");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("the open board shows the account and its menu leads to the profile and settings", async ({
  page,
}) => {
  await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/details": ok(accountProfile),
    "GET /profile/identities": linkedGoogle,
  });

  await page.goto("/campanhas");
  await page.getByRole("button", { name: "Abrir o mural" }).click();
  const trigger = page.getByRole("button", { name: "Conta de Mestre" });
  await expect(trigger).toContainText("ela/dela");
  await trigger.click();
  const menu = page.getByRole("menu");
  await expect(menu).toContainText("ela/dela · mestre.dn");
  await expect(menu).toContainText("MestreJogador(a)");
  await expect(menu.getByText("Mestrou")).toHaveCount(0);
  await expect(menu.getByRole("menuitem", { name: "Mesa rápida" })).toBeVisible();

  await menu.getByRole("menuitem", { name: "Configurações" }).click();
  await expect(page).toHaveURL(/\/configuracoes$/);
  await trigger.click();
  await page.getByRole("menuitem", { name: "Ver meu perfil" }).click();
  await expect(page).toHaveURL(/\/perfil$/);
});

test("the account menu still signs out when the profile cannot be loaded", async ({ page }) => {
  const calls = await mockApi(page, {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile/details": failure,
    "POST /auth/logout": () => ({ status: 204 }),
  });

  await page.goto("/campanhas");
  const trigger = page.getByRole("button", { name: "Conta de Mestre" });
  await expect(trigger).toContainText("ME");
  await trigger.click();
  await page.getByRole("menuitem", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(calls.some(({ path }) => path === "POST /auth/logout")).toBe(true);
});

test.describe("the account menu on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("the photo at the end of the strip opens the same menu", async ({ page }) => {
    await mockApi(page, {
      "GET /profile": ok(profile),
      "GET /campaigns": ok({ campaigns: [] }),
      "GET /profile/details": ok(accountProfile),
    });

    await page.goto("/campanhas");
    await page.getByRole("button", { name: "Conta de Mestre" }).click();
    await expect(page.getByRole("menuitem", { name: "Sair" })).toBeVisible();
  });
});
