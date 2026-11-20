import { appendFileSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { AxeResults } from "axe-core";
import { expect, test, type Page } from "@playwright/test";
import { ws } from "msw";
import { FAKE_API } from "../../../playwright.config";
import { creatures, ids, objectItems, signedAssets, tokenItems } from "./fixtures/archive";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { pngOf } from "./table";

const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const CHARACTER_ID = "f6f6f6f6-0000-4000-8000-000000000001";
const INVITE = "a".repeat(64);
const now = "2026-11-09T12:00:00Z";
const catalog: unknown = JSON.parse(
  readFileSync(new URL("./fixtures/catalog.json", import.meta.url), "utf8"),
);

const campaign = {
  id: CAMPAIGN_ID,
  name: "O Segredo na Ilha",
  description: "Investigação na ilha de Santo Berço.",
  deletedAt: null,
  tabletopId: TABLETOP_ID,
  tabletopUpdatedAt: now,
  role: "master",
  createdAt: now,
  updatedAt: now,
};

const tabletop = {
  id: TABLETOP_ID,
  campaignId: CAMPAIGN_ID,
  name: "Mansão, térreo",
  revision: 3,
  snapshotUpdatedAt: now,
  deletedAt: null,
  previousSnapshotAt: null,
  createdAt: now,
  updatedAt: now,
};

const character = {
  id: CHARACTER_ID,
  ownerId: profile.id,
  campaignId: CAMPAIGN_ID,
  name: "Agatha Volkova",
  playerName: "Bia",
  system: "ordem-paranormal",
  imageAssetId: null,
  revision: 1,
  data: {
    v: 1,
    attributes: { agi: 2, for: 1, int: 1, pre: 2, vig: 2 },
    origin: { id: "militar", label: "Militar" },
    klass: { id: "combatente", label: "Combatente" },
    progression: { nex: 5 },
    skills: { luta: { trained: 5, other: 0 } },
    vitals: { pv: 20, pe: 4, san: 12, pd: 0 },
    attacks: [{ id: "atk-1", name: "Faca", bonus: 5, damage: "1d4+2 corte", notes: "" }],
  },
  notes: null,
  deletedAt: null,
  createdAt: now,
  updatedAt: now,
};

const api = {
  "GET /profile": ok(profile),
  "GET /profile/details": ok({
    userId: profile.id,
    displayName: profile.displayName,
    relation: "self",
    avatarUrl: null,
    coverUrl: null,
  }),
  "GET /campaigns": ok({ campaigns: [campaign] }),
  "GET /campaigns?trash=true": ok({ campaigns: [] }),
  "GET /tabletops/trash": ok({ tabletops: [] }),
  "GET /characters?trash=true": ok({ characters: [] }),
  [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({
    members: [
      { userId: profile.id, role: "master", displayName: "Mestre", creator: true, joinedAt: now },
      { userId: "user-2", role: "player", displayName: "Beto", creator: false, joinedAt: now },
    ],
  }),
  [`GET /campaigns/${CAMPAIGN_ID}/invites`]: ok({ invites: [] }),
  [`GET /tabletops/${TABLETOP_ID}`]: ok(tabletop),
  [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok({
    ...tabletop,
    snapshot: {
      version: 2,
      title: "Mansão, térreo",
      activeSceneId: "scene-1",
      playerSceneId: "scene-1",
      scenes: [
        {
          id: "scene-1",
          name: "Porão",
          tokens: [
            { id: "token-1", name: "Zumbi de Sangue", x: 600, y: 400, creatureId: ids.zumbiSheet },
          ],
        },
      ],
    },
  }),
  "GET /library/tokens": ok({ items: tokenItems }),
  "GET /library/objects": ok({ items: objectItems }),
  "GET /bestiary": ok({ creatures }),
  "POST /assets/sign": ok(signedAssets),
  "GET /characters": ok({ characters: [character] }),
  [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [character] }),
  [`GET /characters/${CHARACTER_ID}`]: ok(character),
  [`GET /characters/${CHARACTER_ID}/rolls`]: ok({ rolls: [] }),
  "GET /catalog": ok(catalog),
  [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: ok(catalog),
  [`GET /invites/${INVITE}`]: ok({
    status: "pending",
    campaignName: "O Segredo na Ilha",
    invitedBy: "Mestre",
    expiresAt: "2026-12-01T00:00:00Z",
    emailHint: null,
  }),
};

test("adds and reloads a shared pose from the agent sheet", async ({ page }) => {
  const pose = ids.vultoImage;
  let record = {
    ...character,
    data: { ...character.data, tokenAssetId: ids.zumbiImage, tokenVariantAssetIds: [] as string[] },
  };
  await page.setViewportSize({ width: 390, height: 844 });
  await storeSession(page, tokens("sheet-poses"));
  const calls = await mockApi(page, {
    ...api,
    [`GET /characters/${CHARACTER_ID}`]: () => ok(record)(),
    [`PUT /characters/${CHARACTER_ID}/data`]: ({ body }) => {
      const { data } = body as { data: typeof record.data };
      record = { ...record, data, revision: record.revision + 1 };
      return ok(record)();
    },
    [`POST /campaigns/${CAMPAIGN_ID}/assets/sign`]: ok(signedAssets),
    "POST /assets/upload": ok({ id: pose, contentType: "image/png", sizeBytes: 100 }),
  });
  const open = async () => {
    await page.getByRole("tab", { name: "Token", exact: true }).click();
    await page
      .locator("summary")
      .filter({ hasText: /^Variantes$/ })
      .click();
  };
  await page.goto(`/fichas/${CHARACTER_ID}`);
  await open();
  await expect(page.getByRole("button", { name: "Variante 1", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const image = await pngOf(
    page,
    '<svg width="24" height="24"><rect width="24" height="24" fill="blue"/></svg>',
    24,
    24,
  );
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Adicionar variante 2" }).click();
  await (await chooser).setFiles({ name: "caida.png", mimeType: "image/png", buffer: image });
  const second = page.getByRole("button", { name: "Variante 2", exact: true });
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => calls.find((call) => call.path === `PUT /characters/${CHARACTER_ID}/data`)?.body)
    .toMatchObject({
      expectedRevision: 1,
      data: {
        attributes: character.data.attributes,
        tokenAssetId: ids.zumbiImage,
        tokenVariantAssetIds: [ids.zumbiImage, pose],
      },
    });
  await page.reload();
  await open();
  await expect(page.getByRole("button", { name: "Adicionar variante 3" })).toBeVisible();
  await second.click();
  await expect(page.getByRole("button", { name: "Trocar token" }).locator("img")).toHaveAttribute(
    "src",
    signedAssets.assets.find((asset) => asset.id === pose)!.url,
  );
});

test("adds a shared pose from the creature sheet", async ({ page }) => {
  let creature = creatures[0]!;
  const extraPose = ids.vultoImage;
  await storeSession(page, tokens("creature-poses"));
  const calls = await mockApi(page, {
    ...api,
    "GET /bestiary": () => ok({ creatures: [creature] })(),
    [`PATCH /bestiary/${creature.id}`]: ({ body }) => {
      creature = { ...creature, data: (body as { data: typeof creature.data }).data };
      return ok(creature)();
    },
    "POST /assets/upload": ok({ id: extraPose, contentType: "image/png", sizeBytes: 100 }),
  });
  const open = () =>
    page
      .locator("summary")
      .filter({ hasText: /^Variantes$/ })
      .click();
  await page.goto(`/arquivo/${ids.zumbi}`);
  await open();
  const image = await pngOf(
    page,
    '<svg width="24" height="24"><rect width="24" height="24" fill="green"/></svg>',
    24,
    24,
  );
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Adicionar variante 2" }).click();
  await (await chooser).setFiles({ name: "pose.png", mimeType: "image/png", buffer: image });
  const second = page.getByRole("button", { name: "Variante 2", exact: true });
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => calls.find((call) => call.path === `PATCH /bestiary/${creature.id}`)?.body)
    .toMatchObject({
      data: {
        pv: 100,
        libraryItemId: ids.zumbi,
        tokenVariantAssetIds: [ids.zumbiImage, extraPose],
      },
    });
  await page.reload();
  await open();
  await expect(page.getByRole("button", { name: "Adicionar variante 3" })).toBeVisible();
  await second.click();
  await expect(
    page.getByRole("region", { name: "Token", exact: true }).locator("img").first(),
  ).toHaveAttribute("src", signedAssets.assets.find((asset) => asset.id === extraPose)!.url);
});

test("delivers the existing sheet and archives it from its agent card", async ({ page }) => {
  const playerId = "bbbbbbbb-0000-4000-8000-000000000002";
  let agent = { ...character, campaignId: null as string | null };
  let archived = false;
  await storeSession(page, tokens("deliver"));
  const calls = await mockApi(page, {
    ...api,
    "GET /characters": () => ok({ characters: archived ? [] : [agent] })(),
    [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({
      members: [
        { userId: profile.id, role: "master", displayName: "Mestre", creator: true, joinedAt: now },
        { userId: playerId, role: "player", displayName: "Bia", creator: false, joinedAt: now },
      ],
    }),
    [`POST /characters/${CHARACTER_ID}/deliver`]: () => {
      agent = { ...agent, ownerId: playerId, campaignId: CAMPAIGN_ID };
      return ok(agent)();
    },
    [`DELETE /characters/${CHARACTER_ID}`]: () => {
      archived = true;
      return { status: 204 };
    },
  });
  await page.goto("/fichas");
  const actions = page.getByRole("group", { name: `Ações de ${character.name}` });
  await expect(actions.getByRole("link", { name: "Abrir ficha" })).toHaveAttribute(
    "href",
    `/fichas/${CHARACTER_ID}`,
  );
  const buttons = actions.locator("a, button");
  await expect(buttons).toHaveCount(3);
  const design = await buttons.evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return [element.getBoundingClientRect().top, style.backgroundColor, style.font];
    }),
  );
  expect(design).toEqual([design[0], design[0], design[0]]);
  async function checkPointerTargets() {
    const bounds = await buttons.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON()),
    );
    for (const [index, box] of bounds.entries()) {
      const x = box.x + box.width / 2;
      await page.mouse.move(x, box.bottom - 1);
      await expect(actions.locator(":scope > :hover")).toHaveText(
        await buttons.nth(index).innerText(),
      );
      await page.mouse.move(x, box.bottom + 2);
      await expect(actions.locator(":scope > :hover")).toHaveCount(0);
      expect(await buttons.nth(index).boundingBox()).toEqual({
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
      });
    }
  }
  await checkPointerTargets();
  await page.getByRole("button", { name: "Grade", exact: true }).click();
  await expect(actions).toHaveAttribute("data-view", "grid");
  await checkPointerTargets();
  await expect(buttons).toHaveCount(3);
  await page.getByRole("button", { name: "Lista", exact: true }).click();
  await actions.getByRole("button", { name: "Entregar ficha" }).click();
  const delivery = page.getByRole("alertdialog", { name: `Entregar ${character.name}` });
  await delivery.getByLabel("Jogador da campanha").selectOption(playerId);
  await delivery.getByRole("button", { name: "Entregar ficha" }).click();
  await expect(delivery).toBeHidden();
  await expect(actions.getByRole("button", { name: "Entregar ficha" })).toHaveCount(0);
  expect(
    calls.find((call) => call.path === `POST /characters/${CHARACTER_ID}/deliver`)?.body,
  ).toEqual({ campaignId: CAMPAIGN_ID, playerId });

  await actions.getByRole("button", { name: "Mandar para a lixeira" }).click();
  const archive = page.getByRole("alertdialog", { name: /lixeira/ });
  await archive.getByRole("button", { name: "Cancelar" }).click();
  expect(archived).toBe(false);
  await actions.getByRole("button", { name: "Mandar para a lixeira" }).click();
  await archive.getByRole("button", { name: "Mandar para a lixeira" }).click();
  await expect(actions).toHaveCount(0);
  expect(archived).toBe(true);
});

