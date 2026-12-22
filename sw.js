/* The build replaces both tokens; this file is never registered in development. */
const VERSION = "5dcca24453df6338";
const FILES = ["archives/RHINE-LAB-X-001.txt","archives/RHINE-LAB-X-002.txt","archives/RHINE-LAB-X-003.txt","archives/RHINE-LAB-X-004.txt","archives/RHINE-LAB-X-005.txt","archives/RHINE-LAB-X-006.txt","archives/RHINE-LAB-X-007.txt","archives/RHINE-LAB-X-008.txt","archives/RHINE-LAB-X-009.txt","archives/RHINE-LAB-X-010.txt","archives/RHINE-LAB-X-011.txt","assets/archive-cassette.94fc471418156825.glb","assets/boot-lettering-notice.txt","assets/index-BN30S3C2.css","assets/index-B_xq-pxc.js","cases/arm/plates/studio.webp","cases/erste001/assets/erste001-hero-front-right-v01.webp","cases/erste001/assets/opt/assets/mouse/hero-1-1440.avif","cases/erste001/assets/opt/assets/mouse/hero-1-1920.avif","cases/erste001/assets/opt/assets/mouse/hero-1-480.avif","cases/erste001/assets/opt/assets/mouse/hero-1-960.avif","cases/erste001/case.css","cases/erste001/case.js","cases/erste001/index.html","cases/erste001/process.js","cases/erste001/refinements.css","cases/erste002/assembly.html","cases/erste002/assets/erste002-hero-front-right-v01.webp","cases/erste002/engineering-archive.css","cases/erste002/engineering-archive.js","cases/erste002/engineering-assets.json","cases/erste002/engineering-motion.js","cases/erste002/engineering.css","cases/erste002/engineering.html","cases/erste002/index.html","cases/erste002/route-transition.css","cases/erste002/route-transition.js","cases/erste002/story-action-buttons.css","cases/erste002/story-app.js","cases/erste002/story-interface-motion.css","cases/erste002/story.css","cases/erste002/story.json","cases/erste002/vendor/draco/draco_decoder.wasm","cases/erste002/vendor/draco/draco_wasm_wrapper.js","cases/shared/adaptive-quality.js","cases/shared/project-command-colors.css","cases/shared/render-frame.js","cases/shared/toolbar.js","favicon.svg","icons/app-icon.svg","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","licenses/rolling-number.txt","manifest.webmanifest"];
const DEFERRED = ["assets/archive-assembly.d411170676f55a32.glb","audio/atmosphere.ogg","audio/motif.ogg","audio/pulse.ogg","cases/arm/anton.woff2","cases/arm/arm-A.webp","cases/arm/arm-B.webp","cases/arm/arm-C.webp","cases/arm/arm-D.webp","cases/arm/arm-E.webp","cases/arm/arm.bin","cases/arm/arm.css","cases/arm/arm.js","cases/arm/assembly-steps.json","cases/arm/e-face.webp","cases/arm/e-inside.webp","cases/arm/e-motor.webp","cases/arm/e-truss.webp","cases/arm/edition.css","cases/arm/edition.js","cases/arm/engineering.html","cases/arm/face.webp","cases/arm/fallback/contact.webp","cases/arm/fallback/explode.webp","cases/arm/fallback/finish.webp","cases/arm/fallback/layout.webp","cases/arm/fallback/open.webp","cases/arm/fallback/wrist.webp","cases/arm/form-1-front.webp","cases/arm/form-1-main.webp","cases/arm/form-2-front.webp","cases/arm/form-2-main.webp","cases/arm/form-3-front.webp","cases/arm/form-3-main.webp","cases/arm/index.html","cases/arm/inside.webp","cases/arm/mechanism-motion.js","cases/arm/model-dialog.js","cases/arm/motion.json","cases/arm/motor.webp","cases/arm/orbit-motion.js","cases/arm/parts.json","cases/arm/plates/assembly.webp","cases/arm/plates/concept.webp","cases/arm/plates/drive.webp","cases/arm/plates/explode.webp","cases/arm/plates/flat.webp","cases/arm/plates/joints.webp","cases/arm/plates/lever.webp","cases/arm/plates/lock.webp","cases/arm/plates/palm.webp","cases/arm/plates/prints.webp","cases/arm/plates/spring.webp","cases/arm/plates/wrist.webp","cases/arm/r6-assembly.webp","cases/arm/r6-bodies.bin","cases/arm/r6-exploded.webp","cases/arm/r6-face.webp","cases/arm/r6-inside.webp","cases/arm/r6-kit.webp","cases/arm/r6-layout.webp","cases/arm/r6-mobile.bin","cases/arm/r6-motion.js","cases/arm/r6-motor.webp","cases/arm/r6-scene.js","cases/arm/r6-truss.webp","cases/arm/r6-viewer.js","cases/arm/reader.js","cases/arm/truss.webp","cases/erste001/assets/opt/assets/mouse/bottom-shell-cad-1440.avif","cases/erste001/assets/opt/assets/mouse/bottom-shell-cad-1920.avif","cases/erste001/assets/opt/assets/mouse/bottom-shell-cad-480.avif","cases/erste001/assets/opt/assets/mouse/bottom-shell-cad-960.avif","cases/erste001/assets/opt/assets/mouse/explosive-view-1440.avif","cases/erste001/assets/opt/assets/mouse/explosive-view-480.avif","cases/erste001/assets/opt/assets/mouse/explosive-view-960.avif","cases/erste001/assets/opt/assets/mouse/internal-constraint-1440.avif","cases/erste001/assets/opt/assets/mouse/internal-constraint-480.avif","cases/erste001/assets/opt/assets/mouse/internal-constraint-960.avif","cases/erste001/assets/opt/assets/mouse/sensor-spine-cad-1440.avif","cases/erste001/assets/opt/assets/mouse/sensor-spine-cad-480.avif","cases/erste001/assets/opt/assets/mouse/sensor-spine-cad-960.avif","cases/erste001/assets/opt/assets/mouse/side1-1440.avif","cases/erste001/assets/opt/assets/mouse/side1-480.avif","cases/erste001/assets/opt/assets/mouse/side1-960.avif","cases/erste001/assets/opt/assets/mouse/upper1-1440.avif","cases/erste001/assets/opt/assets/mouse/upper1-480.avif","cases/erste001/assets/opt/assets/mouse/upper1-960.avif","cases/erste001/assets/opt/mouse/prototype_01_hero_4x3-1440.avif","cases/erste001/assets/opt/mouse/prototype_01_hero_4x3-1920.avif","cases/erste001/assets/opt/mouse/prototype_01_hero_4x3-480.avif","cases/erste001/assets/opt/mouse/prototype_01_hero_4x3-960.avif","cases/erste001/assets/opt/mouse/prototype_02_internal_4x3-1440.avif","cases/erste001/assets/opt/mouse/prototype_02_internal_4x3-1920.avif","cases/erste001/assets/opt/mouse/prototype_02_internal_4x3-480.avif","cases/erste001/assets/opt/mouse/prototype_02_internal_4x3-960.avif","cases/erste001/assets/opt/process/assembly-study-1600.webp","cases/erste001/assets/opt/process/assembly-study-640.webp","cases/erste001/assets/opt/process/assembly-workbench-1600.webp","cases/erste001/assets/opt/process/assembly-workbench-640.webp","cases/erste001/assets/opt/process/curve-study-1131.webp","cases/erste001/assets/opt/process/curve-study-640.webp","cases/erste001/assets/opt/process/interface-study-640.webp","cases/erste001/assets/opt/process/interface-study-885.webp","cases/erste001/assets/opt/process/printed-parts-640.webp","cases/erste001/assets/opt/process/printed-parts-900.webp","cases/erste001/assets/opt/process/shell-study-1600.webp","cases/erste001/assets/opt/process/shell-study-640.webp","cases/erste002/assembly-finish.js","cases/erste002/assets/engineering/detail-v2-front.webp","cases/erste002/assets/engineering/detail-v2-rear.webp","cases/erste002/assets/engineering/detail-v2-span.webp","cases/erste002/assets/engineering/detail-v3-span.webp","cases/erste002/assets/engineering/m007-buttons.webp","cases/erste002/assets/engineering/p01-inside.webp","cases/erste002/assets/engineering/p02-inside.webp","cases/erste002/assets/engineering/p03-inside.webp","cases/erste002/assets/engineering/p04-inside.webp","cases/erste002/assets/engineering/p4235-1536.webp","cases/erste002/assets/engineering/p4235-640.webp","cases/erste002/assets/engineering/p4236-1536.webp","cases/erste002/assets/engineering/p4236-640.webp","cases/erste002/assets/engineering/p4237-1536.webp","cases/erste002/assets/engineering/p4237-640.webp","cases/erste002/assets/engineering/p4238-1536.webp","cases/erste002/assets/engineering/p4238-640.webp","cases/erste002/assets/engineering/p4240-1536.webp","cases/erste002/assets/engineering/p4240-640.webp","cases/erste002/assets/engineering/p4241-1536.webp","cases/erste002/assets/engineering/p4241-640.webp","cases/erste002/assets/engineering/p4242-1536.webp","cases/erste002/assets/engineering/p4242-640.webp","cases/erste002/assets/engineering/p4244-1536.webp","cases/erste002/assets/engineering/p4244-640.webp","cases/erste002/assets/engineering/route-p01-inside.webp","cases/erste002/assets/engineering/route-p02-inside.webp","cases/erste002/assets/engineering/route-p03-inside.webp","cases/erste002/assets/engineering/route-p04-inside.webp","cases/erste002/assets/engineering/route-p05-inside.webp","cases/erste002/assets/engineering/route-v1-inside.webp","cases/erste002/assets/engineering/route-v1-upper.webp","cases/erste002/assets/engineering/route-v2-buttons.webp","cases/erste002/assets/engineering/route-v2-inside.webp","cases/erste002/assets/engineering/route-v2-mounting.webp","cases/erste002/assets/engineering/route-v2-ribs.webp","cases/erste002/assets/engineering/route-v2-upper.webp","cases/erste002/assets/engineering/route-v3-buttons.webp","cases/erste002/assets/engineering/route-v3-inside.webp","cases/erste002/assets/engineering/route-v3-upper.webp","cases/erste002/assets/engineering/route-v4-button-side.svg","cases/erste002/assets/engineering/route-v4-buttons.webp","cases/erste002/assets/engineering/route-v4-inside.webp","cases/erste002/assets/engineering/route-v4-mounting.webp","cases/erste002/assets/engineering/route-v4-upper.webp","cases/erste002/assets/engineering/route-v5-button-side.svg","cases/erste002/assets/engineering/route-v5-buttons.webp","cases/erste002/assets/engineering/route-v5-inside.webp","cases/erste002/assets/engineering/route-v5-mounting.webp","cases/erste002/assets/engineering/route-v5-upper.webp","cases/erste002/assets/engineering/v5-build-1536.webp","cases/erste002/assets/engineering/v5-build-640.webp","cases/erste002/assets/engineering/v5-underside-1536.webp","cases/erste002/assets/engineering/v5-underside-640.webp","cases/erste002/assets/shell-full.9f40ed37e36c370f.glb.bin","cases/erste002/engineering-app.js","cases/erste002/engineering-content.js","cases/erste002/engineering-view.js","cases/erste002/model-load.js","cases/erste002/section-contours.js","cases/erste002/story-assembly.js","cases/erste002/story-interface-motion.js","cases/erste002/story-lighting.js","cases/erste002/story-section.js","cases/erste002/story-segments.js","cases/erste002/story-timeline.js","cases/erste002/studio-environment.js","cases/erste002/surface-normals.js","cases/erste002/vendor/addons/controls/OrbitControls.js","cases/erste002/vendor/addons/environments/RoomEnvironment.js","cases/erste002/vendor/addons/libs/meshopt_decoder.module.js","cases/erste002/vendor/addons/loaders/DRACOLoader.js","cases/erste002/vendor/addons/loaders/GLTFLoader.js","cases/erste002/vendor/addons/utils/BufferGeometryUtils.js","cases/erste002/vendor/addons/utils/SkeletonUtils.js","cases/erste002/vendor/draco/draco_decoder.js","cases/erste002/vendor/three.core.min.js","cases/erste002/vendor/three.module.min.js","cases/erste002/viewer.js","fonts/MiSans-license.pdf","fonts/NOTICE.txt","fonts/misans-webfont-4.3.1/UPSTREAM-README.md","fonts/misans-webfont-4.3.1/bold/upstream.css.txt","fonts/misans-webfont-4.3.1/demibold/upstream.css.txt","fonts/misans-webfont-4.3.1/light/upstream.css.txt","fonts/misans-webfont-4.3.1/regular/upstream.css.txt","fonts/misans-webfont-4.3.1/source.json"];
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
