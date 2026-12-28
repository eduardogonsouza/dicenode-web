import { retryDelay } from "@/utils/cloud/sync";
import { env } from "@/utils/env";
import { freshSession } from "@/utils/session/refresh";
import { parseJson } from "@/utils/storage";
import type { LiveConnection, LiveRole, LiveStatus, LiveTarget } from "@/types/live";
import { z } from "zod";
import { LIVE_CHANNEL_PREFIX, localEnvelopeSchema, stampedSchema } from "./protocol";

const MAX_REMOTE_BYTES = 1_000_000;
const MAX_QUEUED_BYTES = 1_000_000;
const DRAIN_POLL_MS = 50;
const anything = z.unknown();
const readyFrame = z.object({ type: z.literal("ready") });
const encoder = new TextEncoder();

const CLOSED_AS: ReadonlyMap<number, LiveStatus> = new Map([
  [4001, "unauthorized"],
  [4003, "denied"],
  [4004, "denied"],
]);

interface ChannelOptions {
  target: LiveTarget;
  role: LiveRole;
  onMessage: (message: unknown, from: string | null) => void;
  onConnection?: (connection: LiveConnection) => void;
  onRemoteReady?: () => void;
}

export type RemoteSend = "sent" | "offline" | "too-big";

export interface LiveChannel {
  send: (message: unknown, remoteMessage?: unknown) => RemoteSend;
  sendLossy: (message: unknown) => void;
  drained: () => Promise<void>;
  retry: () => void;
  close: () => void;
}

const DIRECTIONS: Record<LiveRole, { inbound: string; outbound: string }> = {
  master: { inbound: "up", outbound: "down" },
  player: { inbound: "down", outbound: "up" },
  peer: { inbound: "peer", outbound: "peer" },
};

function liveUrl(apiBaseUrl: string, tabletopId: string) {
  return `${apiBaseUrl.replace(/^http/, "ws")}/tabletops/${tabletopId}/live`;
}

export function openLiveChannel({
  target,
  role,
  onMessage,
  onConnection,
  onRemoteReady,
}: ChannelOptions): LiveChannel {
  const { inbound, outbound } = DIRECTIONS[role];
  const local =
    typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel(`${LIVE_CHANNEL_PREFIX}${target.scope}`);
  local?.addEventListener("message", (event: MessageEvent<unknown>) => {
    const envelope = localEnvelopeSchema.safeParse(event.data);
    if (envelope.success && envelope.data.direction === inbound) {
      onMessage(envelope.data.message, null);
    }
  });

  let socket: WebSocket | null = null;
  let ready = false;
  let closed = false;
  let idle = true;
  let attempts = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const report = (status: LiveStatus, retryAt: number | null = null) =>
    onConnection?.({ status, retryAt });

  const disconnected = (status: LiveStatus) => {
    if (closed) {
      return;
    }
    idle = true;
    clearTimeout(timer);
    timer = undefined;
    if (status === "denied") {
      report(status);
      return;
    }
    const delay = retryDelay(attempts);
    attempts += 1;
    timer = setTimeout(() => void connect(), delay);
    report(status, Date.now() + delay);
  };

  const retry = () => {
    if (idle && !closed) {
      attempts = 0;
      void connect();
    }
  };
  const retryIfWaiting = () => {
    if (timer !== undefined && document.visibilityState === "visible") {
      retry();
    }
  };

  const receive = (raw: string) => {
    const data = parseJson(raw, anything);
    if (!ready) {
      if (readyFrame.safeParse(data).success) {
        ready = true;
        attempts = 0;
        report("online");
        onRemoteReady?.();
      }
      return;
    }
    if (role !== "master") {
      onMessage(data, null);
      return;
    }
    const stamped = stampedSchema.safeParse(data);
    if (stamped.success) {
      onMessage(stamped.data.message, stamped.data.from);
    }
  };

  async function connect() {
    const apiBaseUrl = env.apiBaseUrl;
    if (closed || target.tabletopId === null || apiBaseUrl === null) {
      return;
    }
    idle = false;
    clearTimeout(timer);
    timer = undefined;
    report("connecting");
    const session = await freshSession().catch(() => "unreachable" as const);
    if (closed) {
      return;
    }
    if (session === "unreachable") {
      disconnected("offline");
      return;
    }
    if (!session) {
      disconnected("unauthorized");
      return;
    }
    const ws = new WebSocket(liveUrl(apiBaseUrl, target.tabletopId));
    socket = ws;
    ws.addEventListener("open", () =>
      ws.send(
        JSON.stringify({
          type: "auth",
          token: session.accessToken,
          as: role === "player" ? "player" : "master",
        }),
      ),
    );
    ws.addEventListener("message", (event: MessageEvent<unknown>) => {
      if (typeof event.data === "string") {
        receive(event.data);
      }
    });
    ws.addEventListener("close", ({ code }) => {
      if (socket === ws) {
        socket = null;
        ready = false;
        disconnected(CLOSED_AS.get(code) ?? "offline");
      }
    });
  }

  if (target.tabletopId === null || env.apiBaseUrl === null) {
    report("local");
  } else {
    window.addEventListener("online", retryIfWaiting);
    document.addEventListener("visibilitychange", retryIfWaiting);
    void connect();
  }

  const send = (message: unknown, remoteMessage = message): RemoteSend => {
    if (closed) return "offline";
    local?.postMessage({ direction: outbound, message });
    if (!ready || !socket) {
      return "offline";
    }
    const payload = JSON.stringify(remoteMessage);
    if (encoder.encode(payload).byteLength > MAX_REMOTE_BYTES) {
      return "too-big";
    }
    socket.send(payload);
    return "sent";
  };

  return {
    send,
    sendLossy: (message) => void send(message),
    async drained() {
      while (!closed && ready && socket && socket.bufferedAmount > MAX_QUEUED_BYTES) {
        await new Promise((resolve) => setTimeout(resolve, DRAIN_POLL_MS));
      }
    },
    retry,
    close() {
      closed = true;
      clearTimeout(timer);
      window.removeEventListener("online", retryIfWaiting);
      document.removeEventListener("visibilitychange", retryIfWaiting);
      local?.close();
      const current = socket;
      socket = null;
      current?.close();
    },
  };
}
