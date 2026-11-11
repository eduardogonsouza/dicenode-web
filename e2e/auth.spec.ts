import { expect, test } from "@playwright/test";
import { failure, mockApi, ok, profile, storeSession, tokens } from "./support";

test("the landing page offers sign-in and the quick table in its panel", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "A mesa que você conduz. A cena que eles veem." }),
  ).toBeVisible();
  const panel = page.getByRole("complementary", { name: "Entrar ou abrir a mesa rápida" });
  await expect(panel.getByRole("heading", { level: 2, name: "Entrar" })).toBeVisible();
  await expect(panel.getByRole("heading", { level: 2, name: "Mesa rápida" })).toBeVisible();

  await panel.getByRole("link", { name: "Abrir mesa rápida" }).click();
  await expect(page).toHaveURL(/\/guest$/);
});

test("signing in lands on the account and signing out returns to the entry", async ({ page }) => {
  const calls = await mockApi(page, {
    "POST /auth/login": ok(tokens("a")),
    "GET /profile": ok(profile),
    "GET /campaigns": ok({ campaigns: [] }),
    "POST /auth/logout": () => ({ status: 204 }),
  });

  await page.goto("/");
  await page.getByLabel("E-mail").fill("mestre@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("mansao-abandonada-7");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();

  await expect(page).toHaveURL(/\/campanhas$/);
  await expect(page.getByRole("heading", { level: 1, name: "Campanhas" })).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(calls.find(({ path }) => path === "POST /auth/logout")?.body).toEqual({
    refreshToken: "refresh-a",
  });
});

test("wrong credentials show a message and keep the e-mail", async ({ page }) => {
  await mockApi(page, { "POST /auth/login": failure(401, "invalid_credentials") });

  await page.goto("/");
  await page.getByLabel("E-mail").fill("mestre@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("senha-errada-123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();

  await expect(page.getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
  await expect(page.getByLabel("E-mail")).toHaveValue("mestre@example.com");
});

test("an unconfirmed account can ask for the e-mail again", async ({ page }) => {
  const calls = await mockApi(page, {
    "POST /auth/login": failure(403, "email_not_confirmed"),
    "POST /auth/verify/resend": () => ({ status: 202 }),
  });

  await page.goto("/");
  await page.getByLabel("E-mail").fill("novo@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("mansao-abandonada-7");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("button", { name: "Reenviar o e-mail de confirmação" }).click();

  await expect(page.getByText("Mandamos outro link para novo@example.com.")).toBeVisible();
  expect(calls.find(({ path }) => path === "POST /auth/verify/resend")?.body).toEqual({
    email: "novo@example.com",
  });
});

test("an expired access token is refreshed once before talking to the API", async ({ page }) => {
  await storeSession(page, tokens("old", -1_000));
  const calls = await mockApi(page, {
    "POST /auth/refresh": ok(tokens("new")),
    "GET /profile": ok({ ...profile, displayName: "Mestre renovado" }),
    "GET /campaigns": ok({ campaigns: [] }),
  });

  await page.goto("/campanhas");

  await expect(page.getByText("Mestre renovado")).toBeVisible();
  expect(calls.filter(({ path }) => path === "POST /auth/refresh")).toHaveLength(1);
  expect(calls.find(({ path }) => path === "GET /profile")?.auth).toBe("Bearer access-new");
});

test("a revoked session signs out and goes back to the entry", async ({ page }) => {
  await storeSession(page, tokens("old", -1_000));
  await mockApi(page, { "POST /auth/refresh": failure(401, "unauthorized") });

  await page.goto("/campanhas");

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 2, name: "Entrar" })).toBeVisible();
});

test("protected pages send visitors to the entry", async ({ page }) => {
  await page.goto("/campanhas");

  await expect(page).toHaveURL(/\/$/);
});

test("the OAuth callback exchanges the code and follows the redirect", async ({ page }) => {
  const calls = await mockApi(page, {
    "POST /auth/oauth/exchange": ok(tokens("oauth")),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile": ok(profile),
  });

  await page.goto("/auth/callback?code=one-time-code&redirect=%2Fcampanhas");

  await expect(page).toHaveURL(/\/campanhas$/);
  expect(calls.filter(({ path }) => path === "POST /auth/oauth/exchange")).toHaveLength(1);
});

test("the OAuth callback explains a cancelled login", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied");

  await expect(page.getByRole("alert")).toContainText("cancelado");
});

test("the e-mail link confirms the account and signs in", async ({ page }) => {
  await mockApi(page, {
    "POST /auth/verify": ok(tokens("verified")),
    "GET /campaigns": ok({ campaigns: [] }),
    "GET /profile": ok(profile),
  });

  await page.goto("/auth/verify?token=link-token");

  await expect(page).toHaveURL(/\/campanhas$/);
});

test("signing up asks the visitor to check the e-mail", async ({ page }) => {
  const calls = await mockApi(page, {
    "POST /auth/register": () => ({ status: 201, body: { emailVerificationRequired: true } }),
  });

  await page.goto("/auth/cadastro");
  await page.getByLabel("E-mail").fill("novo@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("mansao-abandonada-7");
  await page.getByLabel("Repita a senha").fill("mansao-abandonada-7");
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page.getByRole("heading", { name: "Confira seu e-mail" })).toBeVisible();
  expect(calls.find(({ path }) => path === "POST /auth/register")?.body).toEqual({
    email: "novo@example.com",
    password: "mansao-abandonada-7",
  });
});

test("the landing page links to its product sections", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Conheça a mesa" }).click();

  await expect(
    page.getByRole("heading", { level: 2, name: "Você vê tudo. Eles veem o que você liberou." }),
  ).toBeInViewport();
});
