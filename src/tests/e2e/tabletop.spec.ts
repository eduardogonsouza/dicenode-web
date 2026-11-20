import { expect, test } from "@playwright/test";
import { at, board, clickAt, dragBetween, openBlankTable, pngOf, tokenNode } from "./table";

test("changes the selected token's pose and leaves other tokens alone", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "dicenode-journal:guest",
      JSON.stringify({
        version: 2,
        scenes: [
          {
            id: "scene",
            tokens: [
              { id: "first", name: "Primeiro", x: 650, y: 450 },
              { id: "second", name: "Segundo", x: 850, y: 450 },
            ],
          },
        ],
      }),
    );
  });
  await openBlankTable(page);
  const first = tokenNode(page, "Primeiro");
  const second = tokenNode(page, "Segundo");
  await first.focus();
  await page.keyboard.press("Enter");
  const uploads = page.getByRole("region", { name: "Variantes" });
  for (const [index, color] of ["red", "blue"].entries()) {
    const buffer = await pngOf(
      page,
      `<svg width="24" height="24" viewBox="0 0 24 24"><rect width="24" height="24" fill="${color}"/></svg>`,
      24,
      24,
    );
    const picker = page.waitForEvent("filechooser");
    await uploads.getByRole("button", { name: `Adicionar variante ${index + 1}` }).click();
    await (await picker).setFiles({ name: `${color}.png`, mimeType: "image/png", buffer });
    await expect(uploads.getByRole("button", { name: `Variante ${index + 1}` })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  const secondPose = await first.locator("image").getAttribute("href");
  await expect(board(page).locator("[data-token-id]")).toHaveCount(2);
  await second.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("1");
  await expect(first.locator("image")).toHaveAttribute("href", secondPose!);
  await expect(second.locator("image")).toHaveCount(0);
  await first.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("1");
  await expect(uploads.getByRole("button", { name: "Variante 1" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(first.locator("image")).not.toHaveAttribute("href", secondPose!);
  await expect(first.locator("text").filter({ hasText: /^1$/ })).toHaveCount(0);
});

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
