import { ApiError } from "@/api/http";
import { linkAsset, linkedAssetId } from "./assetLinks";
import { retryDelay } from "./sync";

export interface QueuedImage {
  key: string;
  image: string;
}

export interface ImageQueueOptions {
  upload: (image: string, key: string) => Promise<string>;
  rank: (key: string) => number;
  onUploaded: (key: string, assetId: string) => void;
  retryDelay?: (attempt: number) => number;
}

export interface ImageQueue {
  enqueue(images: Array<QueuedImage>): void;
  whenUploaded(key: string): Promise<string>;
  pending(): number;
  subscribe(listener: () => void): () => void;
  setActive(active: boolean): void;
  retryNow(): void;
  stop(): void;
}

interface Waiter {
  promise: Promise<string>;
  resolve: (assetId: string) => void;
  reject: (reason: unknown) => void;
}

export function isPermanentUploadError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    error.status !== 408 &&
    error.status !== 429
  );
}

export function createImageQueue({
  upload,
  rank,
  onUploaded,
  retryDelay: delayOf = retryDelay,
}: ImageQueueOptions): ImageQueue {
  const items = new Map<string, string>();
  const waiters = new Map<string, Waiter>();
  const refused = new Map<string, unknown>();
  const listeners = new Set<() => void>();
  let active = true;
  let inFlight: string | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let attempts = 0;

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  const settleWaiter = (key: string, settle: (waiter: Waiter) => void) => {
    const waiter = waiters.get(key);
    if (waiter) {
      waiters.delete(key);
      settle(waiter);
    }
  };

  const pickNext = (): QueuedImage | null => {
    let best: QueuedImage | null = null;
    let bestRank = Number.POSITIVE_INFINITY;
    for (const [key, image] of items) {
      if (!active && !waiters.has(key)) {
        continue;
      }
      const score = rank(key);
      if (score < bestRank) {
        bestRank = score;
        best = { key, image };
      }
    }
    return best;
  };

  const succeed = (key: string, assetId: string) => {
    items.delete(key);
    linkAsset(key, assetId);
    settleWaiter(key, (waiter) => waiter.resolve(assetId));
    notify();
  };

  const refuse = (key: string, error: unknown) => {
    items.delete(key);
    refused.set(key, error);
    settleWaiter(key, (waiter) => waiter.reject(error));
    notify();
  };

  const scheduleRetry = () => {
    const delay = delayOf(attempts);
    attempts += 1;
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      pump();
    }, delay);
  };

  const pump = () => {
    if (inFlight !== null || retryTimer !== undefined) {
      return;
    }
    for (let next = pickNext(); next; next = pickNext()) {
      const alreadyLinked = linkedAssetId(next.key);
      if (alreadyLinked) {
        succeed(next.key, alreadyLinked);
        continue;
      }
      const { key, image } = next;
      inFlight = key;
      void upload(image, key).then(
        (assetId) => {
          inFlight = null;
          attempts = 0;
          succeed(key, assetId);
          onUploaded(key, assetId);
          pump();
        },
        (error: unknown) => {
          inFlight = null;
          if (isPermanentUploadError(error)) {
            refuse(key, error);
            pump();
            return;
          }
          scheduleRetry();
        },
      );
      return;
    }
  };

  return {
    enqueue(images) {
      let added = false;
      for (const { key, image } of images) {
        if (linkedAssetId(key) || items.has(key) || refused.has(key)) {
          continue;
        }
        items.set(key, image);
        added = true;
      }
      if (added) {
        notify();
        pump();
      }
    },
    whenUploaded(key) {
      const linked = linkedAssetId(key);
      if (linked) {
        return Promise.resolve(linked);
      }
      if (refused.has(key)) {
        return Promise.reject(refused.get(key));
      }
      const existing = waiters.get(key);
      if (existing) {
        return existing.promise;
      }
      let resolve!: (assetId: string) => void;
      let reject!: (reason: unknown) => void;
      const promise = new Promise<string>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      waiters.set(key, { promise, resolve, reject });
      pump();
      return promise;
    },
    pending: () => (active ? items.size : 0),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setActive(next) {
      if (active === next) {
        return;
      }
      active = next;
      notify();
      pump();
    },
    retryNow() {
      clearTimeout(retryTimer);
      retryTimer = undefined;
      attempts = 0;
      refused.clear();
      pump();
    },
    stop() {
      active = false;
      notify();
      clearTimeout(retryTimer);
      retryTimer = undefined;
      const closed = new Error("A fila de imagens desta mesa foi fechada.");
      for (const key of [...waiters.keys()]) {
        settleWaiter(key, (waiter) => waiter.reject(closed));
      }
    },
  };
}
