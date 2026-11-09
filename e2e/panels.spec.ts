import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  board,
  clickAt,
  dragBetween,
  openBlankTable,
  panelButton,
  pngOf,
  tokenNode,
} from "./table";

const MAP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500">
<rect width="800" height="500" fill="#3b3a33"/>
<g fill="#6b6152" stroke="#2a2620" stroke-width="10">
<rect x="60" y="60" width="280" height="190"/><rect x="340" y="60" width="210" height="150"/>
<rect x="60" y="250" width="210" height="190"/><rect x="550" y="60" width="190" height="380"/></g>
</svg>`;

const FACE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
<rect width="128" height="128" fill="#7a3b2e"/><circle cx="64" cy="52" r="28" fill="#e8c9a8"/>
<rect x="29" y="85" width="70" height="45" rx="20" fill="#2d3b55"/></svg>`;

function storedRows(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ images: number; inlineImages: number }>((resolve, reject) => {
        const request = indexedDB.open("dicenode");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const transaction = request.result.transaction(["images", "scenes"], "readonly");
          const images = transaction.objectStore("images").count();
          const scenes = transaction.objectStore("scenes").getAll();
          transaction.oncomplete = () => {
            const inlineImages = scenes.result.filter((row) =>
              JSON.stringify(row).includes("data:image/webp"),
            ).length;
            request.result.close();
            resolve({ images: images.result, inlineImages });
          };
        };
      }),
  );
}

async function placeTokens(page: Page, points: [number, number][]) {
  await page.keyboard.press("t");
  for (const [x, y] of points) {
    await clickAt(page, x, y);
  }
  await page.keyboard.press("v");
}

test("a map from the scene panel survives a reload", async ({ page }) => {
  await openBlankTable(page);
  await panelButton(page, "Cena").click();

  await page
    .getByRole("region", { name: "Mapa" })
    .locator("input[type=file]")
    .setInputFiles({
      name: "mansao.png",
      mimeType: "image/png",
      buffer: await pngOf(page, MAP_SVG, 800, 500),
    });

  const map = board(page).locator("image").first();
  await expect(map).toHaveAttribute("href", /^data:image\/webp/);
  await page
    .getByRole("group", { name: "Encaixe do mapa" })
    .getByRole("button", { name: "Conter" })
    .click();
  await expect(map).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");

  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect.poll(() => storedRows(page)).toEqual({ images: 1, inlineImages: 0 });

  await page.reload();
  await expect(board(page).locator("image").first()).toHaveAttribute("href", /^data:image\/webp/);
});

test("a portrait from the library becomes an editable token", async ({ page }) => {
  await openBlankTable(page);
  await panelButton(page, "Biblioteca").click();

  await page
    .getByRole("region", { name: "Biblioteca" })
    .locator("input[type=file]")
    .setInputFiles({
      name: "Agatha.png",
      mimeType: "image/png",
      buffer: await pngOf(page, FACE_SVG, 128, 128),
    });
  await page.getByRole("button", { name: "Pôr Agatha no mapa" }).click();

  const agatha = tokenNode(page, "Agatha");
  await expect(agatha.locator("image")).toHaveCount(1);
  const sheet = page.getByRole("region", { name: "Ficha" });
  await expect(sheet.getByRole("heading", { name: "Agatha" })).toBeVisible();

  const name = sheet.getByLabel("Nome", { exact: true });
  await name.fill("Agatha Volkova");
  await name.press("Enter");
  await expect(tokenNode(page, "Agatha Volkova")).toBeVisible();

  await sheet.getByLabel("PV máximo").fill("30");
  await sheet.getByLabel("PV máximo").press("Enter");
  await sheet.getByLabel("PV atual").fill("30");
  await sheet.getByLabel("PV atual").press("Enter");
  await sheet.getByLabel("Quantos pontos").fill("7");
  await sheet.getByRole("button", { name: "Dano" }).click();
  await expect(sheet.getByLabel("PV atual")).toHaveValue("23");

  await page.keyboard.press("Control+z");
  await expect(sheet.getByLabel("PV atual")).toHaveValue("30");
});

