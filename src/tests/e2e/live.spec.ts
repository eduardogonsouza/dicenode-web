import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { ws } from "msw";
import { FAKE_API, mockApi, ok, profile, storeSession, tokens, type MockHandler } from "./support";
import { airControl, pngOf } from "./table";

const LIVE_PROTOCOL = 5;
const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const OLD_ASSET_ID = "aaaa1111-1111-4111-8111-111111111111";
const NOW = "2026-12-14T18:00:00Z";

const playerProfile = {
  ...profile,
  id: "user-player-1",
  email: "jogador@example.com",
  displayName: "Jogador",
};

function sha256(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

async function sampleMapImage(page: Page, color: string) {
  const png = await pngOf(
    page,
    `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="280">
      <rect width="420" height="280" fill="${color}" />
      <circle cx="140" cy="120" r="80" fill="#ffffff" fill-opacity="0.25" />
      <rect x="220" y="60" width="140" height="160" fill="#000000" fill-opacity="0.3" />
    </svg>`,
    420,
    280,
  );
  const dataUrl = `data:image/png;base64,${png.toString("base64")}`;
  return { png, dataUrl, key: sha256(dataUrl) };
}

function tabletopMeta(revision = 1) {
  return {
    id: TABLETOP_ID,
    campaignId: CAMPAIGN_ID,
    name: "Mansão",
    revision,
    snapshotUpdatedAt: NOW,
    deletedAt: null,
    previousSnapshotAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function baseMasterRoutes(extra: Record<string, MockHandler> = {}): Record<string, MockHandler> {
  return {
    "GET /profile": ok(profile),
    "GET /campaigns": ok({
      campaigns: [
        {
          id: CAMPAIGN_ID,
          name: "Caso 1",
          description: null,
          deletedAt: null,
          tabletopId: TABLETOP_ID,
          tabletopUpdatedAt: NOW,
          role: "master",
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    }),
    [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({ members: [] }),
    [`GET /campaigns/${CAMPAIGN_ID}/bestiary`]: ok({ creatures: [], tokens: [], objects: [] }),
    [`GET /campaigns/${CAMPAIGN_ID}/rolls`]: ok({ rolls: [] }),
    [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: ok({ entries: [] }),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [] }),
    "GET /characters": ok({ characters: [] }),
    "GET /library/tokens": ok({ items: [] }),
    "GET /library/objects": ok({ items: [] }),
    "GET /bestiary": ok({ creatures: [] }),
    [`GET /tabletops/${TABLETOP_ID}/forge`]: ok({ documents: [] }),
    [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok({
      ...tabletopMeta(1),
      snapshot: null,
    }),
    ...extra,
  };
}

function basePlayerRoutes(extra: Record<string, MockHandler> = {}): Record<string, MockHandler> {
  return {
    "GET /profile": ok(playerProfile),
    "GET /campaigns": ok({ campaigns: [] }),
    [`GET /tabletops/${TABLETOP_ID}`]: ok(tabletopMeta(1)),
    [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [] }),
    [`GET /tabletops/${TABLETOP_ID}/forge`]: ok({ documents: [] }),
    ...extra,
  };
}

interface WsClient {
  send: (data: string) => void;
  close: (code?: number, reason?: string) => void;
}

function createRoomHandlers() {
  const url = `${FAKE_API.replace(/^http/, "ws")}/tabletops/${TABLETOP_ID}/live`;
  const masterLink = ws.link(url);
  const playerLink = ws.link(url);
  const masters = new Set<WsClient>();
  const players = new Set<WsClient>();

  const masterHandler = masterLink.addEventListener("connection", ({ client }) => {
    let role: string | null = null;
    client.addEventListener("message", (event) => {
      const text = String(event.data);
      const parsed = JSON.parse(text) as { type?: string; as?: string };
      if (parsed.type === "auth") {
        role = parsed.as ?? "master";
        if (role === "master") {
          masters.add(client);
        }
        client.send(JSON.stringify({ type: "ready", as: role }));
        return;
      }
      if (role === "master" && parsed.type !== "peer") {
        players.forEach((peer) => peer.send(text));
      }
    });
    client.addEventListener("close", () => {
      masters.delete(client);
    });
  });

  const playerHandler = playerLink.addEventListener("connection", ({ client }) => {
    client.addEventListener("message", (event) => {
      const text = String(event.data);
      const parsed = JSON.parse(text) as { type?: string };
      if (parsed.type === "auth") {
        players.add(client);
        client.send(JSON.stringify({ type: "ready", as: "player" }));
        return;
      }
      const stamped = JSON.stringify({ from: playerProfile.id, message: parsed });
      masters.forEach((peer) => peer.send(stamped));
    });
    client.addEventListener("close", () => {
      players.delete(client);
    });
  });

  return { masterHandler, playerHandler };
}

test("old map from local copy appears on remote player without PUT /snapshot and status stays visible at 1280px", async ({
  browser,
}) => {
  const masterContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const playerContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const masterPage = await masterContext.newPage();
    const playerPage = await playerContext.newPage();
    const map2 = await sampleMapImage(masterPage, "#274c5e");
    const room = createRoomHandlers();

    const localDocument = {
      version: 2,
      title: "Mansão",
      activeSceneId: "s1",
      playerSceneId: "s1",
      shownToPlayers: false,
      scenes: [
        { id: "s1", name: "Entrada" },
        {
          id: "s2",
          name: "Porão",
          background: { imageDataUrl: map2.dataUrl, color: "#121a1d", fit: "cover" },
        },
      ],
    };

    await storeSession(masterPage, tokens("master-old"));
    await masterPage.addInitScript(
      ({ tabletopId, userId, doc, key, assetId }) => {
        localStorage.setItem("dicenode-button-labels", "false");
        localStorage.setItem("dicenode-dock-labels", "false");
        localStorage.setItem(
          `dicenode-sync:${tabletopId}`,
          JSON.stringify({ userId, revision: 1, dirty: false }),
        );
        localStorage.setItem(`dicenode-assets:${userId}`, JSON.stringify({ [key]: assetId }));
        localStorage.setItem(`dicenode-journal:cloud:${tabletopId}`, JSON.stringify(doc));
      },
      {
        tabletopId: TABLETOP_ID,
        userId: profile.id,
        doc: localDocument,
        key: map2.key,
        assetId: OLD_ASSET_ID,
      },
    );

    const masterCalls = await mockApi(masterPage, baseMasterRoutes(), [room.masterHandler]);

    await storeSession(playerPage, tokens("player-old", playerProfile));
    await mockApi(
      playerPage,
      basePlayerRoutes({
        [`POST /tabletops/${TABLETOP_ID}/assets/sign`]: () => ({
          status: 200,
          body: {
            assets: [
              {
                id: OLD_ASSET_ID,
                contentType: "image/png",
                sizeBytes: map2.png.byteLength,
                url: `${FAKE_API}/files/${OLD_ASSET_ID}`,
              },
            ],
            expiresInSeconds: 3600,
          },
        }),
        [`GET /files/${OLD_ASSET_ID}`]: () => ({
          status: 200,
          raw: map2.png,
          contentType: "image/png",
        }),
      }),
      [room.playerHandler],
    );

    await masterPage.goto(`/mesa/${TABLETOP_ID}`);
    await expect(masterPage.getByText("Salvo na conta").filter({ visible: true })).toBeVisible();

    await playerPage.goto(`/mesa/${TABLETOP_ID}/jogadores`);
    await expect(
      playerPage.getByText("A sessão começa quando o mestre abrir a cena."),
    ).toBeVisible();

    await masterPage.getByRole("tab", { name: /Porão/ }).click();
    await airControl(masterPage).getByRole("button", { name: "Mostrar Porão" }).click();

    const playerBoard = playerPage.getByRole("group", { name: /^Cena 02/ });
    await expect(playerBoard.locator("image").first()).toBeVisible();

    expect(
      masterCalls.filter((call) => call.path === `PUT /tabletops/${TABLETOP_ID}/snapshot`),
    ).toHaveLength(0);
    expect(masterCalls.filter((call) => call.path === "POST /assets/upload")).toHaveLength(0);
  } finally {
    await masterContext.close();
    await playerContext.close();
  }
});

function fakeMaster() {
  const live = ws.link(`${FAKE_API.replace(/^http/, "ws")}/tabletops/${TABLETOP_ID}/live`);
  const state: { client: WsClient | null; drags: Array<Record<string, unknown>>; hp: number } = {
    client: null,
    drags: [],
    hp: 10,
  };
  const snapshot = (revision: number) =>
    JSON.stringify({
      type: "snapshot",
      protocol: LIVE_PROTOCOL,
      revision,
      title: "Mansão",
      sceneNumber: "01",
      scene: {
        id: "s1",
        name: "Porão",
        tokens: [
          {
            id: "agente",
            name: "Agente",
            x: 400,
            y: 500,
            size: 80,
            ownerId: playerProfile.id,
            hp: { current: state.hp, max: 10 },
          },
        ],
      },
      objectImages: {},
      images: {},
      assets: {},
      initiative: null,
      camera: null,
      ownTokensMovable: true,
    });
  const handler = live.addEventListener("connection", ({ client }) => {
    state.client = client;
    client.addEventListener("message", (event) => {
      const data = JSON.parse(String(event.data)) as Record<string, unknown>;
      if (data.type === "auth") {
        client.send(JSON.stringify({ type: "ready", as: "player" }));
      }
      if (data.type === "hello") {
        client.send(snapshot(1));
      }
      if (data.type === "drag") {
        state.drags.push(data);
      }
    });
  });
  return { handler, state, snapshot };
}

test("jogador no celular acompanha turnos longos e acessa a forja e a ficha", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const master = fakeMaster();
  await storeSession(page, tokens("player-mobile", playerProfile));
  await mockApi(page, basePlayerRoutes(), [master.handler]);
  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await expect(page.locator('[data-token-id="agente"]')).toBeVisible();
  const snapshot = JSON.parse(master.snapshot(2));
  snapshot.playersDraw = true;
  snapshot.initiative = {
    round: 3,
    currentId: "p9",
    combatants: Array.from({ length: 10 }, (_, index) => ({
      id: `p${index}`,
      tokenId: null,
      color: null,
      name: `Participante ${index}`,
    })),
  };
  master.state.client?.send(JSON.stringify(snapshot));
  const bar = page.getByRole("button", { name: "Mostrar ordem completa" });
  await expect(bar).toContainText("Participante 9");
  await bar.click();
  const active = page
    .getByRole("region", { name: "Ordem de ação", exact: true })
    .locator('[aria-current="step"]');
  await expect(active).toHaveText(/Participante 9/);
  await expect(active).toBeInViewport({ ratio: 0.95 });
  await page.getByRole("button", { name: "Recolher ordem" }).click();
  await page.getByRole("button", { name: /^Pistas/ }).click();
  await expect(page.getByRole("dialog", { name: "Pistas do grupo" })).toBeVisible();
  await page.getByLabel("Fechar as pistas").click();
  await page.getByRole("button", { name: "Minha ficha", exact: true }).click();
  await page.getByRole("button", { name: "Agente", exact: true }).click();
  const card = page.getByRole("region", { name: "Token Agente" });
  await expect(card).toBeVisible();
  const [cardBox, barBox] = await Promise.all([
    card.boundingBox(),
    page.getByRole("region", { name: "Minha ficha" }).boundingBox(),
  ]);
  expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(barBox!.y + 1);
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await page.getByRole("link", { name: "Sair da mesa" }).click({ trial: true });
});

test("a conexão que cai volta sozinha, e a mesa negada não insiste", async ({ page }) => {
  const master = fakeMaster();
  await storeSession(page, tokens("player-drop", playerProfile));
  await mockApi(page, basePlayerRoutes(), [master.handler]);
  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  const token = page.locator('[data-token-id="agente"]');
  await expect(token).toBeVisible();

  const first = master.state.client;
  first?.close(1011, "restart");
  const retry = page.getByRole("button", { name: "Tentar agora" });
  await expect(retry).toBeVisible();
  await expect(token).toBeVisible();
  await expect.poll(() => master.state.client !== first, { timeout: 10_000 }).toBe(true);
  await expect(retry).toHaveCount(0);

  const second = master.state.client;
  second?.close(4003, "denied");
  await expect(retry).toBeVisible();
  await page.waitForTimeout(3_000);
  expect(master.state.client).toBe(second);
  await retry.click();
  await expect.poll(() => master.state.client !== second).toBe(true);
  await expect(retry).toHaveCount(0);
});

test("o conflito compara a cena local e a nuvem antes de habilitar a substituição", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await storeSession(page, tokens("master-conflict"));
  await page.addInitScript(
    ({ id, userId }) => {
      localStorage.setItem(
        "dicenode-sync:" + id,
        JSON.stringify({ userId, revision: 0, dirty: true }),
      );
      localStorage.setItem(
        "dicenode-journal:cloud:" + id,
        JSON.stringify({
          version: 2,
          title: "Cópia local",
          activeSceneId: "s1",
          playerSceneId: "s1",
          scenes: [
            { id: "s1", name: "Biblioteca", tokens: [{ id: "t1", name: "Lia", x: 10, y: 10 }] },
          ],
        }),
      );
    },
    { id: TABLETOP_ID, userId: profile.id },
  );
  const room = createRoomHandlers();
  await mockApi(page, baseMasterRoutes(), [room.masterHandler]);
  await page.goto("/mesa/" + TABLETOP_ID);
  const banner = page.getByRole("region", { name: "Conflito na mesa" });
  await expect(banner.getByRole("button", { name: "Continuar" })).toBeDisabled();
  await expect(banner).toContainText("Biblioteca");
  await expect(banner).toContainText("Cena Biblioteca");
  await expect(banner.getByText("Mais recente")).toHaveCount(1);
  await banner.getByRole("button", { name: /Na nuvem/ }).click();
  await expect(banner.getByRole("button", { name: "Abrir a da nuvem" })).toBeEnabled();
  await expect(banner).toContainText("Sai da mesa: ");
  await banner.getByRole("button", { name: /Neste aparelho/ }).click();
  await expect(banner.getByRole("button", { name: "Manter a deste aparelho" })).toBeEnabled();
  expect(await banner.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});
