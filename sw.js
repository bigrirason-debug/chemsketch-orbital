// ChemSketch Orbital — 서비스 워커 (오프라인 지원)
const CACHE_NAME = "chemsketch-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(["./", "./index.html", "./manifest.webmanifest"]).catch(() => {})
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // API 요청은 캐시하지 않음
  if (event.request.method !== "GET" || url.hostname === "api.anthropic.com") {
    return;
  }
  // 앱 셸: 네트워크 우선, 실패 시 캐시 (배포 갱신이 바로 반영되도록)
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && url.origin === location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then(
          (cached) =>
            cached ??
            caches.match("./index.html").then(
              (shell) => shell ?? Response.error()
            )
        )
      )
  );
});
