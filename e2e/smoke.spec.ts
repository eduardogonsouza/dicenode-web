import { appendFileSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ws } from "msw";
import { FAKE_API } from "../playwright.config";
import { creatures, ids, objectItems, signedAssets, tokenItems } from "./fixtures/archive";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { clickAt, openBlankTable, panelButton } from "./table";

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
  "GET /catalog": ok(catalog),
  [`GET /invites/${INVITE}`]: ok({
    status: "pending",
    campaignName: "O Segredo na Ilha",
    invitedBy: "Mestre",
    expiresAt: "2026-12-01T00:00:00Z",
    emailHint: null,
  }),
};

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
const board = async (page: Page) =>
  expect(page.locator("[data-token-id], [data-waiting]").first()).toBeVisible();

const routes: Route[] = [
  { path: "/", signedIn: false, ready: heading(/DiceNode|mesa/i) },
  { path: "/auth/cadastro", signedIn: false, ready: heading(/conta/i) },
  { path: "/auth/esqueci", signedIn: false, ready: heading(/senha/i) },
  { path: `/convite/${INVITE}`, signedIn: false, ready: heading(/Segredo|convite/i) },
  { path: "/rota-que-nao-existe", signedIn: false, ready: heading(/./) },
  {
    path: "/guest",
    signedIn: false,
    ready: (page) => expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible(),
  },
  { path: "/guest/jogadores", signedIn: false, ready: board },
  { path: "/campanhas", signedIn: true, ready: heading(/campanhas/i) },
  {
    path: `/campanhas/${CAMPAIGN_ID}`,
    signedIn: true,
    ready: (page) =>
      expect(page.locator(`#pasta-${CAMPAIGN_ID}`).getByText("Mansão, térreo")).toBeVisible(),
  },
  { path: "/arquivo", signedIn: true, ready: heading(/Sangue/) },
  {
    path: `/arquivo/${ids.zumbi}`,
    signedIn: true,
    ready: (page) =>
      expect(page.getByRole("article", { name: "Página de Zumbi de Sangue" })).toBeVisible(),
  },
  { path: "/arquivo/objetos", signedIn: true, ready: heading(/objetos/i) },
  { path: "/fichas", signedIn: true, ready: heading(/fichas/i) },
  { path: "/fichas/nova", signedIn: true, ready: heading(/./) },
  {
    path: `/fichas/${CHARACTER_ID}`,
    signedIn: true,
    ready: (page) => expect(page.getByLabel("Nome do agente")).toHaveValue("Agatha Volkova"),
  },
  { path: "/catalogo", signedIn: true, ready: heading(/./) },
  { path: "/lixeira", signedIn: true, ready: heading(/lixeira/i) },
  { path: "/configuracoes", signedIn: true, ready: heading(/configura/i) },
  {
    path: `/mesa/${TABLETOP_ID}`,
    signedIn: true,
    ready: (page) => expect(page.locator("[data-token-id]").first()).toBeVisible(),
  },
  { path: `/mesa/${TABLETOP_ID}/jogadores`, signedIn: true, ready: board },
];

const PANEL_LABELS = [
  "Ficha",
  "Biblioteca",
  "Cena",
  "Camadas",
  "Ordem de ação",
  "Dados",
  "Áudio",
  "Jogadores veem",
];

interface State {
  name: string;
  signedIn: boolean;
  open: (page: Page) => Promise<void>;
}

async function openPanel(page: Page, label: string) {
  const button = panelButton(page, label);
  if ((await button.getAttribute("aria-expanded")) !== "true") {
    await button.click();
  }
}

const states: State[] = [
  ...PANEL_LABELS.map((label) => ({
    name: `painel ${label}`,
    signedIn: false,
    open: async (page: Page) => {
      await openBlankTable(page);
      await page.keyboard.press("t");
      await clickAt(page, 500, 400);
      await page.keyboard.press("v");
      await openPanel(page, label);
    },
  })),
  {
    name: "paleta de comandos",
    signedIn: false,
    open: async (page) => {
      await openBlankTable(page);
      await page.keyboard.press("Control+k");
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  {
    name: "atalhos",
    signedIn: false,
    open: async (page) => {
      await openBlankTable(page);
      await page.keyboard.press("?");
      await expect(page.getByRole("dialog", { name: "Atalhos" })).toBeVisible();
    },
  },
  {
    name: "menu da mesa",
    signedIn: false,
    open: async (page) => {
      await openBlankTable(page);
      await page.getByRole("button", { name: "Menu da mesa" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
    },
  },
  {
    name: "renomear a mesa",
    signedIn: true,
    open: async (page) => {
      await page.goto(`/campanhas/${CAMPAIGN_ID}`);
      await page.getByRole("button", { name: "Renomear" }).click();
      const dialog = page.getByRole("dialog", { name: "Renomear a mesa" });
      await expect(dialog.getByRole("textbox")).toBeFocused();
    },
  },
  {
    name: "ficha de mão",
    signedIn: true,
    open: async (page) => {
      await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
      await page.getByRole("button", { name: "Expandir" }).click();
      await expect(page.getByRole("button", { name: "Ficha completa" })).toBeVisible();
    },
  },
  {
    name: "ficha completa na mesa",
    signedIn: true,
    open: async (page) => {
      await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
      await page.getByRole("button", { name: "Expandir" }).click();
      await page.getByRole("button", { name: "Ficha completa" }).click();
      await expect(page.getByRole("dialog", { name: "Ficha de Agatha Volkova" })).toBeVisible();
    },
  },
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
  const violations = results
    .flatMap((axe) => axe.violations)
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

    for (const state of states) {
      test(state.name, async ({ page }) => {
        const { errors, calls } = await prepare(page, viewport, state.signedIn);
        await state.open(page);
        await inspect(page, calls, errors, `${viewport.label} ${state.name}`);
      });
    }
  });
}
