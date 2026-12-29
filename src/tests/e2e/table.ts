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
  await page.goto("/guest");
  await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
}

export function panelButton(page: Page, label: string) {
  return page.getByRole("navigation", { name: "Painéis" }).getByRole("button", {
    name: label,
    exact: true,
  });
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

export function silentWav(seconds: number) {
  const rate = 22_050;
  const wav = Buffer.alloc(44 + rate * seconds, 128);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  return wav;
}
