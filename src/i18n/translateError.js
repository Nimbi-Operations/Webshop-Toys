import { TALEN, normaliseerTaal, taalKeten } from './talen.js';

// Translates Dutch server messages (API errors) into the visitor's language. Exact match, or a pattern
// with {0}, {1} for messages with a variable part. One list per language (talen.js: fouten), loaded on
// demand via laadFoutmeldingen(); English is the fallback for every non-Dutch language. Never throws.
const LIJSTEN = {};
const bezig = {};
export function laadFoutmeldingen(taal) {
  const code = normaliseerTaal(taal);
  if (!code || code === 'nl') return Promise.resolve();
  const leden = [...new Set([...taalKeten(code), 'en'])].filter((c) => TALEN[c]?.fouten && !LIJSTEN[c]);
  return Promise.all(leden.map((c) => {
    if (!bezig[c]) {
      bezig[c] = TALEN[c].fouten().then((m) => { LIJSTEN[c] = m.default || m; }).catch(() => { delete bezig[c]; });
    }
    return bezig[c];
  })).then(() => undefined);
}

const patronenCache = new Map();
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function zoekPatroon(tekst, lijst) {
  if (!patronenCache.has(lijst)) {
    patronenCache.set(lijst, Object.entries(lijst).filter(([k]) => /\{\d\}/.test(k)).map(([k, v]) => ({
      re: new RegExp(`^${k.split(/\{\d\}/).map(esc).join('(.+?)')}$`), volgorde: [...k.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1])), doel: v,
    })));
  }
  for (const p of patronenCache.get(lijst)) {
    const m = p.re.exec(tekst);
    if (m) { const w = []; p.volgorde.forEach((n, i) => { w[n] = m[i + 1]; }); return p.doel.replace(/\{(\d)\}/g, (_, n) => w[Number(n)] ?? ''); }
  }
  return null;
}

export function translateError(msg, lang) {
  if (!msg || typeof msg !== 'string') return msg;
  let l = lang;
  if (!l) { try { l = localStorage.getItem('nimbi_language') || 'nl'; } catch { l = 'nl'; } }
  if (l === 'nl') return msg;
  const t = msg.trim();
  try {
    // Eerst de eigen taal en haar keten (zonder Engels), dan Engels zoals altijd.
    for (const c of taalKeten(normaliseerTaal(l))) {
      const lijst = c !== 'en' && LIJSTEN[c];
      if (lijst) { const v = lijst[t] || zoekPatroon(t, lijst); if (v) return v; }
    }
    const en = LIJSTEN.en;
    return (en && (en[t] || zoekPatroon(t, en))) || msg;
  } catch { return msg; }
}
