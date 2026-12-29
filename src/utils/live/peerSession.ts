import type { ChangeOrigin, EditorStore } from "@/types/editor";
import type { SyncStatus } from "@/types/cloud";
import type { LiveTarget, PeerMessage } from "@/types/live";
import type { TabletopDocument } from "@/types/tabletop";
import { createId } from "@/utils/id";
import { openLiveChannel, type LiveChannel } from "./channel";
import {
  acceptedEdits,
  allKeys,
  applyEdits,
  changedKeys,
  documentFromState,
  electLeader,
  valueOf,
  type PeerEdit,
  type PeerPresence,
  type Stamp,
} from "./peers";
import { anyPeerMessage, peerMessageSchema } from "./protocol";

const FLUSH_MS = 80;
const PRESENCE_MS = 4_000;
const JOIN_MS = 2_500;
const SAVED_WAIT_MS = 3_000;
const FAILURES_TO_WARN = 3;
const CONTENT_KINDS: ReadonlySet<PeerMessage["kind"]> = new Set(["change", "state", "saved"]);

const unprepared = (message: PeerMessage) => (error: unknown) => {
  console.warn("A mudança foi enviada sem preparar as imagens.", error);
  return message;
};

type ChangeMessage = Extract<PeerMessage, { kind: "change" }>;
type SavedMessage = Extract<PeerMessage, { kind: "saved" }>;
type StateMessage = Extract<PeerMessage, { kind: "state" }>;

export interface PeerCloud {
  sync: () => Promise<void>;
  getRevision: () => number;
  getStatus: () => SyncStatus;
  adopt: (revision: number, clean: boolean) => void;
  setLeading: (leading: boolean) => void;
  pull: (keepMine: boolean) => Promise<void>;
}

interface PeerSessionOptions {
  toRemote?: (value: unknown) => Promise<unknown>;
  fromRemote?: (value: unknown) => Promise<unknown>;
}

type PeerStore = Pick<EditorStore, "getSnapshot" | "receive" | "replace">;

const same = async (value: unknown) => value;

