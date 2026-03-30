// Service Worker – Ordonnance Direct
// Provides offline caching for core assets

const CACHE_NAME = 'ordodirect-v2';
const STATIC_ASSETS = [
  '/',
  '/css/styles.css',
  '/js/api.js',
  '/js/utils.js',
  '/js/app.js',
  '/js/patient.js',
  '/js/pharmacist.js',
  '/js/delivery.js',
  '/js/admin.js',
];

// Install: cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: network first for API, cache first for static
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API calls: network only (no cache)
  if (url.pathname.startsWith('/api/')) {
    return; // let it fall through to network
  }

  // Static assets: cache first, fallback to network
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Cache successful responses for static files
        if (response.ok && !url.pathname.startsWith('/uploads/')) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Return index.html for navigation requests when offline
        if (event.request.mode === 'navigate') {
          return caches.match('/');
        }
      });
    })
  );
});