const liveSnapshot = {
  type: "snapshot",
  revision: 1,
  title: "Mansão, térreo",
  sceneNumber: "01",
  scene: {
    id: "scene-1",
    name: "Porão",
    tokens: [
      {
        id: "token-1",
        name: "Agatha",
        x: 600,
        y: 400,
        size: 100,
        ownerId: profile.id,
        characterId: CHARACTER_ID,
      },
      { id: "token-2", name: "Zumbi de Sangue", x: 900, y: 500, size: 100 },
    ],
  },
  objectImages: {},
  images: {},
  assets: {},
  initiative: {
    round: 1,
    currentId: "i1",
    combatants: [
      { id: "i1", name: "Agatha", tokenId: "token-1", color: null },
      { id: "i2", name: "Zumbi de Sangue", tokenId: "token-2", color: null },
    ],
  },
  camera: null,
  ownTokensMovable: true,
};

const live = ws.link(`${FAKE_API.replace(/^http/, "ws")}/tabletops/${TABLETOP_ID}/live`);
const liveRoom = live.addEventListener("connection", ({ client }) => {
  client.addEventListener("message", (event) => {
    const data = JSON.parse(String(event.data)) as { type: string; as?: string };
    if (data.type === "auth") {
      client.send(JSON.stringify({ type: "ready", as: data.as }));
    }
    if (data.type === "hello") {
      client.send(JSON.stringify(liveSnapshot));
    }
  });
});