export function createPeerSession({ toRemote = same, fromRemote = same }: PeerSessionOptions = {}) {
  const session = createId("peer");
  const stamps = new Map<string, Stamp>();
  const peers = new Map<string, PeerPresence>();
  const seen = new Map<string, number>();
  const pending = new Set<string>();
  const buffered: ChangeMessage[] = [];
  const listeners = new Set<() => void>();
  const savedWaiters = new Set<() => void>();
  let store: PeerStore | null = null;
  let cloud: PeerCloud | undefined;
  let channel: LiveChannel | null = null;
  let clock = 0;
  let active = 0;
  let seq = 0;
  let joining = true;
  let leading = false;
  let sounding = false;
  let lastSaved = 0;
  let failures = 0;
  let pullNext = false;
  let incoming: Promise<void> = Promise.resolve();
  let outgoing: Promise<void> = Promise.resolve();
  let flushTimer: ReturnType<typeof setTimeout> | undefined;
  let joinTimer: ReturnType<typeof setTimeout> | undefined;
  let presenceTimer: ReturnType<typeof setInterval> | undefined;

  const isFailing = () => failures >= FAILURES_TO_WARN;
  const header = () => ({ type: "peer" as const, session, active, joining });
  const current = (): TabletopDocument | null => store?.getSnapshot().document ?? null;
  const self = (now: number): PeerPresence => ({ session, active, joining, seenAt: now });

  function refreshLeader() {
    const now = Date.now();
    const next = !joining && electLeader(self(now), peers.values(), now) === session;
    const heard = joining ? sounding : next;
    if (next === leading && heard === sounding) return;
    sounding = heard;
    if (next !== leading) {
      leading = next;
      cloud?.setLeading(next);
    }
    listeners.forEach((listener) => listener());
  }

  function post(message: PeerMessage, remote?: unknown) {
    outgoing = outgoing.then(async () => {
      const prepared = remote ?? (await toRemote(message).catch(unprepared(message)));
      if (channel?.send(message, prepared) === "too-big") {
        await resyncThroughCloud();
      }
    });
  }

  async function resyncThroughCloud() {
    if (!cloud || !leading) return;
    pullNext = true;
    await cloud.sync();
  }

  function flush() {
    flushTimer = undefined;
    const document = current();
    if (!document || pending.size === 0 || joining) return;
    const edits = [...pending].flatMap((key) => {
      const stamp = stamps.get(key);
      return stamp ? [{ key, ...stamp, value: valueOf(document, key) }] : [];
    });
    pending.clear();
    seq += 1;
    post({ ...header(), kind: "change", seq, edits });
  }

  function local(before: TabletopDocument, after: TabletopDocument, origin: ChangeOrigin) {
    if (origin !== "local" || !store) return;
    const keys = changedKeys(before, after);
    if (keys.length === 0) return;
    clock += 1;
    active = clock;
    for (const key of keys) {
      stamps.set(key, { clock, session });
      pending.add(key);
    }
    refreshLeader();
    flushTimer ??= setTimeout(flush, FLUSH_MS);
  }

  async function applyRemote(edits: readonly PeerEdit[]) {
    const fresh = acceptedEdits(edits, stamps);
    const document = current();
    if (fresh.length === 0 || !document || !store) return;
    const resolved = (await fromRemote(fresh)) as PeerEdit[];
    store.receive(applyEdits(current() ?? document, resolved, stamps));
  }

  async function finishJoining() {
    clearTimeout(joinTimer);
    joining = false;
    const waiting = buffered.splice(0);
    for (const message of waiting) await applyRemote(message.edits);
    refreshLeader();
    sendPresence();
    flush();
  }

  function replaceFromPeer() {
    stamps.clear();
    pending.clear();
  }

  async function onChange(message: ChangeMessage) {
    seen.set(message.session, Math.max(seen.get(message.session) ?? 0, message.seq));
    for (const edit of message.edits) clock = Math.max(clock, edit.clock);
    if (joining) {
      buffered.push(message);
      return;
    }
    await applyRemote(message.edits);
  }

  async function onState(message: StateMessage) {
    const document = current();
    if (!joining || !document || !store) return;
    const resolved = (await fromRemote(message.edits)) as PeerEdit[];
    const next = documentFromState(document, resolved, stamps);
    if (next) {
      pending.clear();
      for (const edit of resolved) clock = Math.max(clock, edit.clock);
      store.replace(next, "peer");
      if (message.revision !== null) cloud?.adopt(message.revision, false);
    }
    await finishJoining();
  }

  async function onSaved(message: SavedMessage) {
    lastSaved = Math.max(lastSaved, message.revision);
    savedWaiters.forEach((wake) => wake());
    if (!cloud) return;
    const mine = cloud.getStatus() !== "synced";
    if (joining) {
      if (mine || cloud.getRevision() < message.revision) {
        replaceFromPeer();
        await cloud.pull(mine);
      }
      await finishJoining();
      return;
    }
    if (message.pull && pending.size === 0 && cloud.getRevision() < message.revision) {
      replaceFromPeer();
      await cloud.pull(false);
      return;
    }
    cloud.adopt(message.revision, pending.size === 0 && (message.seen[session] ?? 0) >= seq);
  }

  async function answerHello() {
    if (!leading) return;
    await cloud?.sync();
    const document = current();
    if (!document) return;
    const edits = allKeys(document).map((key) => ({
      key,
      ...(stamps.get(key) ?? { clock: 0, session }),
      value: valueOf(document, key),
    }));
    const state: PeerMessage = {
      ...header(),
      kind: "state",
      revision: cloud?.getRevision() ?? null,
      edits,
    };
    post(state, cloud ? savedMessage(cloud.getRevision(), Object.fromEntries(seen), false) : state);
  }

  function savedMessage(revision: number, seenNow: Record<string, number>, pull: boolean) {
    return { ...header(), kind: "saved" as const, revision, seen: seenNow, pull };
  }

  async function handle(data: unknown) {
    const message = peerMessageSchema.parse(data);
    if (message.session === session) return;
    clock = Math.max(clock, message.active);
    if (message.kind === "bye") {
      peers.delete(message.session);
      refreshLeader();
      return;
    }
    peers.set(message.session, {
      session: message.session,
      active: message.active,
      joining: message.joining,
      seenAt: Date.now(),
    });
    refreshLeader();
    if (message.kind === "hello") void answerHello();
    if (message.kind === "change") await onChange(message);
    if (message.kind === "state") await onState(message);
    if (message.kind === "saved") await onSaved(message);
    if (CONTENT_KINDS.has(message.kind)) countFailures(0);
    refreshLeader();
  }

  function countFailures(next: number) {
    const wasFailing = isFailing();
    failures = next;
    if (isFailing() !== wasFailing) listeners.forEach((listener) => listener());
  }

  function reportFailure(error: unknown) {
    console.warn("A mudança da outra tela não foi aplicada.", error);
    countFailures(failures + 1);
  }

  function receive(data: unknown) {
    if (!anyPeerMessage.safeParse(data).success) return;
    incoming = incoming.then(() => handle(data)).catch(reportFailure);
  }

  function sendPresence() {
    channel?.sendLossy({ ...header(), kind: "present" });
  }

  function waitJoin() {
    clearTimeout(joinTimer);
    joinTimer = setTimeout(() => {
      const now = Date.now();
      const live = [...peers.values()].filter((peer) => now - peer.seenAt < JOIN_MS * 4);
      const settledExists = live.some((peer) => !peer.joining);
      if (!settledExists && electLeader(self(now), live, now) === session) {
        incoming = incoming.then(finishJoining).catch(reportFailure);
        return;
      }
      rejoin();
    }, JOIN_MS);
  }

  function rejoin() {
    joining = true;
    refreshLeader();
    channel?.sendLossy({ ...header(), kind: "hello" });
    waitJoin();
  }

  function leave() {
    channel?.sendLossy({ ...header(), kind: "bye" });
  }

  return {
    session,
    isLeading: () => leading,
    isSounding: () => sounding,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    isFailing,
    local,
    seenNow: () => Object.fromEntries(seen),
    announceSaved(revision: number, seenNow: Record<string, number>) {
      const pull = pullNext;
      pullNext = false;
      post(savedMessage(revision, seenNow, pull));
    },
    waitForSaved(revision: number) {
      if (lastSaved >= revision) return Promise.resolve(true);
      return new Promise<boolean>((resolve) => {
        const wake = () => {
          if (lastSaved < revision) return;
          savedWaiters.delete(wake);
          clearTimeout(timer);
          resolve(true);
        };
        const timer = setTimeout(() => {
          savedWaiters.delete(wake);
          resolve(false);
        }, SAVED_WAIT_MS);
        savedWaiters.add(wake);
      });
    },
    start(nextStore: PeerStore, target: LiveTarget, nextCloud?: PeerCloud) {
      store = nextStore;
      cloud = nextCloud;
      cloud?.setLeading(leading);
      channel = openLiveChannel({
        target,
        role: "peer",
        onMessage: receive,
        onRemoteReady: rejoin,
      });
      presenceTimer = setInterval(() => {
        sendPresence();
        refreshLeader();
      }, PRESENCE_MS);
      window.addEventListener("pagehide", leave);
      rejoin();
    },
    stop() {
      flush();
      leave();
      clearTimeout(flushTimer);
      clearTimeout(joinTimer);
      clearInterval(presenceTimer);
      window.removeEventListener("pagehide", leave);
      channel?.close();
      channel = null;
      store = null;
    },
  };
}

export type PeerSession = ReturnType<typeof createPeerSession>;
