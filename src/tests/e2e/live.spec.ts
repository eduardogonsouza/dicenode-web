import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { ws } from "msw";
import { FAKE_API, mockApi, ok, profile, storeSession, tokens, type MockHandler } from "./support";
import { freeCharacter, freeCharacterApi } from "./blockSheets";
import {
  airControl,
  at,
  dragBetween,
  openBlankTable,
  panelButton,
  pngOf,
  silentWav,
  tokenNode,
} from "./table";

const LIVE_PROTOCOL = 5;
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
    let finishUpload!: () => void;
    const upload = new Promise<void>((resolve) => {
      finishUpload = resolve;
    });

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
          await Promise.all([upload, new Promise((resolve) => setTimeout(resolve, 2_000))]);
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
    await expect(
      masterPage.getByRole("status").filter({ hasText: "Enviando imagens: 1" }),
    ).toHaveCount(1);

    await playerPage.goto(`/mesa/${TABLETOP_ID}/jogadores`);
    await expect(
      playerPage.getByText("A sessão começa quando o mestre abrir a cena."),
    ).toBeVisible();

    await airControl(masterPage)
      .getByRole("button", { name: /^Mostrar / })
      .click();
    await expect(
      masterPage.getByText("Os jogadores verão o mapa assim que ele terminar de ser enviado."),
    ).toBeVisible();

    await expect(playerPage.getByText("Carregando o mapa…")).toBeVisible();
    finishUpload();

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

test("a tela dos jogadores avisa que o mapa não chegou e tenta de novo quando pedem", async ({
  page,
}) => {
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
                protocol: LIVE_PROTOCOL,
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
  await expect(page.getByText("O mapa não chegou.")).toBeVisible({ timeout: 10_000 });
  expect(signCalls).toBe(3);

  await page.waitForTimeout(2_000);
  expect(signCalls).toBe(3);

  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect.poll(() => signCalls).toBeGreaterThan(3);
});

