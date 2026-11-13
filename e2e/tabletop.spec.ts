import { expect, test } from "@playwright/test";
import { at, clickAt, dragBetween, openBlankTable, tokenNode } from "./table";

test("places, drags and undoes a token", async ({ page }) => {
  await openBlankTable(page);

  await page.keyboard.press("t");
  await clickAt(page, 260, 240);
  const sheet = page.getByRole("region", { name: "Ficha" });
  await expect(sheet.getByRole("heading", { name: "Token 1" })).toBeVisible();
  await expect(tokenNode(page, "Token 1")).toHaveCSS("transform", at(275, 225));

  await page.keyboard.press("v");
  await dragBetween(page, [275, 225], [530, 480]);
  await expect(tokenNode(page, "Token 1")).toHaveCSS("transform", at(525, 475));

  await page.keyboard.press("Control+z");
  await expect(tokenNode(page, "Token 1")).toHaveCSS("transform", at(275, 225));
  await page.getByRole("button", { name: "Refazer" }).click();
  await expect(tokenNode(page, "Token 1")).toHaveCSS("transform", at(525, 475));

  await page.keyboard.press("ArrowRight");
  await expect(tokenNode(page, "Token 1")).toHaveCSS("transform", at(575, 475));
  await page.keyboard.press("Delete");
  await expect(tokenNode(page, "Token 1")).toHaveCount(0);
});

test("draws a door and opens it", async ({ page }) => {
  await openBlankTable(page);

  await page.keyboard.press("j");
  await dragBetween(page, [400, 300], [400, 400]);
  await clickAt(page, 400, 350);

  const openDoor = page
    .getByRole("region", { name: "O que os jogadores veem" })
    .locator('line[stroke-dasharray="4 10"]');
  await expect(openDoor).toHaveCount(1);
  await page.keyboard.press("Control+z");
  await expect(openDoor).toHaveCount(0);
});

test("keeps the table in this browser across reloads", async ({ page }) => {
  await openBlankTable(page);
  await page.keyboard.press("t");
  await clickAt(page, 260, 240);
  await page.getByRole("button", { name: "Nova cena" }).click();
  await page.getByRole("tab", { name: /Cena 1/ }).click();
  await page.keyboard.press("t");
  await clickAt(page, 660, 440);

  await page.reload();

  await expect(page.getByRole("tab", { name: /Cena 2/ })).toBeVisible();
  await expect(tokenNode(page, "Token 1")).toBeVisible();
  await expect(tokenNode(page, "Token 2")).toBeVisible();
});
