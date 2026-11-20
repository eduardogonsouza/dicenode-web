import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { ws } from "msw";
import { FAKE_API } from "../../../playwright.config";
import { mockApi, ok, profile, storeSession, tokens } from "./support";
import { at, tokenNode } from "./table";

const TABLETOP_ID = "22222222-2222-4222-8222-222222222222";
const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const SPARE_SHEET = "f6f6f6f6-0000-4000-8000-000000000001";
const LINKED_SHEET = "f6f6f6f6-0000-4000-8000-000000000002";
const now = "2026-11-09T21:00:00Z";
const catalog: unknown = JSON.parse(
  readFileSync(new URL("./fixtures/catalog.json", import.meta.url), "utf8"),
);

function sheet(id: string, name: string) {
  return {
    id,
    ownerId: profile.id,
    campaignId: CAMPAIGN_ID,
    name,
    playerName: null,
    system: "ordem-paranormal",
    imageAssetId: null,
    revision: 1,
    data: {
      v: 1,
      attributes: { agi: 2, for: 1, int: 1, pre: 2, vig: 2 },
      origin: { id: "militar", label: "Militar" },
      klass: { id: "combatente", label: "Combatente" },
      progression: { nex: 5 },
      vitals: { pv: 20, pe: 4, san: 12, pd: 0 },
    },
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

function playerBoard(page: Page) {
  return page.getByRole("group", { name: /^Cena 01/ });
}

test("the master sees a player's drag before the final position is saved", async ({ page }) => {
  const live = ws.link(`${FAKE_API.replace(/^http/, "ws")}/tabletops/${TABLETOP_ID}/live`);
  let send: ((from: string, x: number, final: boolean) => void) | undefined;
  await storeSession(page, tokens("master-live"));
  await page.addInitScript((id) => {
    localStorage.setItem(
      `dicenode-live:cloud:${id}`,
      JSON.stringify({ followMaster: true, ownTokensMovable: true }),
    );
  }, TABLETOP_ID);
  await mockApi(
    page,
    {
      "GET /campaigns": ok({ campaigns: [] }),
      [`GET /tabletops/${TABLETOP_ID}/snapshot`]: ok({
        id: TABLETOP_ID,
        campaignId: CAMPAIGN_ID,
        name: "Mesa",
        revision: 1,
        snapshotUpdatedAt: now,
        deletedAt: null,
        previousSnapshotAt: null,
        createdAt: now,
        updatedAt: now,
        snapshot: {
          version: 2,
          scenes: [
            {
              id: "s1",
              name: "Porão",
              tokens: [{ id: "agent", name: "Agente", ownerId: "player-1", x: 600, y: 400 }],
            },
          ],
        },
      }),
    },
    [
      live.addEventListener("connection", ({ client }) => {
        client.addEventListener("message", (event) => {
          if (JSON.parse(String(event.data)).type !== "auth") return;
          client.send(JSON.stringify({ type: "ready", as: "master" }));
          send = (from, x, final) =>
            client.send(
              JSON.stringify({
                from,
                message: {
                  type: "move-request",
                  sceneId: "s1",
                  tokenId: "agent",
                  x,
                  y: 400,
                  final,
                },
              }),
            );
        });
      }),
    ],
  );
  await page.goto(`/mesa/${TABLETOP_ID}`);
  const agent = tokenNode(page, "Agente");
  await expect(agent).toHaveCSS("transform", at(600, 400));
  await expect.poll(() => Boolean(send)).toBe(true);
  send!("player-2", 660, false);
  send!("player-1", 700, false);
  await expect(agent).toHaveCSS("transform", at(700, 400));
  const undo = page.getByRole("button", { name: "Desfazer" });
  await expect(undo).toBeDisabled();
  send!("player-1", 750, true);
  await expect(agent).toHaveCSS("transform", at(750, 400));
  await undo.click();
  await expect(agent).toHaveCSS("transform", at(600, 400));
});

test("a remote player drags their own token and the master gets the request", async ({ page }) => {
  const received: { type: string; tokenId?: string; final?: boolean }[] = [];
  const live = ws.link(`${FAKE_API.replace(/^http/, "ws")}/tabletops/${TABLETOP_ID}/live`);
  const snapshot = {
    type: "snapshot",
    revision: 1,
    title: "Mansão, térreo",
    sceneNumber: "01",
    scene: {
      id: "s1",
      name: "Porão",
      tokens: [
        {
          id: "t-mine",
          name: "Agatha",
          x: 600,
          y: 400,
          size: 120,
          ownerId: profile.id,
          characterId: LINKED_SHEET,
        },
      ],
    },
    objectImages: {},
    images: {},
    assets: {},
    initiative: {
      round: 1,
      currentId: "i1",
      combatants: [{ id: "i1", name: "Agatha", tokenId: "t-mine", color: null }],
    },
    camera: null,
    ownTokensMovable: true,
  };

  const linked = sheet(LINKED_SHEET, "Agatha Volkova");
  await storeSession(page, tokens("live"));
  const calls = await mockApi(
    page,
    {
      [`GET /tabletops/${TABLETOP_ID}`]: ok({
        id: TABLETOP_ID,
        campaignId: CAMPAIGN_ID,
        name: "Mansão, térreo",
        revision: 1,
        snapshotUpdatedAt: now,
        deletedAt: null,
        previousSnapshotAt: null,
        createdAt: now,
        updatedAt: now,
      }),
      [`GET /characters?campaignId=${CAMPAIGN_ID}`]: ok({
        characters: [sheet(SPARE_SHEET, "Dante Reserva"), linked],
      }),
      [`GET /characters/${LINKED_SHEET}`]: ok(linked),
      [`PUT /characters/${LINKED_SHEET}/data`]: (request) => ({
        status: 200,
        body: { ...linked, revision: 2, data: (request.body as { data: unknown }).data },
      }),
      "GET /catalog": ok(catalog),
      "GET /campaigns": ok({ campaigns: [] }),
    },
    [
      live.addEventListener("connection", ({ client }) => {
        client.addEventListener("message", (event) => {
          const data = JSON.parse(String(event.data)) as { type: string };
          received.push(data);
          if (data.type === "auth") {
            client.send(JSON.stringify({ type: "ready", as: "player" }));
          }
          if (data.type === "hello") {
            client.send(JSON.stringify(snapshot));
          }
        });
      }),
    ],
  );

  await page.goto(`/mesa/${TABLETOP_ID}/jogadores`);
  const token = playerBoard(page).locator('[data-token-id="t-mine"]');
  await expect(token).toBeVisible();

  await page.getByRole("button", { name: "Expandir" }).click();
  await expect(page.getByRole("complementary", { name: "Ficha de mão" })).toContainText("Sua vez");

  const box = await token.boundingBox();
  if (!box) {
    throw new Error("o token não está na tela");
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 40, { steps: 6 });
  await page.mouse.up();

  await expect
    .poll(() => received.some((message) => message.type === "move-request" && message.final))
    .toBe(true);
  expect(received.find((message) => message.type === "auth")).toMatchObject({ as: "player" });

  const hand = page.getByRole("region", { name: "Sua ficha" });
  await expect(hand).toContainText("Agatha Volkova");
  await hand.getByRole("button", { name: "Tirar 1 de PV" }).click();
  await expect
    .poll(
      () =>
        (
          calls.find((call) => call.path === `PUT /characters/${LINKED_SHEET}/data`)?.body as
            { data: { vitals: { pv: number } } } | undefined
        )?.data.vitals.pv,
    )
    .toBe(19);

  await hand.getByRole("button", { name: "Ficha completa" }).click();
  const full = page.getByRole("dialog", { name: "Ficha de Agatha Volkova" });
  await expect(full.getByRole("region", { name: "Atributos" })).toBeVisible();
  await full.getByRole("button", { name: "Fechar a ficha e voltar à mesa" }).click();
  await expect(full).toBeHidden();
  await expect(token).toBeVisible();
});
