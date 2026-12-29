import { expect, test } from "@playwright/test";
import v2Table from "./fixtures/tabletop-v2.json" with { type: "json" };
import {
  airControl,
  at,
  board,
  clickAt,
  dragBetween,
  openBlankTable,
  panelButton,
  placeToken,
  silentWav,
  tokenCard,
  tokenNode,
} from "./table";

const JOIN_MS = 2_500;

test.use({ viewport: { width: 1680, height: 1000 } });

test("todos os painéis ficam à vista na barra", async ({ page }) => {
  await openBlankTable(page);
  await expect(panelButton(page, "Biblioteca")).toHaveAttribute("aria-expanded", "true");
  for (const name of [
    "Ordem de ação",
    "Dados",
    "Relógios e recursos",
    "Camadas",
    "Jogadores veem",
    "Cena",
  ]) {
    await expect(panelButton(page, name)).toBeVisible();
  }

  const dock = page.getByRole("complementary").filter({ has: panelButton(page, "Dados") });
  await panelButton(page, "Recolher painéis").click();
  await expect(panelButton(page, "Biblioteca")).toHaveAttribute("aria-expanded", "false");
  await expect(panelButton(page, "Dados")).toBeVisible();
  expect((await dock.boundingBox())!.width).toBeLessThan(100);
  await page.reload();
  await expect(panelButton(page, "Biblioteca")).toHaveAttribute("aria-expanded", "false");
  await panelButton(page, "Dados").click();
  expect((await dock.boundingBox())!.width).toBeGreaterThan(300);
});

test("o total de uma rolagem comprida fica numa linha só", async ({ page }) => {
  await openBlankTable(page);
  await panelButton(page, "Dados").click();
  const field = page.getByLabel("Quais dados rolar");
  await field.fill("20d6+30");
  await field.press("Enter");
  const total = page.getByRole("list", { name: "Últimas rolagens" }).locator("b");
  await expect(total).toHaveText(/^\d{2,3}$/);
  expect((await total.boundingBox())!.height).toBeLessThan(30);
});

test("a barra diz o que está no ar e deixa desfazer", async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 1000 });
  await openBlankTable(page);
  const air = airControl(page);
  await expect(air).toContainText("Jogadores não veem nada");
  const first = await air.getByRole("button", { name: /^Mostrar / }).textContent();
  await air.getByRole("button", { name: /^Mostrar / }).click();
  await expect(air).not.toContainText("Jogadores não veem nada");
  await expect(air.getByRole("button", { name: /^Jogadores veem / })).toBeVisible();

  await page.getByRole("button", { name: "Nova cena" }).first().click();
  await expect(air.getByRole("button", { name: /^Mostrar / })).not.toHaveText(first!);
  await expect(air.getByRole("button", { name: /^Jogadores veem / })).toBeVisible();

  await page.getByRole("tab", { name: /no ar/ }).click();
  await air.getByRole("button", { name: /^No ar/ }).click();
  await page.getByRole("menuitem", { name: "Tirar do ar" }).click();
  await expect(air).toContainText("Jogadores não veem nada");
  await page.getByRole("button", { name: "Desfazer" }).last().click();
  await expect(air).not.toContainText("Jogadores não veem nada");
});

test("a lixeira da cena apaga direto e dá para desfazer", async ({ page }) => {
  await openBlankTable(page);
  const scenes = page.getByRole("tablist", { name: "Cenas" }).getByRole("tab");
  await page.getByRole("button", { name: "Nova cena" }).first().click();
  await expect(scenes).toHaveCount(2);
  await page.getByRole("button", { name: /^Apagar Cena/ }).click();
  await expect(scenes).toHaveCount(1);
  await page.keyboard.press("Control+z");
  await expect(scenes).toHaveCount(2);
});

test("apagar a única cena deixa uma cena vazia no lugar", async ({ page }) => {
  await openBlankTable(page);
  await placeToken(page, 660, 340);
  const pieces = board(page).locator("[data-token-id]");
  await expect(pieces).toHaveCount(1);
  await page
    .getByRole("button", { name: /^Apagar / })
    .first()
    .click();
  await expect(page.getByRole("tablist", { name: "Cenas" }).getByRole("tab")).toHaveCount(1);
  await expect(pieces).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect(pieces).toHaveCount(1);
});

