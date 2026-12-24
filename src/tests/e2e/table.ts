import { expect, type Page } from "@playwright/test";

export function board(page: Page) {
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

export async function clickAt(page: Page, x: number, y: number) {
  const point = await screenPoint(page, x, y);
  await page.mouse.click(point.x, point.y);
}

export async function dragBetween(page: Page, from: [number, number], to: [number, number]) {
  const start = await screenPoint(page, ...from);
  const end = await screenPoint(page, ...to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
}

export function tokenNode(page: Page, name: string) {
  return board(page).getByRole("button", { name: new RegExp(`^${name}, token`) });
}

export function at(x: number, y: number) {
  return `matrix(1, 0, 0, 1, ${x}, ${y})`;
}

export async function openBlankTable(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("dicenode-button-labels", "false");
    localStorage.setItem("dicenode-dock-labels", "false");
  });
  await page.goto("/guest");
  await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
}

export function panelButton(page: Page, label: string) {
  return page.getByRole("navigation", { name: "Painéis" }).getByRole("button", {
    name: label,
    exact: true,
  });
}

export function setMode(page: Page, mode: "Preparar" | "Conduzir") {
  return page
    .getByRole("group", { name: "Modo da mesa" })
    .getByRole("button", { name: mode })
    .click();
}

export async function openOtherPanel(page: Page, label: string) {
  await panelButton(page, "Outros painéis").click();
  await page.getByRole("menuitem", { name: label, exact: true }).click();
}

export function tokenCard(page: Page, name: string) {
  return page.getByRole("region", { name: `Cartão de ${name}` });
}

export function airControl(page: Page) {
  return page.getByRole("group", { name: "No ar" });
}

export async function placeToken(page: Page, x: number, y: number) {
  await page.keyboard.press("t");
  await clickAt(page, x, y);
}

export async function pngOf(page: Page, svg: string, width: number, height: number) {
  const canvas = await page.context().newPage();
  await canvas.setViewportSize({ width, height });
  await canvas.setContent(`<body style="margin:0">${svg}</body>`);
  const buffer = await canvas.screenshot();
  await canvas.close();
  return buffer;
}
