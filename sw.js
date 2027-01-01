// Service worker: lưu bộ nhớ đệm để mở được khi không có mạng (sau lần mở đầu tiên có mạng).
// HTML: ưu tiên mạng (luôn lấy bản mới nhất), mất mạng thì dùng bản đã lưu.
// Thư viện vendor: ưu tiên bộ nhớ đệm.
const CACHE = 'khung-tu-bep-v58';   // v58: số đo thật tường chéo, ống nước, ổ điện; chân cao su; lợi đá trước 60
const CORE = [
  './',
  './index.html',
  './khung-tu-bep-chu-L.html',
  './404.html',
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
  if (req.mode === 'navigate' && /\/(khung|mat-da|canh|day-du)\/?$/.test(new URL(req.url).pathname)) {   // đường dẫn tab → trang chính
    e.respondWith(fetch('./index.html').then(res => { if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); } return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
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