test("a box selection moves and removes several tokens at once", async ({ page }) => {
  await openBlankTable(page);
  await placeTokens(page, [
    [175, 175],
    [275, 175],
    [900, 700],
  ]);

  await dragBetween(page, [120, 120], [330, 230]);
  const sheet = page.getByRole("region", { name: "Ficha" });
  await expect(sheet.getByRole("heading", { name: "2 selecionados" })).toBeVisible();

  await page.keyboard.press("ArrowDown");
  await expect(tokenNode(page, "Token 1")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 175, 225)");
  await expect(tokenNode(page, "Token 2")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 275, 225)");

  await sheet.getByRole("button", { name: "Apagar todos" }).click();
  await expect(tokenNode(page, "Token 1")).toHaveCount(0);
  await expect(tokenNode(page, "Token 2")).toHaveCount(0);
  await expect(tokenNode(page, "Token 3")).toBeVisible();
});

test("selected tokens join the initiative and the turn moves on", async ({ page }) => {
  await openBlankTable(page);
  await placeTokens(page, [
    [175, 175],
    [275, 175],
  ]);
  await page.keyboard.press("Control+a");

  await page
    .getByRole("region", { name: "Ficha" })
    .getByRole("button", { name: "Pôr na iniciativa" })
    .click();

  const order = page.getByRole("region", { name: "Ordem de ação" });
  await expect(order.getByRole("listitem")).toHaveCount(2);
  await order.getByLabel("Iniciativa de Token 2").fill("18");
  await order.getByLabel("Iniciativa de Token 2").press("Enter");
  await order.getByRole("button", { name: "Ordenar" }).click();
  await expect(order.getByRole("listitem").first()).toContainText("Token 2");

  await order.getByRole("button", { name: "Próximo turno" }).click();
  await order.getByRole("button", { name: "Próximo turno" }).click();
  await expect(order).toContainText("Rodada 2");
});

test("the layers panel hides a token from the players", async ({ page }) => {
  await openBlankTable(page);
  await placeTokens(page, [[175, 175]]);
  await panelButton(page, "Camadas").click();

  await page.getByRole("button", { name: "Ocultar Token 1" }).click();

  await expect(tokenNode(page, "Token 1")).toHaveAttribute("aria-label", /oculto/);
  await expect(
    page.getByRole("region", { name: "O que os jogadores veem" }).locator("[data-token-id]"),
  ).toHaveCount(0);
});

test("rolls dice from the panel and from the palette", async ({ page }) => {
  await openBlankTable(page);
  await panelButton(page, "Dados").click();
  const dice = page.getByRole("region", { name: "Dados" });

  await dice.getByRole("button", { name: "d20", exact: true }).click();
  await expect(dice).toContainText("1d20:");

  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Comando" }).fill("3d6+2");
  await page.keyboard.press("Enter");
  await expect(dice).toContainText("3d6+2:");
});

test("the palette opens a panel by name", async ({ page }) => {
  await openBlankTable(page);

  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Comando" }).fill("abrir biblioteca");
  await page.keyboard.press("Enter");

  await expect(page.getByRole("region", { name: "Biblioteca" })).toBeVisible();
});

test("exports the table and brings it back from the file", async ({ page }) => {
  await openBlankTable(page);
  await placeTokens(page, [[175, 175]]);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Menu da mesa" }).click();
  await page.getByRole("menuitem", { name: "Exportar em JSON" }).click();
  const file = await (await download).path();
  expect(JSON.parse(await readFile(file, "utf8")).scenes[0].tokens).toHaveLength(1);

  await page.getByRole("button", { name: "Menu da mesa" }).click();
  await page.getByRole("menuitem", { name: "Começar mesa nova…" }).click();
  await page.getByRole("button", { name: "Trocar a mesa" }).click();
  await expect(tokenNode(page, "Token 1")).toHaveCount(0);

  await page.locator("input[accept='application/json,.json']").setInputFiles(file);
  await page.getByRole("button", { name: "Trocar a mesa" }).click();
  await expect(tokenNode(page, "Token 1")).toBeVisible();
});
