import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { ws } from "msw";
import { FAKE_API, mockApi, ok, profile, storeSession, tokens, type MockHandler } from "./support";
import { at, dragBetween, pngOf, tokenNode } from "./table";

const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const OLD_ASSET_ID = "aaaa1111-1111-4111-8111-111111111111";
const NEW_ASSET_ID = "bbbb2222-2222-4222-8222-222222222222";
const DEAD_ASSET_ID = "cccc3333-3333-4333-8333-333333333333";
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
    await expect(masterPage.getByText("salva na nuvem")).toBeVisible();

    await playerPage.goto(`/mesa/${TABLETOP_ID}/jogadores`);
    await expect(playerPage.getByText("O mestre está preparando a mesa.")).toBeVisible();

    await masterPage.getByRole("tab", { name: /Porão/ }).click();
    await masterPage.getByRole("button", { name: "Mostrar aos jogadores" }).click();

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

test("new map shows loading state while upload takes 2 s and appears once upload finishes", async ({
  browser,
}) => {
  const masterContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const playerContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const masterPage = await masterContext.newPage();
    const playerPage = await playerContext.newPage();
    const freshMap = await sampleMapImage(masterPage, "#5b2a4a");
    const room = createRoomHandlers();

    const localDocument = {
      version: 2,
      title: "Mansão",
      activeSceneId: "s1",
      playerSceneId: "s1",
      shownToPlayers: false,
      scenes: [
        {
          id: "s1",
          name: "Salão",
          background: { imageDataUrl: freshMap.dataUrl, color: "#121a1d", fit: "cover" },
        },
      ],
    };

    await storeSession(masterPage, tokens("master-new"));
    await masterPage.addInitScript(
      ({ tabletopId, userId, doc }) => {
        localStorage.setItem("dicenode-button-labels", "false");
        localStorage.setItem("dicenode-dock-labels", "false");
        localStorage.setItem(
          `dicenode-sync:${tabletopId}`,
          JSON.stringify({ userId, revision: 1, dirty: false }),
        );
        localStorage.setItem(`dicenode-journal:cloud:${tabletopId}`, JSON.stringify(doc));
      },
      { tabletopId: TABLETOP_ID, userId: profile.id, doc: localDocument },
    );

    const masterCalls = await mockApi(
      masterPage,
      baseMasterRoutes({
        "POST /assets/upload": async () => {
          await new Promise((resolve) => setTimeout(resolve, 2_000));
          return {
            status: 201,
            body: {
              id: NEW_ASSET_ID,
              contentType: "image/png",
              sizeBytes: freshMap.png.byteLength,
            },
          };
        },
      }),
      [room.masterHandler],
    );

    await storeSession(playerPage, tokens("player-new", playerProfile));
    await mockApi(
      playerPage,
      basePlayerRoutes({
        [`POST /tabletops/${TABLETOP_ID}/assets/sign`]: () => ({
          status: 200,
          body: {
            assets: [
              {
                id: NEW_ASSET_ID,
                contentType: "image/png",
                sizeBytes: freshMap.png.byteLength,
                url: `${FAKE_API}/files/${NEW_ASSET_ID}`,
              },
            ],
            expiresInSeconds: 3600,
          },
        }),
        [`GET /files/${NEW_ASSET_ID}`]: () => ({
          status: 200,
          raw: freshMap.png,
          contentType: "image/png",
        }),
      }),
      [room.playerHandler],
    );

    await masterPage.goto(`/mesa/${TABLETOP_ID}`);
    await expect(masterPage.getByText("enviando imagens · 1")).toBeVisible();

    await playerPage.goto(`/mesa/${TABLETOP_ID}/jogadores`);
    await expect(playerPage.getByText("O mestre está preparando a mesa.")).toBeVisible();

    await masterPage.getByRole("button", { name: "Mostrar aos jogadores" }).click();
    await expect(
      masterPage.getByText("Os jogadores verão o mapa assim que ele terminar de subir."),
    ).toBeVisible();

    await expect(playerPage.getByText("Carregando o mapa…")).toBeVisible();

    const playerBoard = playerPage.getByRole("group", { name: /^Cena 01/ });
    await expect(playerBoard.locator("image").first()).toBeVisible({ timeout: 10_000 });
    await expect(playerPage.getByText("Carregando o mapa…")).toBeHidden();
    expect(
      masterCalls.filter((call) => call.path === `PUT /tabletops/${TABLETOP_ID}/snapshot`),
    ).toHaveLength(0);
  } finally {
    await masterContext.close();
    await playerContext.close();
  }
});