test("jogador entra e reativa o som em sincronia com o mestre", async ({ browser, page }) => {
  const player = await browser.newPage();
  const room = createRoomHandlers();
  const listener = await browser.newPage({ viewport: { width: 360, height: 740 } });
  await storeSession(listener, tokens("listener-audio", { ...playerProfile, id: "user-player-2" }));
  await mockApi(listener, basePlayerRoutes(), [room.playerHandler]);
  for (const session of [page, player, listener]) {
    await session.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this instanceof HTMLAudioElement) {
          Object.assign(window, { testAudio: this });
        }
        return play.call(this);
      };
      const createGain = AudioContext.prototype.createGain;
      AudioContext.prototype.createGain = function () {
        const testGain = createGain.call(this);
        Object.assign(window, { testGain });
        return testGain;
      };
    });
  }
  const position = (session: Page) =>
    session.evaluate(
      () => (window as Window & { testAudio?: HTMLAudioElement }).testAudio?.currentTime ?? 0,
    );
  await storeSession(page, tokens("master-audio"));
  const masterCalls = await mockApi(
    page,
    baseMasterRoutes({
      "GET /library/sounds": ok({ items: [], usedBytes: 0, quotaBytes: 1 }),
      "POST /assets/upload": () => ({
        status: 201,
        body: { id: NEW_ASSET_ID, contentType: "audio/webm", sizeBytes: 1 },
      }),
      "POST /library/sounds": ok({
        id: "som-1",
        assetId: NEW_ASSET_ID,
        name: "Chuva",
        kind: "music",
        sizeBytes: 1,
      }),
    }),
    [room.masterHandler],
  );
  await storeSession(player, tokens("player-audio", playerProfile));
  await mockApi(player, basePlayerRoutes(), [room.playerHandler]);
  await player.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let blocked = true;
    HTMLMediaElement.prototype.play = function () {
      if (blocked) {
        blocked = false;
        return Promise.reject(new DOMException("Autoplay", "NotAllowedError"));
      }
      this.addEventListener(
        "playing",
        () => {
          document.body.dataset.audio = this.loop ? "music" : "effect";
        },
        { once: true },
      );
      this.addEventListener("pause", () => {
        document.body.dataset.audio = "paused";
      });
      return play.call(this);
    };
  });
  await page.goto(`/mesa/${TABLETOP_ID}`);
  await expect(page.getByText("Salvo na conta").filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: /Áudio/ }).click();
  const wav = silentWav(50);
  await page
    .locator('input[type="file"][accept*="audio"]')
    .setInputFiles({ name: "Chuva.wav", mimeType: "audio/wav", buffer: wav });
  await page.getByRole("button", { name: "Tocar Chuva" }).click();
  await expect.poll(() => position(page)).toBeGreaterThan(0);
  const seek = (session: Page, seconds: number) =>
    session.evaluate((time) => {
      const audio = (window as Window & { testAudio?: HTMLAudioElement }).testAudio;
      if (!audio) throw new Error("Áudio ausente");
      audio.currentTime = time;
    }, seconds);
  await seek(page, 15);
  await airControl(page)
    .getByRole("button", { name: /^Mostrar / })
    .click();
  await page.getByRole("button", { name: /Áudio/ }).click();
  await player.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await player.getByTitle("Ligar o som", { exact: true }).click();
  await expect(player.locator("body")).toHaveAttribute("data-audio", "music", { timeout: 10000 });
  const drift = async () => Math.abs((await position(page)) - (await position(player)));
  await expect.poll(drift, { timeout: 3000 }).toBeLessThan(0.5);
  const paused = (session: Page) =>
    session.evaluate(
      () => (window as Window & { testAudio?: HTMLAudioElement }).testAudio?.paused ?? true,
    );
  const volume = (session: Page) =>
    session.evaluate(() => {
      const level = (window as Window & { testGain?: GainNode }).testGain?.gain.value ?? -1;
      return Math.round(level * 100) / 100;
    });
  await expect.poll(() => volume(player)).toBe(1);
  await player.getByTitle("Desligar o som").click();
  await expect.poll(() => volume(player)).toBe(0);
  await player.getByTitle("Ligar o som", { exact: true }).click();
  await expect.poll(() => volume(player)).toBe(1);
  await expect.poll(drift).toBeLessThan(0.5);
  await listener.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await expect.poll(() => volume(listener)).toBe(1);
  const masterVolume = await volume(page);
  await player.getByTitle("Ajustar volumes").click();
  const slider = player.getByRole("slider", { name: "Música" });
  await slider.press("Home");
  await expect.poll(() => volume(player)).toBe(0);
  await slider.press("ArrowRight");
  await expect.poll(() => volume(player)).toBe(0.01);
  await expect.poll(() => volume(listener)).toBe(1);
  expect(await volume(page)).toBe(masterVolume);
  await expect.poll(drift).toBeLessThan(0.5);
  await expect(player.getByRole("dialog", { name: "Meu volume" })).toBeInViewport({ ratio: 1 });
  await player.keyboard.press("Escape");
  await listener.getByTitle("Ajustar volumes").click();
  await expect(listener.getByRole("dialog", { name: "Meu volume" })).toBeInViewport({ ratio: 1 });
  await listener.getByRole("slider", { name: "Música" }).press("ArrowLeft");
  await listener.getByRole("slider", { name: "Efeitos" }).press("Home");

  await expect.poll(() => volume(listener)).toBe(0.99);
  await listener.reload();
  await expect.poll(() => volume(listener)).toBe(0.99);
  await expect.poll(() => volume(player)).toBe(0.01);
  await seek(player, 2);
  await expect.poll(drift, { timeout: 7000 }).toBeLessThan(0.5);
  await page.getByRole("button", { name: "Parar tudo" }).click();
  await expect.poll(() => paused(player)).toBe(true);
  await page.getByRole("button", { name: "Efeitos", exact: true }).click();
  await page
    .locator('input[type="file"][accept*="audio"]')
    .setInputFiles({ name: "Trovao.wav", mimeType: "audio/wav", buffer: wav });
  await page.getByRole("button", { name: /Tocar Trovao/ }).click();
  await expect(player.locator("body")).toHaveAttribute("data-audio", "effect");
  expect(await volume(player)).toBe(1);
  await expect.poll(() => volume(listener)).toBe(0);
  await player.getByTitle("Ajustar volumes").click();
  const effects = player.getByRole("slider", { name: "Efeitos" });
  await effects.press("ArrowLeft");
  await expect.poll(() => volume(player)).toBe(0.99);
  await expect(slider).toHaveValue("1");

  await effects.press("Home");
  await expect.poll(() => volume(player)).toBe(0);
  await effects.press("End");
  await expect.poll(() => volume(player)).toBe(1);
  expect(await volume(listener)).toBe(0);
  expect(masterCalls.filter((call) => call.path === "POST /assets/upload")).toHaveLength(2);
  await listener.close();
  await player.close();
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

