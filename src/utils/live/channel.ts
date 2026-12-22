import { retryDelay } from "@/utils/cloud/sync";
import { env } from "@/utils/env";
import { freshSession } from "@/utils/session/refresh";
import { parseJson } from "@/utils/storage";
import type { LiveRole, LiveStatus, LiveTarget } from "@/types/live";
import { z } from "zod";
import { LIVE_CHANNEL_PREFIX, localEnvelopeSchema, stampedSchema } from "./protocol";

const MAX_REMOTE_BYTES = 1_000_000;
const anything = z.unknown();
const readyFrame = z.object({ type: z.literal("ready") });

interface ChannelOptions {
  target: LiveTarget;
  role: LiveRole;
  onMessage: (message: unknown, from: string | null) => void;
  onStatus?: (status: LiveStatus) => void;
  onRemoteReady?: () => void;
}

export type RemoteSend = "sent" | "offline" | "too-big";

export interface LiveChannel {
  send: (message: unknown, remoteMessage?: unknown) => RemoteSend;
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
  onStatus,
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
  let attempts = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const reconnect = (status: LiveStatus = "offline") => {
    if (closed) {
      return;
    }
    onStatus?.(status);
    clearTimeout(timer);
    timer = setTimeout(() => void connect(), retryDelay(attempts));
    attempts += 1;
  };

  const receive = (raw: string) => {
    const data = parseJson(raw, anything);
    if (!ready) {
      if (readyFrame.safeParse(data).success) {
        ready = true;
        attempts = 0;
        onStatus?.("online");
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
    const session = await freshSession();
    if (closed) {
      return;
    }
    if (!session) {
      reconnect("unauthorized");
      return;
    }
    onStatus?.("connecting");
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
    ws.addEventListener("close", () => {
      if (socket === ws) {
        socket = null;
        ready = false;
        reconnect();
      }
    });
  }

  if (target.tabletopId === null || env.apiBaseUrl === null) {
    onStatus?.("local");
  } else {
    void connect();
  }

  return {
    send(message, remoteMessage = message) {
      if (closed) return "offline";
      local?.postMessage({ direction: outbound, message });
      if (!ready || !socket) {
        return "offline";
      }
      const payload = JSON.stringify(remoteMessage);
      if (payload.length > MAX_REMOTE_BYTES) {
        return "too-big";
      }
      socket.send(payload);
      return "sent";
    },
    close() {
      closed = true;
      clearTimeout(timer);
      local?.close();
      const current = socket;
      socket = null;
      current?.close();
    },
  };
}
