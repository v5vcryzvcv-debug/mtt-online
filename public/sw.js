const CACHE_NAME = "mtt-online-v17";
const CORE = [
  "./", "./styles.css", "./data.js", "./app.js", "./manifest.webmanifest",
  "./fonts/archivo-latin.woff2", "./fonts/archivo-latin-ext.woff2",
  "./icons/icon-192.png", "./icons/apple-touch-icon.png", "./icons/cevik-logo-transparent.png",
  "./images/login-hero.webp"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function store(req, res) {
  if (res && res.ok && res.type === "basic") {
    const copy = res.clone();
    caches.open(CACHE_NAME).then(c => c.put(req, copy));
  }
  return res;
}

self.addEventListener("fetch", event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  // Şəkil və şriftlər keşdən, səhifə və kod isə əvvəl şəbəkədən: yeniliklər dərhal görünür.
  if (/\/(images|icons|fonts)\//.test(url.pathname)) {
    event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => store(req, res))));
    return;
  }
  event.respondWith(fetch(req).then(res => store(req, res)).catch(async () =>
    (await caches.match(req)) || (req.mode === "navigate" ? caches.match("./") : Response.error())));
});
