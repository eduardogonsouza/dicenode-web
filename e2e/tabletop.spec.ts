import { expect, test, type Page } from "@playwright/test";
import {
  at,
  board,
  clickAt,
  dragBetween,
  openBlankTable,
  panelButton,
  screenPoint,
  tokenNode,
} from "./table";

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  return errors;
}

test("a fresh quick table opens empty and offline", async ({ page }) => {
  const errors = collectErrors(page);
  const outside: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("http://localhost")) {
      outside.push(request.url());
    }
  });

  await openBlankTable(page);

  await expect(page).toHaveTitle("Mesa rápida · DiceNode");
  await expect(page.getByRole("heading", { name: "Mesa rápida" })).toBeVisible();
  await expect(page.getByRole("tab", { name: /Cena 1/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Cena em branco")).toBeVisible();
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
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

test("escape puts a dragged token back", async ({ page }) => {
  await openBlankTable(page);
  await page.keyboard.press("t");
  await clickAt(page, 260, 240);
  await page.keyboard.press("v");

  const start = await screenPoint(page, 275, 225);
  const end = await screenPoint(page, 700, 600);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await page.keyboard.press("Escape");
  await page.mouse.up();

  await expect(tokenNode(page, "Token 1")).toHaveCSS("transform", at(275, 225));
  await page.keyboard.press("Control+z");
  await expect(tokenNode(page, "Token 1")).toHaveCount(0);
});

test("hides part of the map from the players with the fog", async ({ page }) => {
  await openBlankTable(page);

  await page.keyboard.press("f");
  const options = page.getByRole("group", { name: "Opções da ferramenta" });
  await options.getByRole("button", { name: "Retângulo" }).click();
  await dragBetween(page, [800, 100], [1500, 900]);

  const monitor = page.getByRole("region", { name: "O que os jogadores veem" });
  await expect(monitor.locator("mask rect")).toHaveCount(2);
  await expect(board(page).getByText("NÉVOA · OCULTO AOS JOGADORES")).toBeVisible();

  await options.getByRole("button", { name: "Limpar névoa" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Limpar a névoa" }).click();
  await expect(monitor.locator("mask")).toHaveCount(0);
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

test("measures a distance in cells and metres", async ({ page }) => {
  await openBlankTable(page);

  await page.keyboard.press("m");
  await dragBetween(page, [75, 75], [375, 75]);

  await expect(board(page).getByText("6 quadros · 9 m")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(board(page).getByText("6 quadros · 9 m")).toHaveCount(0);
});

test("a new scene does not move the players", async ({ page }) => {
  await openBlankTable(page);

  await page.getByRole("button", { name: "Nova cena" }).click();

  await expect(page.getByRole("tab", { name: /Cena 2/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: /Cena 1/ })).toContainText("no ar");
  await page.getByRole("button", { name: "Pôr no ar" }).click();
  await expect(page.getByRole("tab", { name: /Cena 2/ })).toContainText("no ar");
  await expect(page.getByRole("region", { name: "O que os jogadores veem" })).toContainText(
    "Cena 2",
  );
});

test("zooms around the cursor and back home", async ({ page }) => {
  await openBlankTable(page);
  const home = (await board(page).getAttribute("viewBox")) ?? "";

  const point = await screenPoint(page, 400, 300);
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(0, -400);
  await expect(board(page)).not.toHaveAttribute("viewBox", home);

  await page.keyboard.press("0");
  await expect(board(page)).toHaveAttribute("viewBox", home);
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

test("folds the side panels away and remembers it", async ({ page }) => {
  await openBlankTable(page);
  const initiativeTab = panelButton(page, "Ordem de ação");

  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeVisible();
  await initiativeTab.click();
  await expect(initiativeTab).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeHidden();

  await page.reload();
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeHidden();
  await initiativeTab.click();
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeVisible();
});

test("stamps icons on the map and finds new ones by their Portuguese name", async ({ page }) => {
  await openBlankTable(page);
  const stamps = board(page).locator("[data-object-id]");

  await page.keyboard.press("i");
  await clickAt(page, 400, 300);
  await expect(stamps).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Marca: Xis, objeto" })).toBeVisible();

  const options = page.getByRole("group", { name: "Opções da ferramenta" });
  await options.getByRole("button", { name: "Outro ícone…" }).click();
  await page.getByLabel("Procurar ícone").fill("espada");
  await page.getByRole("button", { name: "Espada", exact: true }).click();
  await expect(options.getByRole("button", { name: "Espada", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await clickAt(page, 600, 300);
  await expect(stamps).toHaveCount(2);
  await page.keyboard.press("Delete");
  await expect(stamps).toHaveCount(1);
  await page.keyboard.press("Control+z");
  await expect(stamps).toHaveCount(2);
});

test("moves, resizes and turns what is on the map with the same handles", async ({ page }) => {
  await openBlankTable(page);
  const stamp = board(page).locator("[data-object-id]");
  const centerOf = async (selector: string) => {
    const box = await page.locator(selector).first().boundingBox();
    if (!box) {
      throw new Error(`sem caixa para ${selector}`);
    }
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const drag = async (from: { x: number; y: number }, to: { x: number; y: number }) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
  };

  await page.keyboard.press("i");
  await clickAt(page, 400, 300);
  const placed = await stamp.boundingBox();

  await page.keyboard.press("Escape");
  await expect(page.locator("[data-board-handles]")).toHaveCount(0);
  await clickAt(page, 400, 300);
  await expect(page.locator("[data-board-handles]")).toHaveCount(1);
  await expect(stamp).toHaveCount(1);

  const middle = await centerOf("[data-object-id]");
  await drag(middle, { x: middle.x + 120, y: middle.y + 40 });
  await expect
    .poll(async () => (await stamp.boundingBox())?.x)
    .toBeGreaterThan((placed?.x ?? 0) + 80);

  const corner = await centerOf('[data-handle="se"]');
  await drag(corner, { x: corner.x + 90, y: corner.y + 90 });
  await expect
    .poll(async () => (await stamp.boundingBox())?.width)
    .toBeGreaterThan((placed?.width ?? 0) * 2);

  const knob = await centerOf('[data-handle="rotate"]');
  const center = await centerOf("[data-object-id]");
  await drag(knob, { x: center.x + 300, y: center.y });
  await expect(stamp).toHaveAttribute("style", /rotate\(90deg\)/);

  await page.keyboard.press("Control+z");
  await expect(stamp).toHaveAttribute("style", /rotate\(0deg\)/);
});

test("a scene is renamed and deleted from its tab", async ({ page }) => {
  await openBlankTable(page);
  await page.getByRole("button", { name: "Nova cena" }).click();

  await page.getByRole("tab", { name: /Cena 1/ }).dblclick();
  await page.keyboard.type("Porão");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tab", { name: /Porão/ })).toContainText("no ar");

  await page.getByRole("button", { name: "Apagar Porão" }).click();
  await page.getByRole("button", { name: "Apagar a cena" }).click();
  await expect(page.getByRole("tab")).toHaveCount(1);

  await page.getByRole("button", { name: "Desfazer", exact: true }).last().click();
  await expect(page.getByRole("tab")).toHaveCount(2);
});
