// Zorgt dat de app ook zonder internet opent.
// Met internet krijg je steeds de nieuwste versie. Lukt dat niet binnen 3 seconden, dan opent de bewaarde versie.
const DOOS = 'triathlonplanner-1';
const BESTANDEN = ['./', 'manifest.webmanifest', 'fonts/figtree.woff2', 'fonts/literata.woff2', 'icons/icoon-180.png', 'icons/icoon-192.png', 'icons/icoon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(DOOS).then(c => c.addAll(BESTANDEN.map(b => new Request(b, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('triathlonplanner-') && k !== DOOS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, basis = self.registration.scope, u = r.url.split(/[?#]/)[0];
  if (r.method !== 'GET' || !u.startsWith(basis)) return;
  const pagina = u === basis || u === basis + 'index.html';
  if (!pagina && !BESTANDEN.includes(u.slice(basis.length))) return;
  const sleutel = pagina ? basis : u;
  const net = fetch(pagina ? new Request(basis, { cache: 'no-cache' }) : r).then(async a => {
    if (a.ok && !a.redirected) await (await caches.open(DOOS)).put(sleutel, a.clone());
    return a;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const oud = await caches.match(sleutel, { cacheName: DOOS });
    if (!oud) return net;
    if (!pagina) return oud;
    const wacht = new Promise(ok => setTimeout(ok, 3000, oud));
    return Promise.race([net.then(a => a.ok ? a : oud).catch(() => oud), wacht]);
  })());
});
