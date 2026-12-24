// Stijl Speelgoed en baby (layout 'speelgoed'):
// pure hulpjes, los te testen (speelgoedKit.test.js). Leeftijd lezen uit een kenmerk ("3-4 jaar", "0-12 maanden",
// "8+ jaar", "vanaf 3 jaar"), een label opdelen in een groot getal en een klein woord voor de leeftijdsblokken, en
// de leeftijd van een product (kaart: card.attrs, productpagina: attributes).

import { tNL, tNLt } from '../../../i18n/tNL';

/** Gebruikt het thema iets van deze stijl? Dan komt de CSS erbij (themeKit.themeCss). */
export const usesSpeelgoed = (layout = {}) => ['header', 'card_style', 'product_page', 'category_header', 'footer'].some((k) => layout?.[k] === 'speelgoed');

// Namen waaronder een feed de leeftijd meestal meegeeft (kleine letters, zonder spaties).
const AGE_KEYS = ['leeftijd', 'leeftijdscategorie', 'age', 'age_group', 'agegroup', 'alter', 'leeftijd_vanaf', 'minimum_leeftijd'];
const norm = (k) => String(k || '').toLowerCase().split(/[.:/]/).pop().trim().replace(/[\s-]+/g, '_');

/** De leeftijdswaarde uit kenmerken ({ sleutel: waarde }), of null. */
export function ageValue(attrs) {
  if (!attrs || typeof attrs !== 'object') return null;
  for (const [k, v] of Object.entries(attrs)) {
    if (AGE_KEYS.includes(norm(k)) && v != null && typeof v !== 'object' && String(v).trim()) return String(v).trim();
  }
  return null;
}
/** Sleutel van het leeftijdskenmerk in een lijst kenmerken uit /attributes ([{ key, label, values }]), of null. */
export function ageAttr(list) {
  return (Array.isArray(list) ? list : []).find((a) => AGE_KEYS.includes(norm(a?.key)) || AGE_KEYS.includes(norm(a?.label))) || null;
}

/**
 * Leeftijd lezen: { from, to, months } in jaren (maanden als breuk), to = null bij "8+" of "vanaf". null als er
 * geen getal in staat. "0-12 maanden" → { from: 0, to: 1 }, "18 maanden" → { from: 1.5, to: null }.
 */
export function parseAge(value) {
  const s = String(value || '').toLowerCase().replace(',', '.');
  const months = /maand|month|mnd|monat/.test(s);
  const k = months ? 1 / 12 : 1;
  const round = (n) => Math.round(n * 100) / 100;
  const m = s.match(/(\d+(?:\.\d+)?)\s*(?:[-\u2013]|tot|t\/m|to|bis)\s*(\d+(?:\.\d+)?)/);
  if (m) return { from: round(Number(m[1]) * k), to: round(Number(m[2]) * k), months };
  const one = s.match(/(\d+(?:\.\d+)?)/);
  if (!one) return null;
  return { from: round(Number(one[1]) * k), to: null, months };
}

/** Korte tekst voor een kaart of liniaal: "Vanaf 3 jaar", "Vanaf 6 maanden", "0 tot 12 maanden". */
export function ageText(value) {
  const a = parseAge(value);
  if (!a) return value ? String(value) : null;
  if (a.months) {
    const f = Math.round(a.from * 12);
    if (a.to != null && f === 0) return tNLt`0 tot ${Math.round(a.to * 12)} maanden`;
    return f === 0 ? tNL("Vanaf de geboorte") : tNLt`Vanaf ${f} maanden`;
  }
  return a.from === 0 ? tNL("Vanaf de geboorte") : tNLt`Vanaf ${String(a.from).replace('.', ',')} jaar`;
}

/**
 * Een label opdelen voor een groot blok: het getal of bereik groot, het woord erna klein.
 * "3-4 jaar" → { big: '3-4', small: 'jaar' }, "Tot 15 euro" → { big: '15', small: 'euro', before: 'Tot' }.
 */
export function splitLabel(label) {
  const s = String(label || '').trim();
  const m = s.match(/^(.*?)(\d+(?:[.,]\d+)?(?:\s*(?:-|tot)\s*\d+(?:[.,]\d+)?)?\+?)(.*)$/i);
  if (!m) return { before: '', big: s, small: '' };
  return { before: m[1].trim(), big: m[2].replace(/\s*tot\s*/i, '-').replace(/\s+/g, ''), small: m[3].trim() };
}

/** Schaal van de leeftijdsliniaal op de productpagina: 0 tot 12 jaar, plus een stap voor ouder. */
export const AGE_STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12];
/** Welke stappen vallen binnen de leeftijd (vanaf = alles vanaf from, met to = tot en met to). */
export function ageSteps(value) {
  const a = parseAge(value);
  if (!a) return [];
  const lo = Math.floor(a.from + 1e-9);
  const hi = a.to == null ? Infinity : Math.max(lo, Math.floor(a.to + 1e-9));
  return AGE_STEPS.filter((n) => n >= lo && n <= hi);
}