test("a espera traz a campanha sem contar a cena e a barra rola a última perícia", async ({
  page,
}) => {
  const master = fakeMaster();
  const agent = {
    id: "ficha-1",
    ownerId: playerProfile.id,
    campaignId: CAMPAIGN_ID,
    name: "Helena",
    playerName: "Jogador",
    system: "ordem",
    imageAssetId: null,
    revision: 1,
    vitalsRevision: 1,
    data: { vitals: { pv: 12, pe: 0, san: 0, pd: 4 }, attributes: { pre: 3 } },
    notes: null,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
  const campaign = {
    id: CAMPAIGN_ID,
    name: "A Vigília",
    description: null,
    deletedAt: null,
    tabletopId: TABLETOP_ID,
    tabletopUpdatedAt: NOW,
    role: "player",
    resource: "pd",
    createdAt: NOW,
    updatedAt: NOW,
  };
  await storeSession(page, tokens("player-bar", playerProfile));
  const calls = await mockApi(
    page,
    basePlayerRoutes({
      "GET /campaigns": ok({ campaigns: [campaign] }),
      [`GET /campaigns/${CAMPAIGN_ID}/members`]: ok({
        members: [
          [playerProfile.id, "player", "Luíza"],
          ["u-mestre", "master", "Joana"],
          ["u-breno", "player", "Breno"],
        ].map(([userId, role, displayName]) => ({
          userId,
          role,
          displayName,
          creator: false,
          joinedAt: NOW,
        })),
      }),
      [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [agent] }),
      "GET /characters/ficha-1": ok(agent),
      [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: ok({ entries: [] }),
      "POST /characters/ficha-1/rolls": ok({
        id: "r1",
        characterId: "ficha-1",
        characterName: "Helena",
        campaignId: CAMPAIGN_ID,
        userId: playerProfile.id,
        sides: 20,
        mode: "keep-highest",
        modifier: 0,
        label: "Percepção",
        rolls: [4, 17, 9],
        total: 17,
        createdAt: NOW,
      }),
    }),
    [master.handler],
  );
  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await expect(page.locator('[data-token-id="agente"]')).toBeVisible();
  const send = (revision: number, extra: object) =>
    master.state.client?.send(
      JSON.stringify({ ...JSON.parse(master.snapshot(revision)), ...extra }),
    );

  master.state.client?.send(
    JSON.stringify({ type: "waiting", protocol: LIVE_PROTOCOL, pause: null }),
  );
  await expect(page.getByRole("heading", { name: "A Vigília" })).toBeVisible();
  await expect(page.getByText("A sessão começa quando o mestre abrir a cena.")).toBeVisible();
  expect(await page.locator("#root").innerHTML()).not.toContain("Porão");
  const people = page.getByRole("list", { name: "Quem está na mesa" });
  await expect(people).toHaveCount(0);
  master.state.client?.send(JSON.stringify({ type: "roster", users: [playerProfile.id] }));
  await expect(people.getByRole("listitem")).toHaveText([/Luíza\s*Na sala/, /Breno\s*A caminho/]);

  const initiative = {
    round: 2,
    currentId: "a",
    combatants: [
      { id: "a", tokenId: "agente", color: null, name: "Agente" },
      { id: "b", tokenId: null, color: null, name: "Bruno" },
    ],
  };
  send(3, { initiative });
  await expect(page.getByText(/Rodada/)).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toContainText("Sua vez");
  const bar = page.getByRole("region", { name: "Minha ficha" });
  await expect(bar.getByText("PD", { exact: true })).toBeVisible();
  await expect(bar.getByText("PE", { exact: true })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Pistas: 0" })).toBeVisible();

  await bar.getByRole("button", { name: "Rolar", exact: true }).click();
  await page.getByRole("menuitem", { name: /^Percepção/ }).click();
  await expect(bar.getByText("17", { exact: true }).first()).toBeVisible();
  await expect(bar.getByText("fora do histórico")).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Rolar Percepção" })).toBeVisible();
  expect(calls.filter((call) => call.path === "POST /characters/ficha-1/rolls")).toHaveLength(1);

  send(4, { initiative: { ...initiative, currentId: null, announceHiddenTurn: true } });
  await expect(page.getByRole("region", { name: "Ordem de ação" })).toContainText("Turno oculto");
});

test("quem abre a segunda janela sem conta vê a cena e a vez, sem barra", async ({ context }) => {
  const master = await context.newPage();
  await openBlankTable(master);
  const players = await context.newPage();
  await players.goto("/guest/jogadores");
  await expect(players.getByText("A sessão começa quando o mestre abrir a cena.")).toBeVisible();
  await airControl(master)
    .getByRole("button", { name: /^Mostrar / })
    .click();
  await expect(players.getByRole("group", { name: /^Cena 01/ })).toBeVisible();
  await expect(players.getByRole("region", { name: "Minha ficha" })).toHaveCount(0);
});

test("na ficha completa da mesa o menu do ataque abre e Esc fecha uma camada por vez", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const master = fakeMaster();
  const agent = {
    id: "ficha-1",
    ownerId: playerProfile.id,
    campaignId: CAMPAIGN_ID,
    name: "Helena",
    playerName: "Jogador",
    system: "ordem",
    imageAssetId: null,
    revision: 1,
    data: {
      attributes: { agi: 3, for: 2, int: 1, pre: 2, vig: 1 },
      attacks: [{ id: "faca", name: "Faca", damage: "1d4", bonus: 0 }],
    },
    notes: null,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  };
  await storeSession(page, tokens("player-sheet", playerProfile));
  await mockApi(
    page,
    basePlayerRoutes({
      [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [agent] }),
      "GET /characters/ficha-1": ok(agent),
      "GET /characters/ficha-1/rolls": ok({ rolls: [] }),
      [`GET /catalog?campaignId=${CAMPAIGN_ID}`]: ok({ entries: [] }),
    }),
    [master.handler],
  );
  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await page.getByRole("button", { name: "Minha ficha", exact: true }).click();
  await page.getByRole("button", { name: "Ficha completa" }).click();
  const full = page.getByRole("dialog", { name: "Ficha de Helena" });
  await full.getByRole("button", { name: "Combate", exact: true }).click();
  await full.getByRole("button", { name: "Mais ações de Faca" }).click();
  await expect(page.getByRole("menuitem", { name: "Editar" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "Editar" })).toBeHidden();
  await expect(full).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await full.getByRole("button", { name: "Arma do livro" }).click();
  const picker = page.getByRole("dialog").filter({ hasNot: page.getByLabel("Mais ações de Faca") });
  await expect(picker).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(picker).toBeHidden();
  await expect(full).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(full).toBeHidden();
  await expect(page.getByRole("button", { name: "Ficha completa" })).toBeVisible();
});

