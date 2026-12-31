const prefix = `repbook2:${self.registration.scope}:`;
// Change this version whenever you publish changed application files.
const cacheName = prefix + 'v1';
const files = [
  './index.html', './styles.css', './app.js', './model.js', './storage.js', './views.js',
  './catalog.js', './progress.js', './assets/hero.webp', './assets/gear.webp',
  './assets/barlowcondensed.ttf', './assets/spacegrotesk.ttf',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable.png', './icons/apple-touch-icon.png'
];
const shellUrl = new URL('./index.html', self.registration.scope).href;
const assetUrls = new Set(files.map(file => new URL(file, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(file => new Request(new URL(file, self.registration.scope), { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const directory = new URL(self.registration.scope);
  const isShell = event.request.mode === 'navigate' &&
    url.origin === directory.origin &&
    [directory.pathname, new URL(shellUrl).pathname].includes(url.pathname);
  if (!isShell && !assetUrls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(isShell ? shellUrl : event.request) ?? fetch(event.request);
  })());
});
