const PREFIX = "dicenode-";
const CACHE = PREFIX + "__VERSION__";
const FILES = __FILES__;
const PUBLIC_PAGES = /^\/(guias|sistemas|sobre)(\/|$)/;

async function savePage() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })));
}

async function dropOldCaches() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function openPage(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const saved = await caches.match("/", { ignoreVary: true });
    if (saved) return saved;
    throw error;
  }
}

async function openAsset(request) {
  const saved = await caches.match(request, { ignoreVary: true });
  if (saved) return saved;
  const response = await fetch(request);
  const isPage = response.headers.get("content-type")?.includes("text/html");
  if (response.status === 200 && !isPage) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone()).catch(() => undefined);
  }
  return response;
}

self.addEventListener("install", (event) => event.waitUntil(savePage()));
self.addEventListener("activate", (event) => event.waitUntil(dropOldCaches()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    if (!PUBLIC_PAGES.test(pathname)) event.respondWith(openPage(request));
  } else if (pathname.startsWith("/assets/")) {
    event.respondWith(openAsset(request));
  }
});
