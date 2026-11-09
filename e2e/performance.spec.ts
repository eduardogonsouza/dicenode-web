import { expect, test, type Page } from "@playwright/test";

const TOKENS = 1_000;
const SCENES = 200;
const HEAVY_TOKENS = 30;
const DRAGS = 20;
const INPUT_TO_PAINT_P95_MS = 25;
const LONG_TASK_MS = 50;
const MAX_SCENE_WRITES = 3;

interface Probe {
  latencies: number[];
  longTasks: number[];
  sceneWrites: number;
}

declare global {
  interface Window {
    probe: Probe;
  }
}

function token(index: number, columns: number, spacing: number, extra = {}) {
  return {
    id: `token-${index}`,
    name: `Token ${index + 1}`,
    x: 25 + (index % columns) * spacing,
    y: 25 + Math.floor(index / columns) * spacing,
    size: 36,
    color: "#e9e3cf",
    hp: { current: 10, max: 20 },
    ...extra,
  };
}

function denseTable() {
  const tokens = Array.from({ length: TOKENS }, (_, index) => token(index, 40, 40));
  return {
    title: "Mil tokens",
    scenes: [{ id: "scene-dense", name: "Multidão", tokens }],
    playerSceneId: "scene-dense",
  };
}

function manyScenes() {
  const scenes = Array.from({ length: SCENES }, (_, scene) => ({
    id: `scene-${scene}`,
    name: `Cena ${scene + 1}`,
    tokens: Array.from({ length: 20 }, (_, index) => token(index, 5, 160)),
  }));
  return { title: "Duzentas cenas", scenes, playerSceneId: "scene-0" };
}

function percentile(values: number[], rank: number) {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * rank))] ?? 0;
}

async function installProbe(page: Page) {
  await page.addInitScript(() => {
    window.probe = { latencies: [], longTasks: [], sceneWrites: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.probe.longTasks.push(entry.duration);
      }
    }).observe({ type: "longtask" });
    window.addEventListener(
      "pointermove",
      (event) => {
        requestAnimationFrame(() =>
          window.probe.latencies.push(performance.now() - event.timeStamp),
        );
      },
      { capture: true },
    );
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<typeof put>) {
      if (this.name === "scenes") {
        window.probe.sceneWrites += 1;
      }
      return put.apply(this, args);
    };
  });
}

async function openWithJournal(page: Page, table: unknown) {
  await installProbe(page);
  await page.goto("/");
  await page.evaluate(
    (value) => localStorage.setItem("dicenode-journal:guest", JSON.stringify(value)),
    table,
  );
  await page.goto("/guest");
}

async function resetProbe(page: Page) {
  await page.evaluate(() => {
    window.probe.latencies = [];
    window.probe.longTasks = [];
  });
}

async function readProbe(page: Page): Promise<Probe> {
  return page.evaluate(() => window.probe);
}

function boardToken(page: Page, index: number) {
  return page
    .getByRole("group", { name: /Mapa da cena/ })
    .locator(`[data-token-id="token-${index}"]`);
}