interface Route {
  path: string;
  signedIn: boolean;
  ready: (page: Page) => Promise<void>;
}

const heading = (name: RegExp | string) => async (page: Page) =>
  expect(page.getByRole("heading", { name }).first()).toBeVisible();
const routes: Route[] = [
  { path: "/", signedIn: false, ready: heading(/DiceNode|mesa/i) },
  {
    path: "/guest",
    signedIn: false,
    ready: (page) => expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible(),
  },
  { path: "/campanhas", signedIn: true, ready: heading(/campanhas/i) },
  { path: "/fichas/nova", signedIn: true, ready: heading(/./) },
  {
    path: `/fichas/${CHARACTER_ID}`,
    signedIn: true,
    ready: (page) => expect(page.getByRole("region", { name: "Vitais" })).toBeVisible(),
  },
  { path: "/catalogo", signedIn: true, ready: heading(/./) },
];

const viewports = [
  { label: "desktop", width: 1440, height: 900 },
  { label: "mobile", width: 390, height: 844 },
];

const REPORT = process.env.SMOKE_REPORT;
const TOKEN = "[data-token-id]";

async function inspect(page: Page, calls: { path: string }[], errors: string[], label: string) {
  await page.waitForTimeout(300);
  const scan = () =>
    new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);
  const results = [await scan().exclude(TOKEN).analyze()];
  if ((await page.locator(TOKEN).count()) > 0) {
    results.push(
      await scan().include(TOKEN).disableRules(["label-content-name-mismatch"]).analyze(),
    );
  }
  const underBar = await targetsUnderSheetBar(page, results);
  const violations = results
    .flatMap((axe) => axe.violations)
    .map((violation) => ({
      ...violation,
      nodes: violation.nodes.filter(
        (node) => violation.id !== "target-size" || !underBar.has(node.target.join(" ")),
      ),
    }))
    .filter((violation) => violation.nodes.length > 0)
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(" ")).slice(0, 6),
      count: violation.nodes.length,
    }));
  const overflow = await page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement;
    return root.scrollWidth - window.innerWidth;
  });
  const unmocked = calls.map((call) => call.path).filter((path) => !Object.hasOwn(api, path));
  if (REPORT) {
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("button, a[href], input, select, textarea, [role=button]")]
        .map((node) => ({ node, box: node.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 0 && box.height > 0 && (box.width < 44 || box.height < 44))
        .map(
          ({ node, box }) =>
            `${node.getAttribute("aria-label") ?? node.textContent?.trim().slice(0, 24) ?? node.tagName} ${Math.round(box.width)}x${Math.round(box.height)}`,
        ),
    );
    await page.screenshot({ path: `${REPORT}.shots/${label.replace(/[^a-z0-9]+/gi, "-")}.png` });
    appendFileSync(
      REPORT,
      `${JSON.stringify({ label, violations, overflow, errors, unmocked, small })}
`,
    );
    return;
  }
  expect(violations).toEqual([]);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
  expect(unmocked).toEqual([]);
}

