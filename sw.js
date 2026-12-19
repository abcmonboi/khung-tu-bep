// Service worker: lưu bộ nhớ đệm để mở được khi không có mạng (sau lần mở đầu tiên có mạng).
// HTML: ưu tiên mạng (luôn lấy bản mới nhất), mất mạng thì dùng bản đã lưu.
// Thư viện vendor: ưu tiên bộ nhớ đệm.
const CACHE = 'khung-tu-bep-v10';   // v10: tab Mặt đá, hỏi đế chỉnh chân, cấu hình lưu trong máy
const CORE = [
  './',
  './index.html',
  './khung-tu-bep-chu-L.html',
  './vendor/three.module.js',
  './vendor/addons/controls/OrbitControls.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isVendor = req.url.includes('/vendor/');
  if (isVendor) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
    })));
  } else {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(hit => hit || caches.match('./index.html'))));
  }
});
