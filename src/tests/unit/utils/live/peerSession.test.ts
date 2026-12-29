import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPeerSession } from "@/utils/live/peerSession";
import { openLiveChannel } from "@/utils/live/channel";
import { createEditorStore } from "@/utils/tabletop/editor/store";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

vi.mock("@/utils/live/channel", () => ({ openLiveChannel: vi.fn() }));

const saved = { type: "peer", session: "outra", active: 0, joining: false, kind: "saved" };
const unreadable = { ...saved, revision: "sem número" };
const readable = { ...saved, revision: 1, seen: {}, pull: false };
const presence = { ...saved, kind: "present" };

const store = createEditorStore(
  normalizeTabletopDocument({ scenes: [{ id: "s1" }] }),
  () => undefined,
);

function startedSession() {
  let deliver: (data: unknown) => void = () => undefined;
  let reconnect: () => void = () => undefined;
  vi.mocked(openLiveChannel).mockImplementation(({ onMessage, onRemoteReady }) => {
    reconnect = () => onRemoteReady?.();
    deliver = (data) => onMessage(data, null);
    return {
      send: () => "sent",
      sendLossy: () => undefined,
      drained: () => Promise.resolve(),
      retry: () => undefined,
      close: () => undefined,
    };
  });
  const peers = createPeerSession();
  peers.start(store, { scope: "mesa", tabletopId: null });
  const receive = async (...messages: unknown[]) => {
    messages.forEach(deliver);
    await vi.advanceTimersByTimeAsync(0);
  };
  return { peers, receive, reconnect: () => reconnect() };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", new EventTarget());
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("avisa depois de três mudanças seguidas que não entraram", async () => {
  const { peers, receive } = startedSession();
  await receive(unreadable, unreadable);
  expect(peers.isFailing()).toBe(false);
  await receive(unreadable);
  expect(peers.isFailing()).toBe(true);
  peers.stop();
});

it("mensagem de jogador na mesma conexão não conta como falha", async () => {
  const { peers, receive } = startedSession();
  const fromPlayer = { from: "jogador", message: { type: "ping" } };
  await receive(fromPlayer, fromPlayer, fromPlayer);
  expect(peers.isFailing()).toBe(false);
  peers.stop();
});

it("a presença da outra tela não apaga as falhas, e uma mudança que entra apaga", async () => {
  const { peers, receive } = startedSession();
  await receive(unreadable, unreadable, presence, unreadable);
  expect(peers.isFailing()).toBe(true);
  await receive(readable);
  expect(peers.isFailing()).toBe(false);
  peers.stop();
});

it("a janela que manda no som não se cala quando a conexão volta", async () => {
  const { peers, reconnect } = startedSession();
  expect(peers.isSounding()).toBe(false);
  await vi.advanceTimersByTimeAsync(3_000);
  expect([peers.isLeading(), peers.isSounding()]).toEqual([true, true]);
  reconnect();
  expect([peers.isLeading(), peers.isSounding()]).toEqual([false, true]);
  peers.stop();
});
