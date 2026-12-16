import { expect, test } from "@playwright/test";
import v2Table from "./fixtures/tabletop-v2.json" with { type: "json" };
import { at, board, clickAt, dragBetween, openBlankTable, panelButton, tokenNode } from "./table";

test("painéis no desktop se sobrepõem sem deslocar a cena nem alterar o zoom", async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 1000 });
  await openBlankTable(page);
  const map = board(page);
  const empty = page.getByRole("heading", { name: "Cena em branco" });
  const initial = await map.getAttribute("viewBox");
  const position = await empty.boundingBox();
  const clocks = panelButton(page, "Relógios e recursos");
  await clocks.click();
  await expect(clocks).toHaveAttribute("aria-expanded", "true");
  await expect(map).toHaveAttribute("viewBox", initial!);
  expect(await empty.boundingBox()).toEqual(position);
  await clocks.click();
  await page.keyboard.press("t");
  await clickAt(page, 660, 340);
  await page.keyboard.press("Escape");
  const token = tokenNode(page, "Criatura 1");
  const before = await token.boundingBox();
  await clocks.click();
  await expect(map).toHaveAttribute("viewBox", initial!);
  expect(await token.boundingBox()).toEqual(before);
  await clocks.click();
  await expect(map).toHaveAttribute("viewBox", initial!);
});

test("os interruptores da transmissão cabem no painel com rótulos longos", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 900 });
  await openBlankTable(page);
  await panelButton(page, "Jogadores veem").click();
  const follow = page.getByRole("switch", { name: "Mostrar só a parte do mapa que estou vendo" });
  await expect(follow).toBeVisible();
  for (const width of [1150, 1366, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        follow.evaluate((control) => {
          const row = control.parentElement!;
          const label = row.querySelector("label")!;
          const bounds = control.getBoundingClientRect();
          return (
            label.getBoundingClientRect().right <= bounds.left &&
            bounds.right <= row.getBoundingClientRect().right + 1
          );
        }),
      )
      .toBe(true);
  }
  const checked = await follow.isChecked();
  await follow.click();
  await expect(follow).toBeChecked({ checked: !checked });
});

test("o menu da mesa e as formas cabem em telas estreitas", async ({ page }) => {
  await openBlankTable(page);
  const menu = page.getByRole("button", { name: "Menu da mesa" });
  for (const width of [1366, 1025, 768, 360, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(menu).toBeInViewport({ ratio: 1 });
  }
  for (const key of ["s", "e"]) {
    await page.keyboard.press(key);
    const options = page.getByRole("region", { name: /^Opções de / });
    await expect(options).toBeVisible();
    expect(
      await options
        .locator("button")
        .evaluateAll((buttons) =>
          buttons
            .filter((button) => button.scrollWidth > button.clientWidth + 1)
            .map((button) => button.textContent),
        ),
    ).toEqual([]);
  }
});

test("a barra da seleção não fica sob os painéis nem sobrepõe ações", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 900 });
  await openBlankTable(page);
  await page.keyboard.press("t");
  await clickAt(page, 660, 340);
  const bar = page.getByRole("toolbar", { name: "Ações da seleção" });
  await expect(bar).toBeVisible();
  for (const width of [1150, 1366, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        bar.evaluate((element) => {
          const bounds = element.getBoundingClientRect();
          const actions = Array.from(element.querySelectorAll("[data-text-button]"), (action) =>
            action.getBoundingClientRect(),
          );
          const clear = Array.from(document.querySelectorAll("nav, aside")).every((cover) => {
            const rect = cover.getBoundingClientRect();
            return (
              rect.right <= bounds.left ||
              rect.left >= bounds.right ||
              rect.bottom <= bounds.top ||
              rect.top >= bounds.bottom
            );
          });
          return (
            clear &&
            element.scrollWidth <= element.clientWidth &&
            actions.length > 1 &&
            actions.every(
              (action, index) => index === 0 || action.left >= actions[index - 1]!.right,
            )
          );
        }),
      )
      .toBe(true);
  }
});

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
  await page.getByRole("button", { name: "Refazer" }).click();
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

test("ícones de condição no token não animam ao passar o mouse", async ({ page }) => {
  await openBlankTable(page);
  await page.keyboard.press("t");
  await clickAt(page, 660, 340);
  await page.getByLabel("Nova condição").fill("Morrendo");
  await page.getByRole("button", { name: "Pôr", exact: true }).click();
  await page.keyboard.press("Escape");

  const token = tokenNode(page, "Criatura 1");
  const skull = token.locator(".tabler-icon-skull");
  await expect(skull).toBeVisible();
  const before = await skull.boundingBox();
  await token.hover();

  const animation = await skull.evaluate((node) => getComputedStyle(node).animationName);
  expect(animation).toBe("none");
  expect(await skull.boundingBox()).toEqual(before);

  const rulerTool = page.getByRole("navigation", { name: "Ferramentas" }).getByRole("button", {
    name: "Medir",
  });
  await rulerTool.hover();
  const buttonAnimation = await rulerTool
    .locator(".tabler-icon")
    .evaluate((node) => getComputedStyle(node).animationName);
  expect(buttonAnimation).not.toBe("none");
});

