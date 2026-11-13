import { expect, test, type Page } from "@playwright/test";
import { clickAt, openBlankTable, panelButton, tokenNode } from "./table";

async function placeTokens(page: Page, points: [number, number][]) {
  await page.keyboard.press("t");
  for (const [x, y] of points) {
    await clickAt(page, x, y);
  }
  await page.keyboard.press("v");
}

test("selected tokens join the initiative and the turn moves on", async ({ page }) => {
  await openBlankTable(page);
  await placeTokens(page, [
    [175, 175],
    [275, 175],
  ]);
  await page.keyboard.press("Control+a");

  await page
    .getByRole("region", { name: "Ficha" })
    .getByRole("button", { name: "Pôr na iniciativa" })
    .click();

  const order = page.getByRole("region", { name: "Ordem de ação" });
  await expect(order.getByRole("listitem")).toHaveCount(2);
  await order.getByLabel("Iniciativa de Token 2").fill("18");
  await order.getByLabel("Iniciativa de Token 2").press("Enter");
  await order.getByRole("button", { name: "Ordenar" }).click();
  await expect(order.getByRole("listitem").first()).toContainText("Token 2");

  await order.getByRole("button", { name: "Próximo turno" }).click();
  await order.getByRole("button", { name: "Próximo turno" }).click();
  await expect(order).toContainText("Rodada 2");
});

test("the layers panel hides a token from the players", async ({ page }) => {
  await openBlankTable(page);
  await placeTokens(page, [[175, 175]]);
  await panelButton(page, "Camadas").click();

  await page.getByRole("button", { name: "Ocultar Token 1" }).click();

  await expect(tokenNode(page, "Token 1")).toHaveAttribute("aria-label", /oculto/);
  await expect(
    page.getByRole("region", { name: "O que os jogadores veem" }).locator("[data-token-id]"),
  ).toHaveCount(0);
});
