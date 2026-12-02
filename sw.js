/* Felipecards: guarda o app no aparelho para abrir sem internet.
   Página: tenta a rede primeiro (para receber atualizações) e, sem conexão, usa a cópia guardada.
   Código do Firebase e fontes: usa a cópia guardada e atualiza em segundo plano.
   Dados (Firestore e login) não passam por aqui: o próprio Firebase guarda a cópia offline. */
var CACHE = 'felipecards-v1';
var FB = 'https://cdnjs.cloudflare.com/ajax/libs/firebase/10.13.2/';
var PRE = ['./', './index.html', FB + 'firebase-app-compat.min.js', FB + 'firebase-auth-compat.min.js', FB + 'firebase-firestore-compat.min.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(PRE.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function isStatic(url) {
  return url.indexOf(FB) === 0 || url.indexOf('https://cdn.jsdelivr.net/npm/firebase@') === 0 ||
    url.indexOf('https://fonts.googleapis.com/') === 0 || url.indexOf('https://fonts.gstatic.com/') === 0;
}
self.addEventListener('fetch', function (e) {
  var req = e.request, url = req.url;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate' || (url.indexOf(self.location.origin) === 0 && /\/(index\.html)?(\?.*)?$/.test(url))) {
    e.respondWith(fetch(req).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', cp); }); }
      return r;
    }).catch(function () {
      return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
    }));
    return;
  }
  if (isStatic(url)) {
    e.respondWith(caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); } return r; }).catch(function () { return hit; });
      return hit || net;
    }));
  }
});
