/* Hub de Provedores — service worker (rede primeiro, cache quando offline) */
const CACHE = "hub-v2";
const ESSENCIAIS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/lavanda-minimal/lavanda.css",
  "./assets/lavanda-minimal/tokens.css",
  "./assets/lavanda-minimal/dm-sans.woff2",
  "./assets/lavanda-minimal/roboto-flex.woff2",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ESSENCIAIS.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {});
      }
      return res;
    } catch (erro) {
      const salvo = await caches.match(req);
      if (salvo) return salvo;
      if (req.mode === "navigate") {
        const pagina = (await caches.match("./index.html")) || (await caches.match("./"));
        if (pagina) return pagina;
      }
      return new Response("Sem conexão", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  })());
});
