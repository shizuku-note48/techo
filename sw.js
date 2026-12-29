// 電波がなくても手帳を開けるようにする部品。
// 手帳の画面だけを端末に置いておく（書いた記録はここでは扱わない）。
const CACHE = 'techo-cache-12';
const FILES = ['./index.html', './manifest.webmanifest', './icon-180.png?v=6', './icon-192.png?v=6', './icon-512.png?v=6'];
const PDF = ['./pdf.min.js', './pdf.worker.min.js']; // PDFを読む部品。無くても手帳は開ける

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))
      .then(() => Promise.all(PDF.map(f => c.add(f).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('techo-cache-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 端末にある画面をすぐ出し、電波があれば裏で新しい版を取っておく（次に開いたとき反映）
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './index.html' : e.request.url;
  const fresh = caches.open(CACHE).then(async c => {
    const r = await fetch(key, {cache: 'no-cache'});
    if (r.ok) await c.put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fresh));
});
