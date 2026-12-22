/* 공통 PWA 서비스 워커 — 빌드 번호는 등록 URL 의 ?build= 값 */
importScripts("./sw.config.js");

const build = new URL(self.location.href).searchParams.get("build") || "1";
const CACHE_NAME = `${CACHE_PREFIX}-${build}`;

const APP_SHELL = [
  "./",
  "./index.html",
  "./offline.html",
  "./privacy.html",
  "./terms.html",
  "./css/styles.css",
  "./js/app.js",
  "./js/app-updater.js",
  "./js/pwa-guide.js",
  "./js/punch-audio.js",
  "./js/punch-character.js",
  "./js/punch-game.js",
  "./js/rage-audio.js",
  "./js/rage-textures.js",
  "./js/rage-room.js",
  "./manifest.webmanifest",
  "./pwa.config.json",
  "./sw.config.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./audio/female-1.wav",
  "./audio/female-2.wav",
  "./audio/female-3.wav",
  "./audio/female-ko.wav",
  "./audio/male-1.wav",
  "./audio/male-2.wav",
  "./audio/male-3.wav",
  "./audio/male-ko.wav",
  "./audio/punch-1.wav",
  "./audio/punch-2.wav",
  "./audio/punch-3.wav",
  "./audio/punch-4.wav",
  "./audio/punch-ko.wav",
  "./audio/rage/ceramic-1.mp3",
  "./audio/rage/ceramic-2.mp3",
  "./audio/rage/glass-1.mp3",
  "./audio/rage/glass-2.mp3",
  "./audio/rage/glass-break.mp3",
  "./audio/rage/metal-1.mp3",
  "./audio/rage/metal-2.mp3",
  "./audio/rage/metal-3.mp3",
  "./audio/rage/thud-1.mp3",
  "./audio/rage/thud-2.mp3",
  "./audio/rage/wood-1.mp3",
  "./audio/rage/wood-2.mp3",
  "./audio/rage/wood-3.mp3",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith("/version.json") || url.pathname === "/version.json") {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  const isCacheFirstAsset =
    url.pathname.includes("/icons/") ||
    url.pathname.includes("/images/") ||
    url.pathname.endsWith("/pwa.config.json") ||
    /\/cloud-sync\.[^/]+\.json$/.test(url.pathname) ||
    url.pathname.endsWith("/manifest.webmanifest") ||
    url.pathname.endsWith("/offline.html");

  if (isCacheFirstAsset) {
    event.respondWith(cacheFirst(request));
    return;
  }

  const isHtml =
    request.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html");

  const isShellAsset =
    url.pathname.includes("/js/") ||
    url.pathname.includes("/css/") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css");

  if (isHtml || isShellAsset) {
    event.respondWith(networkFirst(request, isHtml));
    return;
  }

  event.respondWith(cacheFirst(request));
});

self.addEventListener("message", (event) => {
  const data = event.data || {};

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (data.type === "GET_VERSION") {
    event.source?.postMessage({ type: "VERSION", version: CACHE_NAME });
  }
});

async function networkFirst(request, fallbackToOffline) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(request);
    if (fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallbackToOffline) {
      const offline = await caches.match("./offline.html");
      if (offline) return offline;
    }
    return new Response("오프라인 상태이고, 저장된 리소스가 없습니다.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch {
    return new Response("오프라인", { status: 503 });
  }
}
