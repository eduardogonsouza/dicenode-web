import { expect, test, type Page } from "@playwright/test";

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  return errors;
}

test("the tabletop shell boots without errors", async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto("/guest");

  await expect(page).toHaveTitle("DiceNode");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("tab", { name: /Mansão, térreo/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(errors).toEqual([]);
});

test("selecting a token opens its sheet", async ({ page }) => {
  await page.goto("/guest");

  await page.getByRole("button", { name: /Thiago, token 2/ }).click();

  const sheet = page.getByRole("region", { name: "Ficha do token" });
  await expect(sheet.getByRole("heading", { name: "Thiago" })).toBeVisible();
  await expect(sheet).toContainText("22/40");
});

test("tool shortcuts switch the active tool", async ({ page }) => {
  await page.goto("/guest");
  await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();

  await page.keyboard.press("f");

  await expect(page.getByRole("button", { name: "Névoa" })).toHaveAttribute("aria-pressed", "true");
});

test("putting another scene on air moves the players there", async ({ page }) => {
  await page.goto("/guest");

  await page.getByRole("tab", { name: /Porão/ }).click();
  await page.getByRole("button", { name: "Pôr no ar" }).click();

  await expect(page.getByRole("tab", { name: /Porão/ })).toContainText("no ar");
  await expect(page.getByRole("tab", { name: /Mansão, térreo/ })).not.toContainText("no ar");
  await expect(page.getByRole("region", { name: "O que os jogadores veem" })).toContainText(
    "Porão",
  );
});
