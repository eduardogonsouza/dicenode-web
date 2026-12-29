import { expect, test, type Locator, type Page } from "@playwright/test";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { openBlankTable } from "./table";

const stamp = "2026-12-01T00:00:00Z";

const campaign = (id: string, name: string, role: string) => ({
  id,
  name,
  description: null,
  deletedAt: null,
  tabletopId: `t-${id}`,
  tabletopUpdatedAt: stamp,
  role,
  createdAt: stamp,
  updatedAt: stamp,
});

const first = campaign(
  "c1",
  "A Longa Noite das Lanternas Apagadas na Serra de Santo Berço",
  "master",
);
const second = campaign("c2", "Sangue nas Trilhas", "player");

async function openShell(page: Page, path: string, playStyle: string | null = "both") {
  const user = { ...profile, displayName: "Maria Eduarda Albuquerque de Vasconcelos", playStyle };
  await storeSession(page, tokens("shell", user));
  await mockApi(page, {
    "GET /profile": ok(user),
    "GET /profile/details": ok({
      userId: user.id,
      displayName: user.displayName,
      relation: "self",
      avatarUrl: null,
      coverUrl: null,
      pronouns: "ela/dela",
      stats: { rolls: 3, naturalTwenties: 1 },
    }),
    "GET /storage": ok({ usedBytes: 120_000_000, quotaBytes: 500_000_000 }),
    "GET /campaigns": ok({ campaigns: [first, second] }),
    "GET /campaigns/c1": ok(first),
    "GET /campaigns/c2": ok(second),
    "GET /campaigns/c1/members": ok({ members: [] }),
    "GET /campaigns/c1/invites": ok({ invites: [] }),
    "GET /campaigns/c1/rolls": ok({ rolls: [] }),
    "GET /campaigns/c2/members": ok({ members: [] }),
    "GET /campaigns/c2/rolls": ok({ rolls: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /characters?campaignId=c1": ok({ characters: [] }),
    "GET /characters?campaignId=c2": ok({ characters: [] }),
  });
  await page.goto(path);
}

async function rect(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box ?? { x: 0, y: 0, width: 0, height: 0 };
}

async function expectInViewport(page: Page, locator: Locator) {
  const box = await rect(locator);
  const viewport = page.viewportSize() ?? { width: 0, height: 0 };
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
}

test("a barra lateral recolhe, guarda o estado e mostra a dica ao lado de cada botão", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openShell(page, "/campanhas");
  const board = page
    .locator("header")
    .filter({ has: page.getByRole("navigation") })
    .first();
  await expect(board).toHaveCSS("width", "232px");
  await page.getByRole("button", { name: "Recolher o menu" }).click();
  await expect(board).toHaveCSS("width", "64px");
  await page.reload();
  await expect(board).toHaveCSS("width", "64px");

  const toggle = page.getByRole("button", { name: "Abrir o menu" });
  await toggle.hover();
  const tip = toggle.locator("span");
  await expect(tip).toHaveCSS("opacity", "1");
  const button = await rect(toggle);
  const label = await rect(tip);
  expect(Math.abs(label.y + label.height / 2 - (button.y + button.height / 2))).toBeLessThan(2);
  expect(label.x).toBeGreaterThan(button.x + button.width);
  await expectInViewport(page, tip);

  const note = page.getByRole("navigation", { name: "Principal" }).getByRole("link").nth(1);
  await note.hover();
  await expect(note.locator("span")).toHaveCSS("opacity", "1");
  await expect(note).toHaveCSS("width", "44px");
});

test("o item da página atual fica em tom suave e a navegação troca a marca", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openShell(page, "/campanhas");
  const nav = page.getByRole("navigation", { name: "Principal" });
  const current = nav.getByRole("link", { name: "Campanhas" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toHaveCSS("background-color", "rgba(176, 38, 255, 0.15)");
  await expect(current).toHaveCSS("min-height", "40px");
  await expect(current.locator("svg")).toHaveCSS("width", "19px");
  const notes = nav.getByRole("link");
  const heights = await notes.evaluateAll((links) =>
    links.map((link) => link.getBoundingClientRect().height),
  );
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(40);
  const scroll = await nav.evaluate((node) => node.scrollHeight - node.clientHeight);
  expect(scroll).toBeLessThanOrEqual(0);

  await nav.getByRole("link", { name: "Lixeira" }).click();
  await expect(page).toHaveURL(/\/lixeira$/);
  await expect(nav.getByRole("link", { name: "Lixeira" })).toHaveAttribute("aria-current", "page");
  await expect(current).not.toHaveAttribute("aria-current", "page");
});

test("o menu da conta abre dentro da tela e fecha com Esc e com clique fora", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 700 });
  await openShell(page, "/campanhas");
  const trigger = page.getByRole("button", { name: /^Conta de / });
  await trigger.click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS("width", "280px");
  await expectInViewport(page, menu);
  await expect(trigger.locator("svg").last()).toHaveCSS("rotate", "180deg");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.getByRole("button", { name: "Recolher o menu" }).click();
  await trigger.click();
  await expect(menu).toBeVisible();
  await expect(menu.getByText("20 natural")).toBeVisible();
  await expectInViewport(page, menu);
  await page.mouse.click(900, 100);
  await expect(menu).toBeHidden();
});