async function tokenCenter(page: Page, index: number) {
  return boardToken(page, index)
    .locator("circle")
    .first()
    .evaluate((circle) => {
      const box = circle.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
}

async function dragTokens(page: Page, indexes: number[], label: string) {
  await resetProbe(page);
  const writesBefore = (await readProbe(page)).sceneWrites;
  for (const index of indexes) {
    const from = await tokenCenter(page, index);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y + 30, { steps: 12 });
    await page.mouse.up();
  }
  const probe = await readProbe(page);
  const p95 = percentile(probe.latencies, 0.95);
  const longest = Math.max(0, ...probe.longTasks);
  console.log(
    `${label}: input-to-paint p95 ${p95.toFixed(1)} ms, longest task ${longest.toFixed(0)} ms`,
  );
  expect(p95).toBeLessThanOrEqual(INPUT_TO_PAINT_P95_MS);
  expect(longest).toBeLessThanOrEqual(LONG_TASK_MS);
  expect(probe.sceneWrites - writesBefore).toBeLessThanOrEqual(MAX_SCENE_WRITES);
  return writesBefore;
}

async function expectFlushWithinBudget(page: Page, writesBefore: number) {
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect
    .poll(async () => (await readProbe(page)).sceneWrites - writesBefore)
    .toBeGreaterThanOrEqual(1);
  expect((await readProbe(page)).sceneWrites - writesBefore).toBeLessThanOrEqual(MAX_SCENE_WRITES);
}

const spread = (count: number, start: number, step: number) =>
  Array.from({ length: count }, (_, drag) => start + drag * step);

test.describe("a table with a thousand tokens", () => {
  test.setTimeout(120_000);

  test.beforeEach(async ({ page }) => {
    await openWithJournal(page, denseTable());
    await expect(page.locator("[data-token-id]")).toHaveCount(TOKENS * 2);
  });

  test("drags stay responsive and are saved in a single write", async ({ page }) => {
    const writesBefore = await dragTokens(page, spread(DRAGS, 400, 7), "1000 tokens, drag");
    await expectFlushWithinBudget(page, writesBefore);
  });

  test("zooming with the wheel does not block the page", async ({ page }) => {
    const board = page.getByRole("group", { name: /Mapa da cena/ });
    const box = await board.boundingBox();
    if (!box) {
      throw new Error("o mapa não está na tela");
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await resetProbe(page);

    for (let step = 0; step < 12; step += 1) {
      await page.mouse.wheel(0, step < 6 ? -120 : 120);
    }
    await page.waitForTimeout(300);

    const { longTasks } = await readProbe(page);
    const longest = Math.max(0, ...longTasks);
    console.log(`zoom: longest task ${longest.toFixed(0)} ms over ${longTasks.length} long tasks`);
    expect(longest).toBeLessThanOrEqual(LONG_TASK_MS);
  });

  test("the players' screen in a second window does not slow the master down", async ({
    page,
    context,
  }) => {
    const screen = await context.newPage();
    await screen.goto("/guest/jogadores");
    await expect(screen.locator("[data-token-id]")).toHaveCount(TOKENS);
    await page.bringToFront();

    await dragTokens(page, spread(DRAGS, 400, 7), "1000 tokens, drag with the players watching");
    const moved = await boardToken(page, 400).getAttribute("style");
    await expect(screen.locator('[data-token-id="token-400"]')).toHaveAttribute(
      "style",
      moved ?? "",
    );
  });
});

test.describe("a table with two hundred scenes", () => {
  test.setTimeout(120_000);

  test("drags in one scene ignore the other hundred and ninety-nine", async ({ page }) => {
    await openWithJournal(page, manyScenes());
    await expect(page.getByRole("tab")).toHaveCount(SCENES);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
    await expect.poll(async () => (await readProbe(page)).sceneWrites).toBe(SCENES);
    const writesBefore = await dragTokens(page, spread(DRAGS, 0, 1), "200 scenes, drag");
    await expectFlushWithinBudget(page, writesBefore);
  });
});

test.describe("a table with heavy token images", () => {
  test.setTimeout(180_000);

  test("big images keep drags light and out of the scene writes", async ({ page }) => {
    await installProbe(page);
    await page.goto("/guest");
    await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
    const images = await page.evaluate((count) => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("sem canvas 2d");
      }
      return Array.from({ length: count }, () => {
        const pixels = context.createImageData(512, 512);
        for (let offset = 0; offset < pixels.data.length; offset += 65_536) {
          crypto.getRandomValues(pixels.data.subarray(offset, offset + 65_536));
        }
        for (let alpha = 3; alpha < pixels.data.length; alpha += 4) {
          pixels.data[alpha] = 255;
        }
        context.putImageData(pixels, 0, 0);
        return canvas.toDataURL("image/png");
      });
    }, HEAVY_TOKENS);
    const table = {
      title: "Retratos pesados",
      scenes: [
        {
          id: "scene-heavy",
          name: "Galeria",
          tokens: images.map((image, index) =>
            token(index, 6, 220, { size: 120, imageDataUrl: image }),
          ),
        },
      ],
      playerSceneId: "scene-heavy",
    };

    await page.getByRole("button", { name: "Menu da mesa" }).click();
    await page.getByRole("menuitem", { name: "Começar mesa nova…" }).click();
    await page.getByRole("button", { name: "Trocar a mesa" }).click();
    await page.locator("input[accept='application/json,.json']").setInputFiles({
      name: "retratos.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(table)),
    });
    await page.getByRole("button", { name: "Trocar a mesa" }).click();
    await expect(page.locator("[data-token-id]")).toHaveCount(HEAVY_TOKENS * 2);
    await page.waitForTimeout(1_000);

    const writesBefore = await dragTokens(
      page,
      spread(DRAGS, 0, 1).map((index) => index % HEAVY_TOKENS),
      "30 heavy images, drag",
    );
    await expectFlushWithinBudget(page, writesBefore);
  });
});