async function targetsUnderSheetBar(page: Page, results: AxeResults[]) {
  const targets = results
    .flatMap((axe) => axe.violations)
    .filter((violation) => violation.id === "target-size")
    .flatMap((violation) => violation.nodes.map((node) => node.target.join(" ")));
  const covered = await page.evaluate((selectors) => {
    const bar = document.querySelector('nav[aria-label="Partes da ficha"]');
    if (!bar) return [];
    const top = bar.getBoundingClientRect().top;
    return selectors.filter(
      (selector) => (document.querySelector(selector)?.getBoundingClientRect().bottom ?? 0) > top,
    );
  }, targets);
  return new Set(covered);
}

async function prepare(page: Page, viewport: (typeof viewports)[number], signedIn: boolean) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize(viewport);
  if (signedIn) {
    await storeSession(page, tokens("smoke"));
  }
  const calls = await mockApi(page, api, [liveRoom]);
  return { errors, calls };
}

for (const viewport of viewports) {
  test.describe(viewport.label, () => {
    if (viewport.label === "mobile") {
      test.use({ hasTouch: true, isMobile: true });
    }

    for (const route of routes) {
      test(route.path, async ({ page }) => {
        const { errors, calls } = await prepare(page, viewport, route.signedIn);
        await page.goto(route.path);
        await route.ready(page);
        await inspect(page, calls, errors, `${viewport.label} ${route.path}`);
      });
    }
  });
}
