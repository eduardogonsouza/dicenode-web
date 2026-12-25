import { expect, test } from "@playwright/test";
import { board, openBlankTable, placeToken, tokenCard } from "./table";

test.use({ viewport: { width: 1680, height: 1000 } });

test("encaixa um PNG assimétrico e permite reduzir e restaurar o zoom", async ({ page }) => {
  await openBlankTable(page);
  await placeToken(page, 660, 340);
  await tokenCard(page, "Criatura 1").getByRole("button", { name: "Mais opções" }).click();
  const panel = page.getByRole("region", { name: "Token", exact: true });
  await panel.getByRole("button", { name: "Ajustes", exact: true }).click();
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 200;
    canvas.getContext("2d")!.fillRect(25, 20, 45, 130);
    return canvas.toDataURL().split(",")[1]!;
  });
  const chooser = page.waitForEvent("filechooser");
  await panel.getByRole("button", { name: "Adicionar variante" }).click();
  await (
    await chooser
  ).setFiles({
    name: "teste.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await panel.getByText("Círculo", { exact: true }).click();
  const art = board(page).locator("[data-token-id] image");
  const scale = () =>
    art.evaluate((image) => {
      const width = Number(image.parentElement?.getAttribute("width"));
      return Number(image.getAttribute("width")) / width;
    });
  await expect.poll(scale).toBeGreaterThan(1.3);
  const fitted = await scale();
  const preview = panel.getByLabel(/Posição da imagem:/);
  await expect(preview).toBeHidden();
  await panel.getByText("Ajustar a posição da imagem").click();
  await expect(preview).toBeVisible();
  await preview.press("-");
  await expect.poll(scale).toBeCloseTo(fitted * 0.9);
  await panel.getByText("Voltar ao ajuste automático").click();
  await expect.poll(scale).toBeCloseTo(fitted);
});
