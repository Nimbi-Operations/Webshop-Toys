// Small runtime localizer for the storefront. The source language of all UI text is Dutch:
//   tNL("Winkelwagen")                  -> "Cart" when the visitor picked English
//   tNLt`Nog ${n} over`                 -> looks up "Nog {0} over" and fills in the values
// Dictionaries (src/i18n/phrases/<code>.json, loaded on demand by loadLanguage()) map the Dutch text to the translation and only
// contain the strings this storefront uses. A missing translation falls back to Dutch.
// The visitor's choice is stored in localStorage ('nimbi_language'); ShopPage dispatches
// 'nimbi:language-changed' when it changes.

import { TALEN, intlLocale, normaliseerTaal } from './talen.js';

export const LANGUAGE_STORAGE_KEY = 'nimbi_language';
// One chunk per language, loaded only when the visitor uses that language.
const LOADERS = {
  en: () => import('./phrases/en.json'),
  'es-419': () => import('./phrases/es-419.json'),
  de: () => import('./phrases/de.json'),
  fr: () => import('./phrases/fr.json'),
  'es-ES': () => import('./phrases/es-ES.json'),
};
const ALIAS = { es: 'es-ES' };
const MAPS = {};
const loading = {};

/** Languages offered in the language picker: see SHOP_LANGUAGES in pages/shop/front/shopTexts.js. */

const read = () => {
  try { return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'nl'; } catch { return 'nl'; }
};
let lang = read();
const setHtmlLang = () => { try { document.documentElement.lang = lang; } catch { /* no DOM */ } };
setHtmlLang();
/**
 * Loads the dictionary of a language (default: the current one). Resolves when it is ready; a failed
 * load leaves the Dutch source text in place. Fires 'nimbi:phrases-loaded' so the app can re-render.
 */
export function loadLanguage(l = lang) {
  const code = ALIAS[l] || l;
  if (!LOADERS[code] || MAPS[code]) return Promise.resolve();
  if (!loading[code]) {
    loading[code] = LOADERS[code]()
      .then((m) => { MAPS[code] = m.default || m; window.dispatchEvent(new Event('nimbi:phrases-loaded')); })
      .catch(() => { delete loading[code]; });
  }
  return loading[code];
}

if (typeof window !== 'undefined') {
  const refresh = () => { lang = read(); setHtmlLang(); loadLanguage(lang); };
  window.addEventListener('storage', (e) => { if (e.key === LANGUAGE_STORAGE_KEY) refresh(); });
  window.addEventListener('nimbi:language-changed', refresh);
}

export const currentLanguage = () => lang;

// {0#one|many}: singular/plural on the number in value 0.
const PLURAL = /\{(\d+)#([^{}|]*)\|([^{}]*)\}/g;
const isOne = (v) => Number(String(v ?? '').replace(/[^\d.,-]/g, '').replace(',', '.')) === 1;
const fill = (tpl, values) => tpl
  .replace(PLURAL, (m, i, one, many) => (Number(i) < values.length ? (isOne(values[i]) ? one : many) : m))
  .replace(/\{(\d+)\}/g, (m, i) => (values[Number(i)] !== undefined ? String(values[Number(i)]) : m));

export function tNL(s) {
  if (typeof s !== 'string' || s === '' || lang === 'nl') return s;
  const map = MAPS[ALIAS[lang] || lang];
  if (!map) return s;
  const hit = map[s];
  if (hit) return hit;
  const trimmed = s.trim();
  if (trimmed !== s && map[trimmed]) return s.replace(trimmed, map[trimmed]);
  return s;
}

export function tNLt(strings, ...values) {
  let key = '';
  let natural = '';
  for (let i = 0; i < strings.length; i++) {
    key += strings[i]; natural += strings[i];
    if (i < values.length) { key += `{${i}}`; natural += values[i]; }
  }
  if (lang === 'nl') return natural;
  const map = MAPS[ALIAS[lang] || lang];
  const tpl = map?.[key] || map?.[key.trim()];
  return tpl ? fill(tpl, values) : natural;
}

export default tNL;

/** Intl locale for dates in the given language (default: the visitor's language); Dutch for unknown languages. */
export function datumLocale(taal = lang) {
  const code = normaliseerTaal(taal);
  return code && TALEN[code] ? intlLocale(code) : 'nl-NL';
}
