/* The build replaces both tokens; this file is never registered in development. */
const VERSION = __CACHE_VERSION__;
const FILES = __PRECACHE_FILES__;
const DEFERRED = __DEFERRED_FILES__;
const PREFIX = `rhine-lab:${new URL(self.registration.scope).pathname}:`;
const CACHE = PREFIX + VERSION;
// MiSans ships 753 unicode-range shards (23 MB). They are cached the first time
// a page actually asks for one, never during install.
const FONT_CACHE = PREFIX + "fonts";
const urls = FILES.map(path => new URL(path, self.registration.scope).href);
const allowed = new Set(urls);
const deferred = DEFERRED.map(path => new URL(path, self.registration.scope).href);
const deferredModels = deferred.filter(url => /\.(?:glb|glb\.bin)$/.test(url));
const onDemand = new Set(deferred);
const index = new URL("index.html", self.registration.scope).href;
const rawCaseModel = new URL("cases/erste002/assets/shell-full.glb", self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      // Limit connections so a complete font family does not flood the page.
      // Keep successful files private until every resource is present; failure
      // still deletes this entire release and leaves the active release intact.
      let next = 0;
      const workers = Array.from({ length: 6 }, async () => {
        while (next < urls.length) {
          const url = urls[next++];
          const immutable = /\/assets\/index-[\w-]+\.(css|js)$/.test(url) || /\/fonts\/misans-webfont-4\.3\.1\//.test(url) || /\/assets\/(?:archive-(cassette|assembly)\.[a-f0-9]{16}\.glb|shell-full\.[a-f0-9]{16}\.glb\.bin)$/.test(url);
          if (url === index) {
            // Pages redirects index.html to the directory URL. Keep the release's
            // cache key, but fetch the canonical page without a followed redirect.
            const response = await fetch(new Request(self.registration.scope, { cache: "no-cache" }));
            if (!response.ok) throw new Error(`Homepage download failed: ${response.status}`);
            await cache.put(url, response);
          } else {
            await cache.add(new Request(url, { cache: immutable ? "default" : "no-cache" }));
          }
        }
      });
      const results = await Promise.allSettled(workers);
      const failure = results.find(result => result.status === "rejected");
      if (failure) throw failure.reason;
      // Keep previously used, content-addressed models available after an update.
      // A fresh install never downloads them.
      await Promise.all(deferredModels.map(async url => {
        try {
          const cached = await caches.match(url);
          if (cached?.ok) await cache.put(url, cached);
        } catch {}
      }));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys())
      if (key.startsWith(PREFIX) && key !== CACHE && key !== FONT_CACHE)
        await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => {
  if (event.data?.type === "RHINE_APPLY_UPDATE") event.waitUntil(self.skipWaiting());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (/\/fonts\/.*\.woff2$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(FONT_CACHE);
      // A CSS font request and its same-origin warm-up may send different Origin headers.
      const hit = await cache.match(event.request, { ignoreVary: true });
      if (hit) return hit;
      const response = await fetch(event.request);
      if (response.ok) event.waitUntil(cache.put(event.request, response.clone()).catch(() => {}));
      return response;
    })());
    return;
  }
  url.search = "";
  url.hash = "";
  const navigation = event.request.mode === "navigate" &&
    (url.href === self.registration.scope || url.href === index);
  // The project catalogue and case links use both directory and file URLs.
  const directory = url.href.endsWith("/") ? url.href + "index.html" : "";
  const key = navigation ? index : onDemand.has(directory) ? directory : url.href;
  if (onDemand.has(key) || key === rawCaseModel) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(key);
      if (hit) return hit;
      const response = await fetch(event.request);
      if (response.ok && response.status !== 206) {
        // Return headers/body immediately. Awaiting cache.put buffers the entire
        // model before the page sees any progress and can trip its stall timer.
        event.waitUntil(cache.put(key, response.clone()).catch(() => {}));
      }
      return response;
    })());
    return;
  }
  if (!allowed.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // HTML, hashed bundles and stable model URLs come from the same release.
    // A new release stays waiting until the user chooses to restart or exits.
    const cached = await cache.match(key);
    // A navigation uses redirect: manual and cannot consume a response whose
    // URL list contains a followed redirect (including older cached releases).
    if (event.request.mode === "navigate" && cached?.redirected) {
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers: cached.headers,
      });
    }
    return cached ?? fetch(event.request);
  })());
});
