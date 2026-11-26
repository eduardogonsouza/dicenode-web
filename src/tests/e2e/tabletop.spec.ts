import { expect, test } from "@playwright/test";
import { at, clickAt, dragBetween, openBlankTable, tokenNode } from "./table";

test("places, drags and undoes a token", async ({ page }) => {
  await openBlankTable(page);

  await page.keyboard.press("t");
  await clickAt(page, 660, 340);
  const sheet = page.getByRole("region", { name: "Token" });
  await expect(sheet.getByRole("heading", { name: "Criatura 1" })).toBeVisible();
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(675, 325));

  await page.keyboard.press("v");
  await dragBetween(page, [675, 325], [830, 480]);
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(825, 475));

  await page.keyboard.press("Control+z");
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(675, 325));
  await page.getByRole("button", { name: "Mais opções de desfazer" }).click();
  await page.getByRole("menuitem", { name: /Refazer/ }).click();
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(825, 475));

  await page.locator(":focus").blur();
  await page.keyboard.press("ArrowRight");
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(875, 475));
  await page.keyboard.press("Delete");
  await expect(tokenNode(page, "Criatura 1")).toHaveCount(0);
});
