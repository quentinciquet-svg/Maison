// Ouvre le site : l'identifiant et le mot de passe fabriquent une clé dans ce navigateur, qui en ouvre une autre, celle des fichiers.
// Rien de ce qui est tapé ne part ni ne se garde. Seule la clé des fichiers reste sur l'appareil, sans pouvoir en être extraite.
const { deriver, ouvrir, octets } = Cles, { garder, garde } = Garde;

const $ = (id) => document.getElementById(id), dire = (t) => { $('message').textContent = t; };
const ailleurs = "Ce navigateur ne peut pas ouvrir ce site. Essayez dans une fenêtre normale (pas privée) de Chrome, Safari, Edge ou Firefox.";

async function entrer() {
  if (!('serviceWorker' in navigator) || !crypto.subtle || !window.DecompressionStream) return dire(ailleurs);
  dire('Un instant…');
  let c;
  try { c = await (await fetch('cle.json', { cache: 'no-store' })).json(); } catch { return dire("Le site ne répond pas. Vérifiez votre connexion, puis réessayez."); }
  let tout;
  try {
    tout = JSON.parse(new TextDecoder().decode(await ouvrir(await deriver($('identifiant').value, $('passe').value, octets(c.sel), c.tours), octets(c.cle), 'cle')));
  } catch { $('passe').select(); return dire('Identifiant ou mot de passe incorrect.'); }
  try {
    const cle = await crypto.subtle.importKey('raw', octets(tout.cle), 'AES-GCM', false, ['decrypt']);
    await garder({ version: c.version, cle, plan: tout.plan });
    await navigator.serviceWorker.register('sw.js');
    const actif = (await navigator.serviceWorker.ready).active;
    if (actif.state !== 'activated') await new Promise((ok) => actif.addEventListener('statechange', () => actif.state === 'activated' && ok()));
    await new Promise((ok) => { const v = new MessageChannel(); v.port1.onmessage = ok; actif.postMessage('relire', [v.port2]); });
  } catch (e) { console.warn(e); return dire(ailleurs); }
  dire('Ouverture…'); location.replace('./');
}

$('montrer').onchange = () => { $('passe').type = $('montrer').checked ? 'text' : 'password'; };
$('entree').onsubmit = async (e) => { e.preventDefault(); $('entrer').disabled = true; await entrer().finally(() => { $('entrer').disabled = false; }); };

// Déjà ouvert sur cet appareil, mais la page a été rechargée en force : on repasse par le gardien, une fois.
(async () => {
  const pret = navigator.serviceWorker && !navigator.serviceWorker.controller && !sessionStorage.repasse && await garde().catch(() => null) && await navigator.serviceWorker.getRegistration();
  if (!pret) return void delete sessionStorage.repasse;
  sessionStorage.repasse = 1; location.replace('./');
})();