test("o menu mostra a capa, a seta e o botão da mesa da campanha aberta", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openShell(page, "/campanhas/c1");
  const block = page.getByRole("region", { name: "Campanha aberta" });
  const link = block.getByRole("link", { name: "Abrir a mesa" });
  await expect(link).toHaveAttribute("href", "/mesa/t-c1");
  await expect(block.getByRole("link", { name: "Lixeira" })).toHaveCount(0);
  await block.getByRole("button", { name: /campanha aberta/ }).click();
  await expect(page.getByRole("menuitemradio", { name: first.name })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(page.getByRole("menuitemradio", { name: second.name })).toHaveAttribute(
    "aria-checked",
    "false",
  );
  await page.keyboard.press("Escape");

  await page.evaluate(() =>
    localStorage.setItem(
      "dicenode-live-table",
      JSON.stringify({ tabletopId: "t-c1", at: Date.now() }),
    ),
  );
  await expect(block.getByRole("link", { name: "Voltar à mesa no ar" })).toBeVisible({
    timeout: 8_000,
  });
});

test("o seletor troca de campanha e fecha a campanha aberta", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openShell(page, "/campanhas/c1");
  const nav = page.getByRole("navigation", { name: "Principal" });
  const switcher = nav.getByRole("button", { name: /campanha aberta/ });
  await expect(switcher).toHaveCSS("min-height", "56px");
  await expect(switcher).toHaveCSS("background-color", "rgb(27, 27, 27)");
  await switcher.click();
  await page.getByRole("menuitemradio", { name: second.name }).click();
  await expect(page).toHaveURL(/\/campanhas\/c2$/);
  await expect(page.getByText(second.name).first()).toBeVisible();

  await nav.getByRole("button", { name: /campanha aberta/ }).click();
  await page.getByRole("menuitem", { name: "Fechar campanha" }).click();
  await expect(page).toHaveURL(/\/campanhas$/);
  await expect(nav.getByRole("button", { name: /campanha aberta/ })).toHaveCount(0);
});

test("Ctrl K busca em tudo e leva para a página", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openShell(page, "/campanhas");
  await expect(page.getByRole("button", { name: "Buscar em tudo" })).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Buscar em tudo" }).fill("catal");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/catalogo$/);
});

test("no celular a barra do pé não cobre o conteúdo e o Mais lista todas as páginas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await openShell(page, "/campanhas");
  const bar = page.getByRole("navigation", { name: "Principal" });
  const barBox = await rect(bar);
  expect(barBox.y + barBox.height).toBe(800);
  const main = page.locator("#conteudo");
  const padding = await main.evaluate((node) => parseFloat(getComputedStyle(node).paddingBottom));
  expect(padding).toBeGreaterThanOrEqual(barBox.height);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  const item = bar.getByRole("link", { name: "Campanhas" });
  await expect(item).toHaveCSS("min-height", "54px");
  await expect(item).toHaveAttribute("aria-current", "page");

  await bar.getByRole("button", { name: "Mais" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet).toBeVisible();
  const pages = sheet.getByRole("navigation", { name: "Mais páginas" });
  await expect(pages.getByRole("link", { name: "Campanhas" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(pages.getByRole("link", { name: "Lixeira" })).toHaveCSS("min-height", "44px");
  await expect(sheet.getByRole("button", { name: "Sair da conta" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("no celular a campanha aberta põe a mesa no meio da barra e o nome longo não cria rolagem", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openShell(page, "/campanhas/c1/membros");
  const bar = page.getByRole("navigation", { name: "Principal" });
  await expect(bar.locator("a, button")).toHaveText([
    "Geral",
    "Agentes",
    "Mesa",
    "Bestiário",
    "Mais",
  ]);
  await expect(bar.getByRole("link", { name: "Mesa" })).toHaveAttribute("href", "/mesa/t-c1");
  expect(first.name.length).toBeGreaterThanOrEqual(60);
  await expect(
    page.getByRole("button", { name: `${first.name}, trocar de campanha` }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await bar.getByRole("button", { name: "Mais" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu" });
  await expect(sheet.getByRole("link", { name: "Abrir a mesa" })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Membros" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("a pergunta de jogar ou mestrar marca a escolha em tom suave", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openShell(page, "/campanhas", null);
  const dialog = page.getByRole("dialog", { name: "Como você vai usar o DiceNode?" });
  await expect(dialog).toBeVisible();
  const group = dialog.getByRole("group", { name: "Jogar ou mestrar" });
  const columns = await group.evaluate(
    (node) => getComputedStyle(node).gridTemplateColumns.split(" ").length,
  );
  expect(columns).toBe(3);
  const labels = ["Vou jogar", "Vou mestrar", "Os dois"].map((name) =>
    group.getByText(name, { exact: true }).boundingBox(),
  );
  expect(new Set((await Promise.all(labels)).map((box) => Math.round(box!.y))).size).toBe(1);
  const option = group.getByRole("button").nth(1);
  await option.click();
  await expect(option).toHaveAttribute("aria-pressed", "true");
  await expect(option).toHaveCSS("background-color", "rgba(176, 38, 255, 0.15)");
  await expect(option.locator("svg").first()).toHaveCSS("color", "rgb(192, 81, 255)");
  await expect(dialog.getByRole("button", { name: "Começar" })).toBeEnabled();
});

test("o nível do zoom da mesa usa números tabulares", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openBlankTable(page);
  const level = page.getByRole("group", { name: "Zoom do mapa" }).locator("[aria-live]");
  await expect(level).toHaveCSS("font-variant-numeric", "tabular-nums");
});
