// Mémo : garde l'appli disponible hors connexion (les sets eux-mêmes sont dans le navigateur).
const CACHE = 'memo-v263';
// Images des cartes hébergées ailleurs (Cram, Wikimédia) : gardées pour l'usage hors connexion quand le site le permet.
const IMG_CACHE = 'memo-img-v1';
const IMG_HOST = /^(assets\.cram\.com|thumb\.wikimedia\.org|upload\.wikimedia\.org)$/;
const noCors = new Set();
const FILES = ['languis/vocab-art.json', 'bubbles.js', './', 'index.html', 'ourodoris-fond.webp', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'supabase.js', 'app.html', 'fourth-wing.webp', 'wikipedis-es.svg', 'wikipedis-en.svg', 'artis-es.svg', 'artis-en.svg', 'carte-liens.js', 'cookis.html', 'wikipedis/', 'wikipedis/reponses.js', 'wikipedis/photos.js', 'wikipedis/etapes.js', 'wikipedis/oeuvres.js', 'wikipedis/philosophie.js', 'wikipedis/films.js', 'wikipedis/fictifs.js', 'wikipedis/liens.js', 'wikipedis/personnes.js', 'wikipedis/portraits.js', 'wikipedis/dates.js', 'wikipedis/inventions.js', 'wikipedis/empires.js', 'wikipedis/animaux.js', 'polatouche.js', 'wikipedis/plantes.js', 'wikipedis/plats.js', 'wikipedis/coutumes.js', 'wikipedis/lieux.js', 'wikipedis/prix.js', 'wikipedis/musiciens.js', 'wikipedis/bios.js', 'wiki-sets.js', 'wikipedis/flashcards.js', 'wikipedis/notes.js', 'wikipedis/questions-regles.js', 'wikipedis/questions.js', 'wikipedis/langue.js', 'wikipedis/carte.js', 'wikipedis/polices/eb-garamond.woff2', 'geographis/', 'geographis/donnees.js', 'geographis/philosophie.js', 'geographis/fictifs.js', 'geographis/carte.js','geographis/jeu.js','geographis/regimes.json','geographis/questions-fr.json', 'geographis/camps-fr.json', 'geographis/textes-en.js', 'geographis/textes-es.js', 'geographis/empires.json', 'geographis/reperes.json', 'geographis/epoque-prehistoire.json', 'geographis/epoque-antiquite.json', 'geographis/epoque-moyen-age.json', 'geographis/epoque-temps-modernes.json', 'geographis/epoque-epoque-contemporaine.json', 'geographis/fond.json', 'geographis/fond-fin.json', 'databasis/', 'memoris/', 'languis/', 'artis/', 'cookis/', 'ourodoris/'];
for (const app of ['memoris', 'languis', 'artis', 'cookis', 'wikipedis', 'geographis', 'databasis']) {
  FILES.push(app+'.svg', app+'.webmanifest', app+'-192.png', app+'-512.png', app+'-180.png', app+'-maskable-512.png');
}
FILES.push('icon-180.png');
for (const name of ["nietzsche","taleb","marc-aurele","seneque","schopenhauer","camus","jung","epictete","machiavel","kierkegaard"]) {
  FILES.push('wikipedis/portraits/'+name+'.webp');
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^memo-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (r.destination === 'image' && IMG_HOST.test(url.hostname)) { e.respondWith(cardImage(r, url.hostname)); return; }
  // Les visuels locaux sont conservés à la première consultation.
  if(url.origin===location.origin && r.destination==='image' && url.pathname.includes('/artis/images/')){
    e.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(r))||networkFirst(r,r)).catch(()=>fetch(r)));
    return;
  }
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  // Un seul document pour les trois applications, même sans réseau.
  // Les paramètres de connexion et les sondes de version ne sont jamais mis en cache.
  if (!fonts && url.origin === location.origin && !url.href.startsWith(self.registration.scope)) return;
  if (!fonts && url.search && r.mode !== 'navigate') return;
  const key = r.mode === 'navigate' ? url.origin + url.pathname : r;
  e.respondWith(networkFirst(r, key));
});
async function networkFirst(request, key) {
  const cache = await caches.open(CACHE).catch(() => null);
  let response;
  try {
    response = await fetch(request, {cache: 'no-cache'});
  } catch (error) {
    return (cache && await cache.match(key)) || Response.error();
  }
  if (cache && (response.ok || response.type === 'opaque') && !response.redirected) {
    await cache.put(key, response.clone()).catch(() => {});
  }
  return response;
}

async function cardImage(r, host) {
  let c = null;
  try { c = await caches.open(IMG_CACHE); const hit = await c.match(r.url); if (hit) return hit; } catch (x) {}
  if (!noCors.has(host)) {
    try {
      const res = await fetch(r.url, {mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer'});
      if (res.ok) { if (c) c.put(r.url, res.clone()).then(() => trim(c)).catch(() => {}); return res; }
    } catch (x) { noCors.add(host); }
  }
  return fetch(r);
}
async function trim(c) {
  if (Math.random() > 0.05) return;
  const ks = await c.keys();
  if (ks.length > 4000) for (const k of ks.slice(0, ks.length - 3500)) await c.delete(k);
}