test("o cartão do token muda PV, esconde, gira, trava e troca de aba no lugar", async ({
  page,
}) => {
  await openBlankTable(page);
  await placeToken(page, 660, 340);
  const card = tokenCard(page, "Criatura 1");
  await expect(card).toBeVisible();

  await card.getByRole("button", { name: "Travar no lugar" }).click();
  await card.getByRole("button", { name: "Destravar" }).click();
  await card.getByRole("button", { name: "Duplicar" }).click();
  await expect(board(page).locator("[data-token-id]")).toHaveCount(2);
  await page.keyboard.press("Control+z");
  await expect(board(page).locator("[data-token-id]")).toHaveCount(1);

  await card.getByRole("button", { name: "Ficha", exact: true }).click();
  await card.getByLabel("PV máximo").fill("20");
  await card.getByLabel("PV atual").fill("20");
  await card.getByLabel("PV atual").press("Enter");
  await card.getByRole("button", { name: "Rápido", exact: true }).click();
  await card.getByRole("button", { name: "Tirar 5 pontos de vida" }).click();
  await expect(card).toContainText("15/20");
  await page.locator(":focus").blur();
  await page.keyboard.press("Control+z");
  await expect(card).toContainText("20/20");

  await card.getByRole("button", { name: "Esconder dos jogadores" }).click();
  await expect(card.getByRole("button", { name: "Mostrar aos jogadores" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
});

for (const [width, height] of [
  [390, 844],
  [844, 390],
] as const) {
  test(`a mesa cabe em ${width}×${height} com o cartão aberto`, async ({ page }) => {
    await openBlankTable(page);
    await placeToken(page, 660, 340);
    await page.setViewportSize({ width, height });
    await page.keyboard.press("v");
    const card = tokenCard(page, "Criatura 1");
    await expect(card).toBeInViewport({ ratio: 1 });
    const tools = page.getByRole("navigation", { name: "Ferramentas" });
    const [cardBox, toolsBox, airBox] = await Promise.all([
      card.boundingBox(),
      tools.boundingBox(),
      airControl(page).boundingBox(),
    ]);
    expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(toolsBox!.y);
    expect(cardBox!.y).toBeGreaterThanOrEqual(airBox!.y + airBox!.height);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Painel", exact: true }).click();
    await panelButton(page, "Ordem de ação").click();
    await expect(page.getByRole("region", { name: "Ordem de ação", exact: true })).toBeVisible();
  });
}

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
  const menu = page.getByRole("button", { name: "Mais opções da mesa" });
  const phoneMenu = page.getByRole("button", { name: "Mesa", exact: true });
  for (const width of [1366, 1025, 768, 360, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(width > 760 ? menu : phoneMenu).toBeInViewport({ ratio: 1 });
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

test("no celular a barra de cenas troca, cria e renomeia, e o painel para abaixo dela", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBlankTable(page);
  await page.getByRole("button", { name: /1 de 1 cena/ }).click();
  await page.getByRole("button", { name: "Nova cena" }).click();
  const switcher = page.getByRole("button", { name: /Trocar cena/ });
  await expect(switcher).toContainText("2 de 2 cenas");
  await switcher.click();
  await page
    .getByRole("button", { name: /Cena 1$/ })
    .last()
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(switcher).toContainText("1 de 2 cenas");
  await switcher.click();
  await page.getByRole("button", { name: /^Renomear / }).click();
  await page.getByLabel("Nome da cena").fill("Porão");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Fechar" }).click();
  await expect(switcher).toContainText("Porão");

  await page.getByRole("button", { name: /^Painel/ }).click();
  const dock = page.locator("aside[data-open]");
  const grip = page.getByRole("button", { name: /altura dos painéis/ });
  const heightOf = async () => (await dock.boundingBox())!.height;
  await expect(grip).toBeInViewport({ ratio: 1 });
  const before = await heightOf();
  await grip.press("ArrowUp");
  await expect.poll(heightOf).toBeGreaterThan(before);
  for (let step = 0; step < 14; step++) await grip.press("ArrowUp");
  const strip = (await switcher.boundingBox())!;
  expect((await dock.boundingBox())!.y).toBeGreaterThan(strip.y + strip.height);
});

test("a barra da seleção não fica sob os painéis nem sobrepõe ações", async ({ page }) => {
  await openBlankTable(page);
  await placeToken(page, 660, 340);
  await page.keyboard.press("Escape");
  await placeToken(page, 760, 340);
  await page.keyboard.press("v");
  await page.keyboard.press("Control+a");
  await expect(page.getByRole("region", { name: /^Cartão de / })).toHaveCount(0);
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

test("ícones de condição no token não animam ao passar o mouse", async ({ page }) => {
  await openBlankTable(page);
  await placeToken(page, 660, 340);
  await tokenCard(page, "Criatura 1").getByRole("button", { name: "Ficha", exact: true }).click();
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

  const areaOptions = page.getByRole("region", { name: "Opções de Área de efeito" });
  const clearAreas = async () => {
    await areaOptions.getByRole("button", { name: "Mais opções" }).click();
    await areaOptions.getByRole("button", { name: "Apagar todas as áreas (1)" }).click();
    await areaOptions.getByRole("button", { name: "Recolher opções" }).click();
  };

  await page.keyboard.press("e");
  await areaOptions.getByRole("button", { name: "Mais opções" }).click();
  await expect(page.getByRole("button", { name: "Apagar todas as áreas" })).toBeDisabled();
  await areaOptions.getByRole("button", { name: "Recolher opções" }).click();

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
  await clearAreas();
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
  await expect(areaOptions).toBeVisible();
  await clickAt(page, 700, 400);
  await clickAt(page, 700, 400);
  await expect(board(page).locator("g[data-template-id] > g[filter]")).toHaveCount(1);
  await clearAreas();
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
  await clearAreas();

  await areaOptions.getByRole("button", { name: "Mais opções" }).click();
  await page.getByRole("button", { name: "Zona de gatilho" }).click();
  await areaOptions.getByRole("button", { name: "Recolher opções" }).click();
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
  const fogOptions = page.getByRole("region", { name: "Opções de Névoa" });
  await fogOptions.getByRole("button", { name: "Mais opções" }).click();
  await fogOptions.getByRole("button", { name: "Cobrir o mapa todo" }).click();
  const fogGrain = board(page).locator('rect[fill*="grain"]');
  await expect(fogGrain).toHaveCount(1);
  await expect(board(page).locator('filter[id*="grain"]')).toHaveCount(0);
  await expect(board(page).locator('pattern[id*="grain"]')).toHaveCount(1);
});

test("zona de gatilho toca o som uma vez e a tecla K para tudo", async ({ page }) => {
  await openBlankTable(page);
  await panelButton(page, "Áudio").click();
  await page.getByRole("button", { name: "Efeitos", exact: true }).click();
  await page
    .locator('input[type="file"][accept*="audio"]')
    .setInputFiles({ name: "Alarme.wav", mimeType: "audio/wav", buffer: silentWav(20) });
  await expect(page.getByRole("button", { name: "Tocar Alarme" })).toBeVisible();

  await placeToken(page, 500, 400);
  await page.keyboard.press("Escape");
  await page.keyboard.press("e");
  const options = page.getByRole("region", { name: "Opções de Área de efeito" });
  await options.getByRole("button", { name: "Mais opções" }).click();
  await page.getByRole("button", { name: "Zona de gatilho" }).click();
  await options.getByLabel("Som que toca").selectOption({ label: "Alarme (efeito)" });
  await options.getByRole("switch", { name: "Disparar uma vez só" }).click();
  await options.getByRole("button", { name: "Recolher opções" }).click();
  await page.getByRole("button", { name: "Círculo" }).click();
  await dragBetween(page, [900, 400], [1000, 400]);
  await page.getByRole("button", { name: "Selecionar" }).click();

  const sounding = page.getByRole("group", { name: "Som tocando" });
  await expect(sounding).toHaveCount(0);
  await page.waitForTimeout(JOIN_MS);
  await dragBetween(page, [500, 400], [900, 400]);
  await expect(sounding).toContainText("Alarme");
  await page.keyboard.press("k");
  await expect(sounding).toHaveCount(0);
  await dragBetween(page, [900, 400], [500, 400]);
  await dragBetween(page, [500, 400], [900, 400]);
  await page.waitForTimeout(500);
  await expect(sounding).toHaveCount(0);
});
