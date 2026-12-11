/*
  Self-retiring service worker for this origin.

  An older app that used to live on this domain installed a Workbox service
  worker at /sw.js with a NavigationRoute that served its own cached
  index.html for every navigation. Browsers that visited back then kept
  getting the old app until a hard reload.

  This file replaces that worker: on activation it deletes every cache,
  unregisters itself and reloads open tabs so the current site loads from
  the network. The hub never registers it.
*/

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch {
        /* cache storage unavailable */
      }

      try {
        await self.registration.unregister();
      } catch {
        /* already unregistered */
      }

      try {
        const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        for (const client of clients) {
          try {
            await client.navigate(client.url);
          } catch {
            /* tab may already be closing */
          }
        }
      } catch {
        /* no clients to reload */
      }
    })(),
  );
});

self.addEventListener("fetch", () => {
  /* never intercept requests */
});