test("seleciona, arrasta, redimensiona e apaga áreas de efeito", async ({ page }) => {
  await openBlankTable(page);

  await page.keyboard.press("e");
  const clearEmpty = page.getByRole("button", { name: "Apagar todas as áreas" });
  await expect(clearEmpty).toBeDisabled();

  await dragBetween(page, [600, 400], [720, 400]);

  const shape = board(page).locator("[data-template-id] circle").first();
  await expect(shape).toBeVisible();
  const initialCx = Number(await shape.getAttribute("cx"));
  const initialR = Number(await shape.getAttribute("r"));
  expect(initialCx).toBeCloseTo(600, -1);
  expect(initialR).toBeCloseTo(120, -1);

  await page.keyboard.press("v");
  await clickAt(page, 620, 400);
  const selectedPanel = page.getByRole("region", { name: "Opções de Área selecionada" });
  await expect(selectedPanel).toBeVisible();
  await selectedPanel.getByLabel("Nome da área").fill("Explosão");
  await selectedPanel.getByLabel("Nome da área").press("Enter");
  await expect(board(page).locator("text", { hasText: /Explosão/ })).toBeVisible();

  await dragBetween(page, [620, 400], [820, 500]);
  await expect
    .poll(async () => Number(await shape.getAttribute("cx")))
    .toBeCloseTo(initialCx + 200, -1);
  await expect.poll(async () => Number(await shape.getAttribute("cy"))).toBeCloseTo(500, -1);

  await dragBetween(page, [920, 500], [1000, 500]);
  await expect.poll(async () => Number(await shape.getAttribute("r"))).toBeCloseTo(200, -1);

  await selectedPanel.getByRole("button", { name: "Apagar a área" }).click();
  await expect(board(page).locator("[data-template-id]")).toHaveCount(0);

  await page.keyboard.press("Control+z");
  await expect(board(page).locator("[data-template-id] circle")).toHaveCount(1);

  await clickAt(page, 820, 500);
  await page.keyboard.press("Delete");
  await expect(board(page).locator("[data-template-id]")).toHaveCount(0);

  await page.keyboard.press("Control+z");
  await expect(board(page).locator("[data-template-id] circle")).toHaveCount(1);

  await page.keyboard.press("e");
  await page.getByRole("button", { name: "Apagar todas as áreas (1)" }).click();
  await expect(board(page).locator("[data-template-id]")).toHaveCount(0);

  await dragBetween(page, [600, 400], [720, 400]);
  await expect(board(page).locator("[data-template-id] circle")).toHaveCount(1);

  const selectTool = page
    .getByRole("navigation", { name: "Ferramentas" })
    .getByRole("button", { name: "Selecionar" });
  await clickAt(page, 720, 400);
  await expect(selectTool).toHaveAttribute("aria-pressed", "true");
  await expect(selectedPanel).toBeVisible();
  await expect(board(page).locator("[data-template-id] circle").first()).toBeVisible();

  await page.keyboard.press("e");
  await dragBetween(page, [720, 400], [820, 400]);
  await expect(selectTool).toHaveAttribute("aria-pressed", "true");
  await expect(selectedPanel).toBeVisible();
  await expect
    .poll(async () =>
      Number(await board(page).locator("[data-template-id] circle").first().getAttribute("cx")),
    )
    .toBeCloseTo(700, -1);

  await page.keyboard.press("e");
  await expect(page.getByRole("button", { name: "Apagar todas as áreas (1)" })).toBeVisible();
  await clickAt(page, 700, 400);
  await clickAt(page, 700, 400);
  await expect(board(page).locator("g[data-template-id] > g[filter]")).toHaveCount(1);
  await page.getByRole("button", { name: "Apagar todas as áreas (1)" }).click();
  await expect(board(page).locator("[data-template-id]")).toHaveCount(0);

  await page.getByRole("button", { name: "Quadrado" }).click();
  await dragBetween(page, [900, 400], [1020, 400]);
  await dragBetween(page, [780, 280], [880, 330]);
  await expect(selectTool).toHaveAttribute("aria-pressed", "true");
  await expect(selectedPanel).toBeVisible();
  await expect
    .poll(async () =>
      Number(await board(page).locator("[data-template-id] rect").first().getAttribute("x")),
    )
    .toBeCloseTo(880, -1);
  await page.keyboard.press("e");
  await expect(page.getByRole("button", { name: "Apagar todas as áreas (1)" })).toBeVisible();
  await page.getByRole("button", { name: "Apagar todas as áreas (1)" }).click();

  await page.getByRole("button", { name: "Zona de gatilho" }).click();
  await page.getByRole("button", { name: "Círculo" }).click();
  await dragBetween(page, [900, 540], [1140, 540]);
  await dragBetween(page, [900, 460], [1000, 460]);
  await expect(board(page).locator("g[data-template-id] > g[filter]")).toHaveCount(2);
  await clickAt(page, 900, 460);
  await expect(board(page).locator("g[data-template-id] > g[filter]")).toHaveCount(2);
  await clickAt(page, 1000, 460);
  await expect(selectTool).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Delete");
  await expect(board(page).locator("g[data-template-id] > g[filter]")).toHaveCount(1);

  await page.keyboard.press("e");
  await page.getByRole("button", { name: "Linha" }).click();
  await dragBetween(page, [600, 260], [900, 260]);
  const lineBox = await board(page).locator("[data-template-id] line").first().boundingBox();
  expect(lineBox?.width ?? 0).toBeGreaterThan(50);
  expect(lineBox?.height ?? 0).toBeGreaterThan(10);

  await page.keyboard.press("f");
  await page.getByRole("button", { name: "Cobrir o mapa todo" }).click();
  const fogGrain = board(page).locator('rect[fill*="grain"]');
  await expect(fogGrain).toHaveCount(1);
  await expect(board(page).locator('filter[id*="grain"]')).toHaveCount(0);
  await expect(board(page).locator('pattern[id*="grain"]')).toHaveCount(1);
});
