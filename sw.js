// Keeps the app working without signal. Bump VERSION when any app file changes.
const VERSION = "pd-certs-app-v1.8";
const PDF_CACHE = "pd-cert-pdfs";
const JSQR = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png",
  "./help.html", "./help/01-first-open.jpg", "./help/02-home.jpg", "./help/03-search.jpg", "./help/04-filters.jpg",
  "./help/05-add-to-folder.jpg", "./help/06-item.jpg", "./help/07-folder.jpg", "./help/08-offline.jpg"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(FILES);
    try { await c.put(JSQR, await fetch(JSQR, { mode: "no-cors" })); } catch (err) {}
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && k !== PDF_CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (/(^|\.)(airtable\.com|airtableusercontent\.com|script\.google\.com|googleusercontent\.com)$/.test(url.hostname)) return; // always live
  if (req.mode === "navigate") {
    // Fresh page when online, saved page when not (works for any ?sn= link)
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const isHelp = /\/help\.html$/.test(url.pathname);
        const c = await caches.open(VERSION); c.put(isHelp ? "./help.html" : "./index.html", res.clone());
        return res;
      } catch (err) {
        return (await caches.match(req, { ignoreSearch: true })) || (await caches.match("./index.html")) || (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: url.origin === location.origin });
    if (hit) return hit;
    try { return await fetch(req); } catch (err) { return Response.error(); }
  })());
});
