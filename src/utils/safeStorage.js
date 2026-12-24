// Veilige localStorage-toegang met in-memory fallback.
//
// In een cross-site iframe met geblokkeerde third-party storage (Safari-privé,
// Chrome met "cookies van derden blokkeren", incognito) gooit ELKE toegang tot
// window.localStorage een SecurityError, ook een simpele read. Eén onbeveiligde
// module-scope read (bv. i18n-taalvoorkeur) maakte dan de hele bundle dood:
// leeg #root in de boekings-embed op klant-sites. Alle boot-pad-reads lopen
// daarom via deze helper; de fallback onthoudt waarden voor de duur van de tab.
const mem = new Map();

export function lsGet(key) {
  try { return window.localStorage.getItem(key); }
  catch { return mem.has(key) ? mem.get(key) : null; }
}

export function lsSet(key, value) {
  try { window.localStorage.setItem(key, value); }
  catch { mem.set(key, String(value)); }
}

export function lsRemove(key) {
  try { window.localStorage.removeItem(key); }
  catch { mem.delete(key); }
}
