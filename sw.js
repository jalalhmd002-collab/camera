/* Service Worker — كاميرا رصد الحركة الذكية (معرّف مستقل + نظام التحديث التلقائي) */
const APP_ID = 'smart-motion-cam-hazem-2026';
const APP_VERSION = 'v1.0.3';
const CACHE_NAME = `${APP_ID}-${APP_VERSION}`;

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './css/style.css?v=1.0.3',
  './js/ui.js?v=1.0.3',
  './js/zone.js?v=1.0.3',
  './js/telegram.js?v=1.0.3',
  './js/gallery.js?v=1.0.3',
  './js/camera.js?v=1.0.3',
  './js/pwa.js?v=1.0.3',
  './assets/icons/favicon-16x16.png',
  './assets/icons/favicon-32x32.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192x192.png',
  './assets/icons/icon-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(`${APP_ID}-`) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // لا نخزّن طلبات Telegram API أو المصادر الخارجية الديناميكية
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
