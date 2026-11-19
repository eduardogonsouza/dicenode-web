import { expect, test } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";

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

  await page.getByRole("button", { name: "Conta de Mestre" }).click();
  await page.getByRole("menuitem", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(calls.find(({ path }) => path === "POST /auth/logout")?.body).toEqual({
    refreshToken: "refresh-a",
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
  await page.getByRole("button", { name: "Abrir o mural" }).click();

  await expect(page.getByText("Mestre renovado")).toBeVisible();
  expect(calls.filter(({ path }) => path === "POST /auth/refresh")).toHaveLength(1);
  expect(calls.find(({ path }) => path === "GET /profile")?.auth).toBe("Bearer access-new");
});

test("protected pages send visitors to the entry", async ({ page }) => {
  await page.goto("/campanhas");

  await expect(page).toHaveURL(/\/$/);
});