async function tokenX(page: Page) {
  return page.locator('[data-token-id="agente"]').evaluate((node) => {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    return matrix.m41;
  });
}

async function tokenCenter(page: Page) {
  const box = await page.locator('[data-token-id="agente"]').boundingBox();
  if (!box) throw new Error("token fora da tela");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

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

test("a player's drag does not jump when the master edits the same token's HP", async ({
  page,
}) => {
  const master = fakeMaster();
  await storeSession(page, tokens("player-drag", playerProfile));
  await mockApi(page, basePlayerRoutes(), [master.handler]);
  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await expect(page.locator('[data-token-id="agente"]')).toBeVisible();

  const start = await tokenCenter(page);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  const seen: number[] = [];
  for (let step = 1; step <= 24; step += 1) {
    await page.mouse.move(start.x + step * 6, start.y);
    if (step === 12) {
      master.state.hp = 4;
      master.state.client?.send(master.snapshot(2));
      await page.waitForTimeout(50);
    }
    seen.push(await tokenX(page));
  }
  await page.mouse.up();

  for (let index = 1; index < seen.length; index += 1) {
    expect(seen[index]!).toBeGreaterThanOrEqual(seen[index - 1]! - 2);
  }
  expect(master.state.drags[0]).toMatchObject({ phase: "grab", tokenId: "agente" });
  expect(master.state.drags.at(-1)).toMatchObject({ phase: "drop" });
});

test("a player's drag is cancelled with a notice when the master takes the token", async ({
  page,
}) => {
  const master = fakeMaster();
  await storeSession(page, tokens("player-preempt", playerProfile));
  await mockApi(page, basePlayerRoutes(), [master.handler]);
  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await expect(page.locator('[data-token-id="agente"]')).toBeVisible();

  const start = await tokenCenter(page);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let step = 1; step <= 8; step += 1) {
    await page.mouse.move(start.x + step * 8, start.y);
  }
  await expect.poll(() => master.state.drags.length).toBeGreaterThan(0);
  const dragId = master.state.drags[0]!.dragId;
  master.state.client?.send(
    JSON.stringify({
      type: "drag-denied",
      tokenId: "agente",
      dragId,
      x: 900,
      y: 500,
      reason: "preempted",
      name: "Mestre",
    }),
  );
  master.state.client?.send(
    JSON.stringify({ type: "move", sceneId: "s1", kind: "token", id: "agente", x: 900, y: 500 }),
  );
  await expect(page.getByText("O mestre pegou este token")).toBeVisible();
  await page.mouse.up();
  await expect.poll(() => tokenX(page)).toBe(900);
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

test("as barras livres mudam na tela do jogador quando o mestre mexe nelas", async ({
  browser,
}) => {
  const masterContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const playerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const masterPage = await masterContext.newPage();
    const playerPage = await playerContext.newPage();
    const room = createRoomHandlers();
    const sheet = freeCharacter({
      name: "Bruna",
      campaignId: CAMPAIGN_ID,
      data: {
        bars: [
          { id: "vida", name: "Vida", max: 20 },
          { id: "mana", name: "Mana", max: 12 },
        ],
        rolls: [{ id: "r1", name: "Correr", dice: "2d6+1" }],
        vitals: { vida: 20, mana: 9 },
      },
    });
    const campaigns = ok({
      campaigns: [
        {
          id: CAMPAIGN_ID,
          name: "Caso 1",
          description: null,
          deletedAt: null,
          tabletopId: TABLETOP_ID,
          tabletopUpdatedAt: NOW,
          role: "master",
          system: "livre",
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    });
    const tableDocument = {
      version: 2,
      title: "Vila",
      activeSceneId: "s1",
      playerSceneId: "s1",
      shownToPlayers: true,
      scenes: [
        {
          id: "s1",
          name: "Praça",
          tokens: [
            {
              id: "vulto",
              name: "Vulto",
              x: 300,
              y: 300,
              ownerId: playerProfile.id,
              bars: [
                { id: "vida", name: "Vida", current: 20, max: 20 },
                { id: "mana", name: "Mana", current: 9, max: 12 },
              ],
            },
            { id: "bruna", name: "Bruna", x: 1500, y: 800, characterId: sheet.id },
          ],
        },
      ],
    };
    await storeSession(masterPage, tokens("master-free"));
    await masterPage.addInitScript(
      ({ tabletopId, userId, doc }) => {
        localStorage.setItem(
          `dicenode-sync:${tabletopId}`,
          JSON.stringify({ userId, revision: 1, dirty: false }),
        );
        localStorage.setItem(`dicenode-journal:cloud:${tabletopId}`, JSON.stringify(doc));
      },
      { tabletopId: TABLETOP_ID, userId: profile.id, doc: tableDocument },
    );
    await mockApi(
      masterPage,
      baseMasterRoutes({
        ...freeCharacterApi(sheet),
        "GET /campaigns": campaigns,
        [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [sheet] }),
      }),
      [room.masterHandler],
    );
    await storeSession(playerPage, tokens("player-free", playerProfile));
    await mockApi(
      playerPage,
      basePlayerRoutes({
        ...freeCharacterApi({ ...sheet, ownerId: playerProfile.id }),
        [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({
          characters: [{ ...sheet, ownerId: playerProfile.id }],
        }),
      }),
      [room.playerHandler],
    );

    await masterPage.goto(`/mesa/${TABLETOP_ID}`);
    await expect(tokenNode(masterPage, "Vulto")).toBeVisible();
    await playerPage.goto(`/mesa/${TABLETOP_ID}/jogadores`);
    await playerPage.locator('[data-token-id="vulto"]').click();
    const shown = playerPage.getByRole("region", { name: "Token Vulto" });
    const mana = shown.getByRole("listitem").filter({ hasText: "Mana" });
    await expect(mana).toContainText("9/12");

    await tokenNode(masterPage, "Vulto").click();
    const card = masterPage.getByRole("region", { name: "Cartão de Vulto" });
    await card.getByRole("button", { name: "Tirar 1 de Mana" }).click();
    await card.getByRole("button", { name: "Tirar 1 de Mana" }).click();
    await expect(mana).toContainText("7/12");
    await shown.getByRole("button", { name: "+1 Mana" }).click();
    await expect(card.getByRole("group", { name: "Mana" })).toContainText("8/12");

    await tokenNode(masterPage, "Bruna").click();
    const linked = masterPage.getByRole("region", { name: "Cartão de Bruna" });
    await linked.getByRole("button", { name: "Tirar 5 de Vida" }).click();
    await expect(linked.getByRole("group", { name: "Vida" })).toContainText("15/20");
    await expect.poll(() => sheet.data.vitals.vida).toBe(15);
    await masterPage.getByRole("button", { name: "Desfazer", exact: true }).last().click();
    await expect.poll(() => sheet.data.vitals.vida).toBe(20);
    await linked.getByRole("button", { name: /^Correr/ }).click();
    await expect(linked).toContainText("Correr");

    const own = playerPage.getByRole("region", { name: "Minha ficha" }).first();
    await expect(own).toContainText("Bruna");
    await expect(own.getByRole("button", { name: "Rolar", exact: true })).toBeVisible();
  } finally {
    await masterContext.close();
    await playerContext.close();
  }
});

test("a mesa de sobrevivência nasce com o Perigo, e o teste dele fica com o mestre", async ({
  browser,
}) => {
  const masterContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const playerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const page = await masterContext.newPage();
    const playerPage = await playerContext.newPage();
    const room = createRoomHandlers();
    await storeSession(page, tokens("master-danger"));
    await mockApi(
      page,
      baseMasterRoutes({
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
              system: "sobrevivencia-zumbi",
              createdAt: NOW,
              updatedAt: NOW,
            },
          ],
        }),
      }),
      [room.masterHandler],
    );
    await storeSession(playerPage, tokens("player-danger", playerProfile));
    await mockApi(playerPage, basePlayerRoutes(), [room.playerHandler]);

    await page.goto(`/mesa/${TABLETOP_ID}`);
    await playerPage.goto(`/mesa/${TABLETOP_ID}/jogadores`);
    await page.getByRole("button", { name: /^Mostrar Cena 1/ }).click();
    await panelButton(page, "Relógios e recursos").click();
    const testDanger = page.getByRole("button", { name: "Testar o Perigo" });
    await expect(testDanger).toBeDisabled();
    for (let step = 0; step < 6; step += 1) {
      await page.getByRole("button", { name: "Avançar Perigo" }).click();
    }
    await testDanger.click();
    await expect(page.getByText(/^Saiu \d: o perigo chega/)).toBeVisible();
    await panelButton(page, "Relógios e recursos").click();
    await expect(page.getByText("1 de 6")).toBeVisible();
    await expect(playerPage.getByText(/Perigo|Saiu/)).toHaveCount(0);

    await page.getByRole("button", { name: "Opções de Perigo" }).click();
    await page.getByRole("menuitem", { name: "Apagar Perigo" }).click();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByRole("button", { name: "Criar relógio" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Avançar Perigo" })).toHaveCount(0);
  } finally {
    await masterContext.close();
    await playerContext.close();
  }
});

