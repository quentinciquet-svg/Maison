// La clé des fichiers, gardée par le navigateur sans qu'aucun code puisse la relire en clair.
globalThis.Garde = (() => {
const base = () => new Promise((ok, non) => { const r = indexedDB.open('globall-acces', 1); r.onupgradeneeded = () => r.result.createObjectStore('acces'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
async function faire(mode, f) {
  const b = await base();
  try { return await new Promise((ok, non) => { const t = b.transaction('acces', mode), r = f(t.objectStore('acces')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => non(t.error); }); } finally { b.close(); }
}
const garde = () => faire('readonly', (s) => s.get('cle'));
const garder = (v) => faire('readwrite', (s) => s.put(v, 'cle'));
const oublier = () => faire('readwrite', (s) => s.delete('cle'));
return { garde, garder, oublier };
})();
