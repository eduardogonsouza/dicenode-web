import { expect, test } from "@playwright/test";
import v2Table from "./fixtures/tabletop-v2.json" with { type: "json" };
import { at, board, dragBetween, openBlankTable, placeToken, tokenCard, tokenNode } from "./table";

test.use({ viewport: { width: 1680, height: 1000 } });

test("places, drags and undoes a token", async ({ page }) => {
  await openBlankTable(page);

  await placeToken(page, 660, 340);
  await expect(tokenCard(page, "Criatura 1")).toBeVisible();
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(675, 325));

  await page.keyboard.press("v");
  await dragBetween(page, [675, 325], [830, 480]);
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(825, 475));

  await page.keyboard.press("Control+z");
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(675, 325));
  await page.getByRole("button", { name: "Mais opções da mesa" }).click();
  await page.getByRole("menuitem", { name: /^Refazer/ }).click();
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(825, 475));

  await page.locator(":focus").blur();
  await page.keyboard.press("ArrowRight");
  await expect(tokenNode(page, "Criatura 1")).toHaveCSS("transform", at(875, 475));
  await page.keyboard.press("Delete");
  await expect(tokenNode(page, "Criatura 1")).toHaveCount(0);
});

test("opens a saved v2 table with every token image, served as blob URLs", async ({ page }) => {
  await page.addInitScript((doc) => {
    localStorage.setItem("dicenode-journal:guest", JSON.stringify(doc));
  }, v2Table);
  await openBlankTable(page);

  const withImage = v2Table.scenes[0]!.tokens.filter((token) => token.imageDataUrl);
  const images = board(page).locator("[data-token-id] image");
  await expect(images).toHaveCount(withImage.length);
  const hrefs = await images.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
  expect(hrefs.every((href) => href?.startsWith("blob:"))).toBe(true);
  await expect(board(page).locator('[data-token-id="sem-imagem"] image')).toHaveCount(0);

  const preV3 = await page.evaluate(
    () =>
      new Promise<number | null>((resolve, reject) => {
        const request = indexedDB.open("dicenode");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const read = request.result
            .transaction("tabletops")
            .objectStore("tabletops")
            .get("guest:pre-v3");
          read.onsuccess = () => resolve(read.result?.document?.version ?? null);
          read.onerror = () => reject(read.error);
        };
      }),
  );
  expect(preV3).toBe(2);
});
