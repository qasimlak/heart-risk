const SHELL_CACHE = "heart-risk-shell-v1";
const RSC_CACHE = "heart-risk-rsc-v1";
const PAGE_ROUTES = [
  "/",
  "/assess",
  "/result",
  "/method",
  "/privacy",
  "/accessibility",
  "/terms",
];
const STATIC_ASSETS = [
  "/models/prevent-base-v1.0.0.json",
  "/models/prevent-base-v1.0.0.sha256",
  "/manifest.webmanifest",
];

function extractStaticAssetUrls(text) {
  const matches = text.match(/\/_next\/static\/[^"')\s<>]+\.(?:js|css|woff2)/g);
  return matches ? Array.from(new Set(matches)) : [];
}

async function precacheShellAndAssets() {
  const shellCache = await caches.open(SHELL_CACHE);
  const rscCache = await caches.open(RSC_CACHE);
  const discoveredAssets = new Set();

  for (const route of PAGE_ROUTES) {
    try {
      const response = await fetch(route, { cache: "reload" });
      if (response.ok) {
        await shellCache.put(route, response.clone());
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("text/html")) {
          const html = await response.text();
          for (const assetUrl of extractStaticAssetUrls(html)) {
            discoveredAssets.add(assetUrl);
          }
        }
      }

      const rscResponse = await fetch(route, {
        headers: { RSC: "1" },
        cache: "reload",
      });
      if (rscResponse.ok) {
        await rscCache.put(route, rscResponse);
      }
    } catch {
      // Allow partial install resilience; runtime fetch will populate missing entries
    }
  }

  for (const staticUrl of STATIC_ASSETS) {
    try {
      const res = await fetch(staticUrl, { cache: "reload" });
      if (res.ok) {
        await shellCache.put(staticUrl, res);
      }
    } catch {
      // Ignore individual offline asset miss
    }
  }

  for (const assetUrl of discoveredAssets) {
    try {
      const assetRes = await fetch(assetUrl, { cache: "reload" });
      if (!assetRes.ok) continue;
      await shellCache.put(assetUrl, assetRes.clone());
      if (assetUrl.endsWith(".css")) {
        const cssText = await assetRes.text();
        for (const fontOrCssUrl of extractStaticAssetUrls(cssText)) {
          if (!discoveredAssets.has(fontOrCssUrl)) {
            try {
              const nested = await fetch(fontOrCssUrl, { cache: "reload" });
              if (nested.ok) {
                await shellCache.put(fontOrCssUrl, nested);
              }
            } catch {
              // Ignore individual offline asset miss
            }
          }
        }
      }
    } catch {
      // Ignore individual asset error
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShellAndAssets().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  const validCaches = new Set([SHELL_CACHE, RSC_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => !validCaches.has(k)).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Keep Next.js RSC flight payloads cleanly isolated in RSC_CACHE keyed by pathname
  const isRscRequest =
    request.headers.get("rsc") === "1" || url.searchParams.has("_rsc");
  if (isRscRequest) {
    event.respondWith(
      caches.open(RSC_CACHE).then(async (cache) => {
        try {
          const networkResponse = await fetch(request);
          if (networkResponse.ok) {
            await cache.put(url.pathname, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cachedRsc = await cache.match(url.pathname);
          if (cachedRsc) return cachedRsc;
          return new Response("Offline", {
            status: 503,
            statusText: "Offline",
          });
        }
      }),
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/models/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(url.pathname);
        if (cached) {
          return cached;
        }
        const networkResponse = await fetch(request);
        if (networkResponse.ok) {
          await cache.put(url.pathname, networkResponse.clone());
        }
        return networkResponse;
      }),
    );
    return;
  }

  if (
    request.mode === "navigate" ||
    (request.headers.get("accept") || "").includes("text/html")
  ) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        try {
          const networkResponse = await fetch(request);
          if (networkResponse.ok) {
            await cache.put(url.pathname, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cachedPage =
            (await cache.match(url.pathname)) || (await cache.match("/"));
          if (cachedPage) {
            return cachedPage;
          }
          return new Response("Offline", { status: 503 });
        }
      }),
    );
  }
});
