// Le gardien : il déchiffre chaque fichier au moment où la page le demande. Sans clé, il laisse passer la page de connexion et rien d'autre.
importScripts('cles.js', 'garde.js');
const { ouvrir } = Cles, { garde, oublier } = Garde;

const publics = new Set(['entree.js', 'cles.js', 'garde.js', 'sw.js', 'cle.json']), racine = new URL(self.registration.scope).pathname;
let acces = null; // { cle, version, plan: chemin → [identifiant, type] }

async function relire() {
  acces = null;
  const g = await garde(); if (!g) return null;
  const plan = JSON.parse(new TextDecoder().decode(await clair(g, g.plan)));
  return acces = { ...g, plan };
}
async function clair({ cle, version }, id) {
  const boite = await caches.open(`globall-${version}`), url = `${racine}d/${id}`;
  let r = await boite.match(url);
  if (!r) { r = await fetch(url); if (!r.ok) throw new Error(`d/${id} : ${r.status}`); await boite.put(url, r.clone()).catch(() => { }); }
  const corps = await ouvrir(cle, new Uint8Array(await r.arrayBuffer()), id);
  return new Response(new Blob([corps]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function effacer() { acces = null; await oublier(); for (const n of await caches.keys()) if (n.startsWith('globall-')) await caches.delete(n); }

/// Le site a changé de mot de passe, ou n'est plus là : la clé gardée ne sert plus.
async function perimee(version) {
  try { const r = await fetch(`${racine}cle.json`, { cache: 'no-store' }); return r.ok ? (await r.json()).version !== version : r.status === 404 || r.status === 410; } catch { return false; }
}

async function repondre(demande, chemin) {
  const page = demande.mode === 'navigate' && chemin === 'index.html', a = acces ?? await relire().catch(() => null);
  if (!a || page && await perimee(a.version)) { if (a) await effacer(); return fetch(demande); }
  const f = a.plan[chemin]; if (!f) return new Response('', { status: 404 });
  return new Response(await clair(a, f[0]), { headers: { 'content-type': f[1], 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => e.waitUntil((e.data === 'oublier' ? effacer() : relire()).finally(() => (e.ports[0] ?? e.source).postMessage('fait'))));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(racine)) return;
  const chemin = decodeURIComponent(u.pathname.slice(racine.length)) || 'index.html';
  if (!publics.has(chemin) && !chemin.startsWith('d/')) e.respondWith(repondre(e.request, chemin));
});
