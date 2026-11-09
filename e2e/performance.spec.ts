import { expect, test, type Page } from "@playwright/test";

const TOKENS = 1_000;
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

function denseTable() {
  const tokens = Array.from({ length: TOKENS }, (_, index) => ({
    id: `token-${index}`,
    name: `Token ${index + 1}`,
    x: 25 + (index % 40) * 40,
    y: 25 + Math.floor(index / 40) * 40,
    size: 36,
    color: "#e9e3cf",
    hp: { current: 10, max: 20 },
  }));
  return {
    title: "Mil tokens",
    scenes: [{ id: "scene-dense", name: "Multidão", tokens }],
    playerSceneId: "scene-dense",
  };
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

async function resetProbe(page: Page) {
  await page.evaluate(() => {
    window.probe.latencies = [];
    window.probe.longTasks = [];
  });
}

async function readProbe(page: Page): Promise<Probe> {
  return page.evaluate(() => window.probe);
}

async function tokenCenter(page: Page, index: number) {
  return page
    .locator(`[data-token-id="token-${index}"] circle`)
    .first()
    .evaluate((circle) => {
      const box = circle.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
}

test.describe("a table with a thousand tokens", () => {
  test.setTimeout(120_000);

  test.beforeEach(async ({ page }) => {
    await installProbe(page);
    await page.goto("/");
    await page.evaluate(
      (table) => localStorage.setItem("dicenode-journal:guest", JSON.stringify(table)),
      denseTable(),
    );
    await page.goto("/guest");
    await expect(page.locator("[data-token-id]")).toHaveCount(TOKENS * 2);
  });

  test("drags stay responsive and are saved in a single write", async ({ page }) => {
    await resetProbe(page);
    const writesBefore = (await readProbe(page)).sceneWrites;

    for (let drag = 0; drag < DRAGS; drag += 1) {
      const from = await tokenCenter(page, 400 + drag * 7);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 120, from.y + 60, { steps: 12 });
      await page.mouse.up();
    }

    const afterDrags = await readProbe(page);
    const p95 = percentile(afterDrags.latencies, 0.95);
    const longest = Math.max(0, ...afterDrags.longTasks);
    console.log(
      `drag: input-to-paint p95 ${p95.toFixed(1)} ms, longest task ${longest.toFixed(0)} ms`,
    );
    expect(p95).toBeLessThanOrEqual(INPUT_TO_PAINT_P95_MS);
    expect(longest).toBeLessThanOrEqual(LONG_TASK_MS);
    expect(afterDrags.sceneWrites - writesBefore).toBeLessThanOrEqual(MAX_SCENE_WRITES);

    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
    await expect
      .poll(async () => (await readProbe(page)).sceneWrites - writesBefore)
      .toBeGreaterThanOrEqual(1);
    expect((await readProbe(page)).sceneWrites - writesBefore).toBeLessThanOrEqual(
      MAX_SCENE_WRITES,
    );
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
});
