import { expect, test, type Locator } from "@playwright/test";
import { airControl, board, openBlankTable, panelButton, placeToken, tokenCard } from "./table";

async function addCombatants(panel: Locator, names: readonly string[]) {
  for (const name of names) {
    await panel.getByLabel("Nome de quem entra na ordem").fill(name);
    await panel.getByRole("button", { name: "Adicionar" }).click();
  }
}

for (const mobile of [false, true]) {
  test.describe(mobile ? "Celular" : "Desktop", () => {
    test.use({
      viewport: mobile ? { width: 360, height: 740 } : { width: 1366, height: 768 },
      hasTouch: mobile,
    });

    test("mantém os controles da ordem de ação alinhados e avança a rodada", async ({ page }) => {
      await openBlankTable(page);
      const panel = page.getByRole("region", { name: "Ordem de ação", exact: true });
      if (mobile) await page.getByRole("button", { name: "Painel", exact: true }).click();
      await panelButton(page, "Ordem de ação").click();
      await addCombatants(panel, ["Vicente Malta", "Uma personagem com um nome bastante comprido"]);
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
      const acting = panel.locator('li[aria-current="step"]');
      const next = panel.getByRole("button", { name: /Passar para/ });
      await expect(next).toContainText("Uma personagem");
      await next.click();
      await expect(acting).toContainText("Uma personagem");
      await next.click();
      await expect(panel.locator("header")).toContainText("Rodada 2");
      await panel.getByLabel("Voltar turno").click();
      await expect(acting).toContainText("Uma personagem");

      await expect(panel.getByRole("button", { name: "Editar", exact: true })).toBeVisible();
      await expect(panel.getByRole("button", { name: "Ordenar do maior ao menor" })).toBeVisible();
      await panel.getByRole("button", { name: "Encerrar combate" }).click();
      await expect(page.getByText("Combate encerrado.")).toBeVisible();
      await page.getByRole("button", { name: "Desfazer" }).last().click();
      await panel.getByRole("button", { name: "Concluir edição" }).click();
      await expect(acting).toContainText("Uma personagem");
    });
  });
}

test("reordena com o mouse e com o teclado sem trocar quem está na vez", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await openBlankTable(page);
  await panelButton(page, "Ordem de ação").click();
  const panel = page.getByRole("region", { name: "Ordem de ação", exact: true });
  await addCombatants(panel, ["Ana", "Bruno", "Caio"]);
  await panel.getByRole("button", { name: "Concluir edição" }).click();
  const rows = panel.locator("li:not([inert])");
  const acting = panel.locator('li[aria-current="step"]:not([inert])');
  await expect(rows).toContainText(["Ana", "Bruno", "Caio"]);

  await panel.getByRole("button", { name: "Mover Caio" }).press("Alt+ArrowUp");
  await expect(rows).toContainText(["Ana", "Caio", "Bruno"]);
  await expect(panel.getByRole("status")).toHaveText("Caio agora é 2 de 3.");

  const handle = (await panel.getByRole("button", { name: "Mover Ana" }).boundingBox())!;
  const last = (await rows.last().boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2, last.y + last.height / 2, { steps: 12 });
  await page.mouse.move(handle.x + handle.width / 2, last.y + last.height - 2, { steps: 4 });
  await page.mouse.up();
  await expect(rows).toContainText(["Caio", "Bruno", "Ana"]);
  await expect(acting).toContainText("Ana");

  await page.locator(":focus").blur();
  await page.keyboard.press("Control+z");
  await expect(rows).toContainText(["Ana", "Caio", "Bruno"]);
});

test("clicar no nome leva ao token em outra cena sem mudar o que está no ar", async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 1000 });
  await openBlankTable(page);
  await placeToken(page, 660, 340);
  await tokenCard(page, "Criatura 1").getByRole("button", { name: "Pôr na ordem de ação" }).click();

  await page.getByRole("button", { name: "Nova cena" }).first().click();
  await expect(board(page).locator("[data-token-id]")).toHaveCount(0);
  const air = airControl(page);
  await air.getByRole("button", { name: /^Mostrar / }).click();
  const live = air.getByRole("button", { name: /^Jogadores veem / });
  const liveName = await live.getAttribute("aria-label");

  const panel = page.getByRole("region", { name: "Ordem de ação", exact: true });
  if (!(await panel.isVisible())) await panelButton(page, "Ordem de ação").click();
  const done = panel.getByRole("button", { name: "Concluir edição" });
  if (await done.isVisible()) await done.click();
  await panel.getByRole("button", { name: "Ir até Criatura 1" }).click();
  await expect(board(page).locator("[data-token-id]")).toHaveCount(1);
  await expect(live).toHaveAttribute("aria-label", liveName!);
});
