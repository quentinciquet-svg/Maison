// Les clés, les mêmes gestes à la fabrication (Node) et à l'ouverture (navigateur). Script ordinaire : tous les navigateurs n'ouvrent pas un module dans un service worker.
globalThis.Cles = (() => {
const lettres = new TextEncoder();
const octets = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/// L'identifiant se tape sans souci de majuscule ni d'espace ; le mot de passe, tel quel.
async function deriver(identifiant, passe, sel, tours) {
  const secret = lettres.encode(JSON.stringify([identifiant.trim().toLowerCase().normalize('NFC'), passe.normalize('NFC')]));
  const base = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: tours }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/// [nom] est vérifié avec le contenu : un fichier ne peut pas en remplacer un autre.
async function fermer(cle, clair, nom) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), corps = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: lettres.encode(nom) }, cle, clair)), tout = new Uint8Array(12 + corps.length);
  tout.set(iv); tout.set(corps, 12);
  return tout;
}
const ouvrir = (cle, tout, nom) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: tout.subarray(0, 12), additionalData: lettres.encode(nom) }, cle, tout.subarray(12));
return { octets, deriver, fermer, ouvrir };
})();
