// Saves a copy of the site on the phone so it opens with no wifi.
const CACHE = "site-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(saveSite());
  self.skipWaiting();
});

// The built file names change every release (index-a1b2c3.js), so read them out of the page.
async function saveSite() {
  const page = await (await fetch("/")).text();
  const files = page.match(/\/assets\/[^"]+/g) ?? [];
  const cache = await caches.open(CACHE);
  await cache.addAll(["/", ...files]);
}

// Network first, so people get the newest version. The saved copy is only for when that fails.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return response;
      })
      // ignoreVary: the saved copy was fetched by this script, not the page, so its headers differ
      // a little. Without this the browser calls it a different file and the app opens blank.
      .catch(async () => (await caches.match(request, { ignoreVary: true })) ?? Response.error()),
  );
});
