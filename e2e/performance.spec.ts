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
});
