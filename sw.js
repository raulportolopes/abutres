// Service worker: deixa carteirinha, ficha médica e o app abrindo sem internet.
// Ao publicar mudanças, troque o nome em CACHE.
const CACHE = 'abutres-v11';
const SHELL = ['./icons/icon-192.png', './icons/icon-512.png', './icons/apple-180.png', './', './index.html', './manifest.json', './logo.png', './logo-t.png', './css/app.css', './js/intro.js', './js/logos.js', './js/dados.js', './js/app.js', './js/admin.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.includes('nominatim') || url.hostname.includes('supabase')) return;
  // Rede primeiro para o próprio app (pega a versão nova); cache primeiro para fontes de fora.
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  })));
});