test("dragging a token on a cloud tabletop makes zero HTTP requests", async ({ page }) => {
  const room = createRoomHandlers();
  const localDocument = {
    version: 2,
    title: "Mansão",
    activeSceneId: "s1",
    playerSceneId: "s1",
    shownToPlayers: true,
    scenes: [
      {
        id: "s1",
        name: "Salão",
        tokens: [{ id: "t1", name: "Agente", x: 600, y: 400 }],
      },
    ],
  };

  await storeSession(page, tokens("master-drag"));
  await page.addInitScript(
    ({ tabletopId, userId, doc }) => {
      localStorage.setItem("dicenode-button-labels", "false");
      localStorage.setItem("dicenode-dock-labels", "false");
      localStorage.setItem(
        `dicenode-sync:${tabletopId}`,
        JSON.stringify({ userId, revision: 1, dirty: false }),
      );
      localStorage.setItem(`dicenode-journal:cloud:${tabletopId}`, JSON.stringify(doc));
    },
    { tabletopId: TABLETOP_ID, userId: profile.id, doc: localDocument },
  );

  const calls = await mockApi(page, baseMasterRoutes(), [room.masterHandler]);
  await page.goto(`/mesa/${TABLETOP_ID}`);
  const token = tokenNode(page, "Agente");
  await expect(token).toHaveCSS("transform", at(600, 400));
  await page.waitForTimeout(500);

  const before = calls.length;
  await page.keyboard.press("v");
  await dragBetween(page, [600, 400], [830, 480]);
  await expect(token).toHaveCSS("transform", at(850, 500));
  await page.waitForTimeout(400);

  expect(calls.slice(before)).toEqual([]);
});

test("player shows Imagem indisponível after three empty sign responses", async ({ page }) => {
  const live = ws.link(`${FAKE_API.replace(/^http/, "ws")}/tabletops/${TABLETOP_ID}/live`);
  const missingKey = "deadbeef".repeat(8);
  let signCalls = 0;

  await storeSession(page, tokens("player-dead", playerProfile));
  await mockApi(
    page,
    basePlayerRoutes({
      [`POST /tabletops/${TABLETOP_ID}/assets/sign`]: () => {
        signCalls += 1;
        return { status: 200, body: { assets: [], expiresInSeconds: 3600 } };
      },
    }),
    [
      live.addEventListener("connection", ({ client }) => {
        client.addEventListener("message", (event) => {
          const data = JSON.parse(String(event.data)) as { type?: string };
          if (data.type === "auth") {
            client.send(JSON.stringify({ type: "ready", as: "player" }));
          }
          if (data.type === "hello") {
            client.send(
              JSON.stringify({
                type: "snapshot",
                revision: 1,
                title: "Mansão",
                sceneNumber: "01",
                scene: {
                  id: "s1",
                  name: "Porão",
                  background: {
                    imageDataUrl: `live-image:${missingKey}`,
                    color: "#121a1d",
                    fit: "cover",
                  },
                },
                objectImages: {},
                images: {},
                assets: { [missingKey]: DEAD_ASSET_ID },
                initiative: null,
                camera: null,
                ownTokensMovable: true,
              }),
            );
          }
        });
      }),
    ],
  );

  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await expect(page.getByText("Carregando o mapa…")).toBeVisible();
  await expect(page.getByText("Imagem indisponível")).toBeVisible({ timeout: 10_000 });
  expect(signCalls).toBe(3);

  await page.waitForTimeout(2_000);
  expect(signCalls).toBe(3);
});
