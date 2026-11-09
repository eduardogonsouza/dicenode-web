import { expect, test, type Page } from "@playwright/test";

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

function board(page: Page) {
  return page.getByRole("group", { name: /Mapa da cena/ });
}

async function screenPoint(page: Page, x: number, y: number) {
  return board(page).evaluate(
    (svg, world) => {
      const matrix = (svg as SVGSVGElement).getScreenCTM();
      if (!matrix) {
        throw new Error("o mapa não está na tela");
      }
      const point = new DOMPoint(world.x, world.y).matrixTransform(matrix);
      return { x: point.x, y: point.y };
    },
    { x, y },
  );
}

async function clickAt(page: Page, x: number, y: number) {
  const point = await screenPoint(page, x, y);
  await page.mouse.click(point.x, point.y);
}

async function dragBetween(page: Page, from: [number, number], to: [number, number]) {
  const start = await screenPoint(page, ...from);
  const end = await screenPoint(page, ...to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
}

function tokenNode(page: Page, name: string) {
  return board(page).getByRole("button", { name: new RegExp(`^${name}, token`) });
}

function at(x: number, y: number) {
  return `matrix(1, 0, 0, 1, ${x}, ${y})`;
}

async function openBlankTable(page: Page) {
  await page.goto("/guest");
  await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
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

  await expect(page).toHaveTitle("DiceNode");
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
  const sheet = page.getByRole("region", { name: "Ficha do token" });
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

test("folds the side cards away and remembers it", async ({ page }) => {
  await openBlankTable(page);
  const initiativeTab = page.getByRole("button", { name: "Ordem de ação", exact: true });

  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeVisible();
  await initiativeTab.click();
  await expect(initiativeTab).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeHidden();

  await page.reload();
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeHidden();
  await initiativeTab.click();
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toBeVisible();
});
