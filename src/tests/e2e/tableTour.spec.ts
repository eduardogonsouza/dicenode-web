import { expect, test, type Page } from "@playwright/test";
import { panelButton } from "./table";

const STEPS = 21;

test.use({ storageState: { cookies: [], origins: [] } });

function uncovered(page: Page) {
  return page.evaluate(() => {
    const balloon = document.querySelector("[data-tour-balloon]")!.getBoundingClientRect();
    const lights = [...document.querySelectorAll("[data-tour-light]")].map((light) =>
      light.getBoundingClientRect(),
    );
    const inside =
      balloon.left >= 0 &&
      balloon.top >= 0 &&
      balloon.right <= innerWidth &&
      balloon.bottom <= innerHeight;
    const covers = lights.some(
      (light) =>
        balloon.left < light.right &&
        light.left < balloon.right &&
        balloon.top < light.bottom &&
        light.top < balloon.bottom,
    );
    return lights.length > 0 && inside && !covers;
  });
}

for (const [width, height, menu] of [
  [1440, 900, "Mais opções da mesa"],
  [768, 1024, "Mais opções da mesa"],
  [390, 844, "Mesa"],
  [844, 390, "Mesa"],
  [750, 340, "Mesa"],
  [320, 568, "Mesa"],
] as const) {
  test(`o tutorial passa por cada controle em ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/guest");
    const tour = page.getByRole("dialog");
    for (let step = 1; step <= STEPS; step += 1) {
      await expect(tour).toBeVisible();
      await page.waitForTimeout(400);
      await expect.poll(() => uncovered(page), `passo ${step}`).toBe(true);
      if (step % 2) await page.keyboard.press("Enter");
      else await tour.getByRole("button", { name: "Avançar" }).click();
    }
    await expect(tour).toBeHidden();
    await page.reload();
    await page.waitForTimeout(1_000);
    await expect(tour).toBeHidden();

    await page.getByRole("banner").getByRole("button", { name: menu }).click();
    await page.getByRole("menuitem", { name: "Como usar a mesa" }).click();
    await expect(tour.getByRole("heading")).toHaveText("Suas cenas ficam aqui");
    await tour.getByRole("button", { name: "Pular" }).click();
    await expect(tour).toBeHidden();
  });
}

test("o tutorial devolve a ferramenta e o painel de antes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/guest");
  const tour = page.getByRole("dialog");
  await tour.getByRole("button", { name: "Pular" }).click();
  await panelButton(page, "Dados").click();
  const fog = page.getByRole("button", { name: "Névoa", exact: true });
  await fog.click();
  await page.getByRole("button", { name: "Mais opções da mesa" }).click();
  await page.getByRole("menuitem", { name: "Como usar a mesa" }).click();
  await tour.getByRole("button", { name: "Painéis" }).click();
  await expect(tour.getByRole("heading")).toHaveText("Biblioteca");
  await page.keyboard.press("Escape");
  await expect(tour).toBeHidden();
  await expect(panelButton(page, "Dados")).toHaveAttribute("aria-expanded", "true");
  await expect(fog).toHaveAttribute("aria-pressed", "true");
});
