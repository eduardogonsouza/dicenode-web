import { expect, test } from "@playwright/test";
import { openBlankTable, panelButton } from "./table";

for (const mobile of [false, true]) {
  test.describe(mobile ? "Celular" : "Desktop", () => {
    test.use({
      viewport: mobile ? { width: 360, height: 740 } : { width: 1366, height: 768 },
      hasTouch: mobile,
    });

    test("mantém os controles da ordem de ação alinhados e avança a rodada", async ({ page }) => {
      await openBlankTable(page);
      if (mobile) {
        await page.getByRole("button", { name: "Painéis", exact: true }).click();
        await page.getByRole("menuitem", { name: "Ordem de ação" }).click();
      } else {
        await panelButton(page, "Ordem de ação").click();
      }
      const panel = page.getByRole("region", { name: "Ordem de ação", exact: true });
      for (const name of ["Vicente Malta", "Uma personagem com um nome bastante comprido"]) {
        await panel.getByLabel("Nome de quem entra na ordem").fill(name);
        await panel.getByRole("button", { name: "Adicionar" }).click();
      }
      const row = panel.getByRole("listitem").last();
      expect(
        await row.evaluate((element) => {
          const centers = Array.from(element.children, (child) => {
            const box = child.getBoundingClientRect();
            return box.top + box.height / 2;
          });
          return Math.max(...centers) - Math.min(...centers);
        }),
      ).toBeLessThan(2);
      expect(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
        true,
      );
      await panel.getByText("Marcar todos").click();
      await expect(panel.getByText("Rolar para 2 marcados")).toBeEnabled();
      await panel.getByRole("button", { name: "Concluir edição" }).click();
      await expect(panel.getByText("Encerrar combate")).toBeVisible();
      const next = panel.getByRole("button", { name: /Passar para/ });
      await expect(next).toContainText("Uma personagem");
      await next.click();
      await expect(
        panel.getByRole("heading", { name: "Uma personagem com um nome bastante comprido" }),
      ).toBeVisible();
      await expect(panel.locator('li[aria-current="step"]')).toContainText("Uma personagem");
      await next.click();
      await expect(panel.locator("header")).toContainText("Rodada 2");
      await panel.getByLabel("Voltar turno").click();
      await expect(
        panel.getByRole("heading", { name: "Uma personagem com um nome bastante comprido" }),
      ).toBeVisible();
      await expect(panel.locator('li[aria-current="step"]')).toContainText("Uma personagem");
    });
  });
}