// Tinten van de leeftijdsblokken: zacht geschilderd beukenhout. Vast per positie, de winkelier stuurt de
// hoofdkleuren via het thema; deze tinten zijn licht genoeg voor tekst in de tekstkleur.
export const TINTS = ['#efe3d2', '#f4d6c6', '#d6e4d2', '#d3e2ec', '#f2e1a9', '#e4d9ea'];
export const tintAt = (i) => TINTS[((Number(i) || 0) % TINTS.length + TINTS.length) % TINTS.length];

/** Waarde van een kenmerklink uit het thema (/producten?kenmerk=leeftijd%3D3-4%20jaar) → { key, value }, anders null. */
export function kenmerkOf(link) {
  const v = link?.type === 'url' ? String(link.value || '') : '';
  const m = v.match(/[?&]kenmerk=([^&]+)/);
  if (!m) return null;
  let raw;
  try { raw = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch { return null; }
  const i = raw.indexOf('=');
  return i > 0 && raw.slice(i + 1) ? { key: raw.slice(0, i), value: raw.slice(i + 1) } : null;
}

/** Budgetten in de cadeauzoeker (euro's; null = geen grens). */
export const BUDGETS = [
  { id: 'b15', min: null, max: 15 },
  { id: 'b30', min: 15, max: 30 },
  { id: 'b60', min: 30, max: 60 },
  { id: 'b60p', min: 60, max: null },
];

/**
 * Zoekopdracht van de cadeauzoeker: { age: { key, value } | null, budget: BUDGETS-item | null, category: pad | null }
 * → adres voor /products (4 cadeaus) en voor de volledige lijst in de winkel (/producten met dezelfde filters).
 */
export function finderQuery({ age = null, budget = null, category = null } = {}, limit = 4) {
  const api = new URLSearchParams({ limit: String(limit) });
  const shop = new URLSearchParams();
  if (age?.key && age.value) { api.set('attr_key', age.key); api.set('attr_value', age.value); shop.set('kenmerk', `${age.key}=${age.value}`); }
  if (budget?.min != null) { api.set('min_price', String(budget.min)); shop.set('min', String(budget.min)); }
  if (budget?.max != null) { api.set('max_price', String(budget.max)); shop.set('max', String(budget.max)); }
  if (category) { api.set('categories', category); shop.set('categorie', category); }
  const s = shop.toString();
  return { api: `/products?${api}`, shop: `/producten${s ? `?${s}` : ''}` };
}

// Speelwaarde op de productpagina: wat het oefent, met hoeveel en hoe lang (kenmerken van het product).
const PLAY_KEYS = {
  oefent: ['oefent', 'leert', 'leerdoel', 'speelwaarde', 'ontwikkeling', 'skills'],
  spelers: ['spelers', 'aantal_spelers', 'players', 'spieler'],
  speelduur: ['speelduur', 'speeltijd', 'play_time', 'spieldauer'],
};
/** { oefent, spelers, speelduur } uit de kenmerken (alleen wat er is), of null als er niets van is. */
export function playValue(attrs) {
  if (!attrs || typeof attrs !== 'object') return null;
  const out = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || typeof v === 'object' || !String(v).trim()) continue;
    for (const [field, keys] of Object.entries(PLAY_KEYS)) if (!out[field] && keys.includes(norm(k))) out[field] = String(v).trim();
  }
  return Object.keys(out).length ? out : null;
}
/** Hoort dit kenmerk bij de speelwaarde (dan niet nog eens bij "Goed om te weten"). */
export const isPlayKey = (k) => Object.values(PLAY_KEYS).some((keys) => keys.includes(norm(k)));

/*
 * Foto's uit de eigen bestanden (/api/files/<sleutel>) hebben verkleinde webp-varianten op /api/beeld/<breedte>/<sleutel>.
 * sizedSrc: één variant; srcSetOf: de reeks voor srcset (de browser kiest zelf). Andere adressen blijven zoals ze zijn.
 * /api/beeld mag net als /api/files van een ander domein geladen worden (eigen domein van de winkel).
 */
const WIDTHS = [160, 320, 480, 640, 960, 1280, 1920];
const OWN = /^(.*?)\/api\/files\/([^?#]+)$/;
const ownFile = (url) => OWN.exec(String(url || ''));
export function sizedSrc(url, w) {
  const m = ownFile(url);
  return m ? `/api/beeld/${w}/${m[2]}` : (url || undefined);
}
export function srcSetOf(url, max = 1920) {
  if (!ownFile(url)) return undefined;
  return WIDTHS.filter((w) => w <= max).map((w) => `${sizedSrc(url, w)} ${w}w`).join(', ');
}
/** Props voor een <img>: kleine src, srcset tot max en sizes. */
export const sized = (url, sizes, max = 1920, w = 640) => ({ src: sizedSrc(url, w), srcSet: srcSetOf(url, max), sizes: ownFile(url) ? sizes : undefined });