test("o jogador rola ataque e perícia treinada da ficha 5E pela tela dos jogadores", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const master = fakeMaster();
  const agent = freeCharacter({
    id: "ficha-5e",
    ownerId: playerProfile.id,
    campaignId: CAMPAIGN_ID,
    name: "Dora",
    system: "fantasia-5e",
    data: {
      v: 1,
      klass: "Clérigo",
      level: 5,
      bars: [{ id: "pv", name: "Pontos de vida", max: 38 }],
      vitals: { pv: 20 },
      abilities: { sab: 16 },
      skills: { percepcao: 1 },
      attacks: [{ id: "a", name: "Maça", bonus: 6, damage: "1d8+3", damageType: "contundente" }],
    },
  });
  const calls: { path: string; body: unknown }[] = [];
  await storeSession(page, tokens("player-5e", playerProfile));
  await mockApi(
    page,
    basePlayerRoutes({
      [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({ characters: [agent] }),
      ...freeCharacterApi(agent),
    }),
    [master.handler],
  );
  page.on("request", (request) => {
    if (request.url().endsWith("/rolls") && request.method() === "POST") {
      calls.push({ path: request.url(), body: request.postDataJSON() });
    }
  });
  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  await page.getByRole("button", { name: "Minha ficha", exact: true }).click();
  await page.getByRole("button", { name: "Desvantagem", exact: true }).click();
  await page.getByRole("button", { name: "Atacar com Maça" }).click();
  await expect.poll(() => calls.at(-1)?.body).toMatchObject({ count: 2, mode: "keep-lowest" });
  await page.getByTitle("Rolar Percepção").click();
  await expect.poll(() => calls.at(-1)?.body).toMatchObject({ count: 1, modifier: 6 });
});
