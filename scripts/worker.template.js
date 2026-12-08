/* global CACHE, ROUTES, ASSETS, INTEGRITY */
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await cache.addAll([...ROUTES,...ASSETS].map(url => new Request(url,{credentials:"omit",cache:"reload",redirect:"error",integrity:INTEGRITY[url] ?? ""})));
    } catch (error) { await caches.delete(CACHE); throw error; }
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("trialguard-shell-") && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const r=event.request, url=new URL(r.url);
  if (r.method!=="GET" || url.origin!==self.location.origin || url.search || r.headers.has("authorization") || r.headers.has("rsc")) return;
  if (!ASSETS.includes(url.pathname) && !(r.mode==="navigate" && ROUTES.includes(url.pathname))) return;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.pathname)) || fetch(r)));
});
