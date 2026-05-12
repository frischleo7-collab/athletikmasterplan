// Athletik Masterplan — Service Worker
// Offline-Cache: cached alle Ressourcen beim ersten Laden

const CACHE = 'athletik-v1';
const FONTS = [
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,300&family=JetBrains+Mono:wght@400;600&display=swap'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => {
      // Cache the main page + fonts
      return cache.addAll(['./Trainingsplan_SoSe26.html', ...FONTS]).catch(() => {
        // Font caching may fail cross-origin — that's ok
        return cache.add('./Trainingsplan_SoSe26.html');
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  // Remove old caches
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  // Network-first for the main HTML (to get updates), cache-first for fonts
  const url = e.request.url;
  const isFont = url.includes('fonts.googleapis') || url.includes('fonts.gstatic');
  const isMainPage = url.endsWith('.html') || url.endsWith('/');

  if (isFont) {
    // Cache-first for fonts
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request).then(res => {
        caches.open(CACHE).then(c => c.put(e.request, res.clone()));
        return res;
      })).catch(() => new Response('', { status: 408 }))
    );
  } else if (isMainPage) {
    // Network-first for main page, fall back to cache
    e.respondWith(
      fetch(e.request).then(res => {
        caches.open(CACHE).then(c => c.put(e.request, res.clone()));
        return res;
      }).catch(() => caches.match(e.request))
    );
  } else {
    // Cache-first for everything else
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request))
    );
  }
});
