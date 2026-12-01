const cachePrefix = 'hspt:' + self.registration.scope + ':';
const cacheName = cachePrefix + '4.0.33';
const assets = [
  './', './index.html', './data.js', './expansion.js', './math-tutor.js',
  './math-revisions.js', './reading.js', './reading-revisions.js', './editorial.js',
  './full-exam.js', './reports.js', './v3.js', './adaptive.js', './cloud.js',
  './strategies.js', './manifest.json', './icon.png', './icon512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
    .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') return fetch(request).catch(() => cache.match('./index.html'));
    return fetch(request);
  }));
});
