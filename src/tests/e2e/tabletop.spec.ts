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
