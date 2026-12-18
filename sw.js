// Mémo : garde l'appli disponible hors connexion (les sets eux-mêmes sont dans le navigateur).
const CACHE = 'memo-v7';
// Images des cartes hébergées ailleurs (Cram, Wikimédia) : gardées pour l'usage hors connexion quand le site le permet.
const IMG_CACHE = 'memo-img-v1';
const IMG_HOST = /^(assets\.cram\.com|thumb\.wikimedia\.org|upload\.wikimedia\.org)$/;
const noCors = new Set();
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'supabase.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== IMG_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (r.destination === 'image' && IMG_HOST.test(url.hostname)) { e.respondWith(cardImage(r, url.hostname)); return; }
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  // Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
  e.respondWith(
    fetch(url.origin === location.origin ? r.url : r, url.origin === location.origin ? {cache: 'no-cache', credentials: 'same-origin'} : undefined).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});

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
