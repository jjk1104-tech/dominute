// Do.minute plan 오프라인용 서비스 워커
// 화면(html)은 인터넷이 되면 항상 새로 받아오고(업데이트 바로 반영), 안 되면 저장해 둔 걸 보여줘요.
// 글꼴·그림·영상·스크립트는 한 번 받으면 저장해 두고 다시 써요.
const CACHE = 'dominute-v6';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.headers.get('range')) return; // 영상 부분 요청은 그대로 통과
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('/dominute/', c)); return r; })
      .catch(() => caches.match('/dominute/')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok && r.type === 'basic') { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
    return r;
  })));
});
