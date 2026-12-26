// Stijl High-end (layout 'pro'): pure hulpjes voor productkaarten, de grote productcarrousel, de categoriekop en
// het groeperen van homepage-secties. Geen API-verzoeken, geen DOM: los te testen (ProSections.test.jsx).
// ShopLook: de huisstijl en winkelinfo voor diep in de boom (productkaart, productpagina, catalogus), zonder ze
// door elke component heen te geven. money: prijs in de gekozen valuta (ShopPage).

import { createContext } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { shopLocale, tShop } from './shopTexts'; // datums en losse woorden (basiskleur) in de taal van de bezoeker

const euro = (v) => (v == null || v === '' ? '' : `€ ${Number(v).toFixed(2).replace('.', ',')}`);
export const ShopLook = createContext({ theme: null, info: null, money: euro });
export const defaultMoney = euro;

/** Welke variant van de indeling geldt: 'pro'/'hero' alleen als het thema het zegt. */
export const layoutOf = (theme, key, fallback = 'standard') => theme?.layout?.[key] || fallback;

// ── Maten ────────────────────────────────────────────────────────────────────
const LETTER = ['XXXS', '3XS', 'XXS', '2XS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL'];
const num = (s) => { const m = /^(\d+(?:[.,]\d+)?)(?:\s*[½])?$/.exec(String(s).trim()); return m ? Number(m[1].replace(',', '.')) : null; };
/**
 * Korte maatreeks voor een kaart: "36–42" (cijfers), "S–XL" (letters), "One size" bij één maat zonder getal,
 * anders "5 maten". Leeg → null.
 */
export function sizeRange(sizes) {
  const list = [...new Set((Array.isArray(sizes) ? sizes : []).map((s) => String(s || '').trim()).filter(Boolean))];
  if (!list.length) return null;
  if (list.length === 1) return /^(one ?size|os|onesize|uni)$/i.test(list[0]) ? tNL("One size") : list[0];
  const nums = list.map(num);
  if (nums.every((n) => n != null)) {
    const min = Math.min(...nums); const max = Math.max(...nums);
    const show = (n) => String(n).replace('.', ',');
    return min === max ? show(min) : `${show(min)}–${show(max)}`;
  }
  const idx = list.map((s) => LETTER.indexOf(s.toUpperCase()));
  if (idx.every((i) => i >= 0)) {
    const lo = Math.min(...idx); const hi = Math.max(...idx);
    return lo === hi ? LETTER[lo] : `${LETTER[lo]}–${LETTER[hi]}`;
  }
  return tNLt`${list.length} maten`;
}

// Basiskleuren van de kleurfilter (feeds) → bolletje op de kaart.
const DOT = { zwart: '#111111', black: '#111111', wit: '#ffffff', white: '#ffffff', grijs: '#9ca3af', grey: '#9ca3af', gray: '#9ca3af', blauw: '#2b4c9b', blue: '#2b4c9b',
  rood: '#b42323', red: '#b42323', groen: '#3d7a4f', green: '#3d7a4f', geel: '#e8c547', yellow: '#e8c547', oranje: '#e07b39', orange: '#e07b39', roze: '#e9a3b8', pink: '#e9a3b8',
  paars: '#6d4c9b', purple: '#6d4c9b', bruin: '#7a5236', brown: '#7a5236', beige: '#ddcfb4', zilver: '#c0c0c0', silver: '#c0c0c0', goud: '#c9a646', gold: '#c9a646',
  navy: '#1f2a44', creme: '#f3ecdc', cream: '#f3ecdc', camel: '#b98a5a', bordeaux: '#6b1f2a' };
export const colorDot = (name) => { const k = String(name || '').toLowerCase().split(/[\s/-]+/).find((w) => DOT[w]); return k ? DOT[k] : null; };

/**
 * Kenmerken op een pro-kaart (hoogstens 2): kleuren (met bolletjes) en de maatreeks. Alleen wat de kaart echt weet.
 * [{ key, label, dots? }]
 */
export function cardChips(p) {
  const out = [];
  const colors = [...new Set((p?.colors || []).filter(Boolean))];
  if (colors.length > 1) out.push({ key: 'colors', label: tNLt`${colors.length} kleuren`, dots: colors.map(colorDot).filter(Boolean).slice(0, 4) });
  else if (colors.length === 1) out.push({ key: 'colors', label: tShop(colors[0]), dots: [colorDot(colors[0])].filter(Boolean) });
  const sizes = sizeRange(p?.sizes);
  // "Maat 38–40", maar een telling ("4 maten") zonder "Maat" ervoor: anders stond er "Maat 4 maten" (DE "Größe 4 Größen").
  const counted = sizes && sizes === tNLt`${new Set((p.sizes || []).map((s) => String(s || '').trim()).filter(Boolean)).size} maten`;
  if (sizes) out.push({ key: 'sizes', label: (p.sizes || []).length > 1 && !counted ? tNLt`Maat ${sizes}` : sizes });
  return out.slice(0, 2);
}

/** Voorraad op de kaart: 'out' (uitverkocht), 'low' (label bijna uitverkocht van de widgets) of 'in'. */
export function stockState(p) {
  if (p?.in_stock === false) return 'out';
  if ((p?.badges || []).some((b) => b?.kind === 'low_stock')) return 'low';
  return 'in';
}
export const stockLabel = (st) => ({ out: tNL("Uitverkocht"), low: tNL("Bijna uitverkocht"), in: tNL("Op voorraad") })[st];

/**
 * Hoogstens 2 labels linksboven op een pro-kaart: korting eerst (met percentage), dan Nieuw/Bestseller uit de widgets.
 * [{ kind, label }]
 */
export function cardBadges(p) {
  const out = [];
  // has_sale: alleen een andere uitvoering is afgeprijsd; dan het label zonder percentage en zonder vanprijs.
  if (p?.sale_pct || p?.has_sale || (p?.list_price && Number(p.list_price) > Number(p.price || 0))) out.push({ kind: 'sale', label: p.sale_pct ? `−${p.sale_pct}%` : tNL("Sale") });
  for (const b of p?.badges || []) {
    if (b?.kind === 'new') out.push({ kind: 'new', label: tNL("Nieuw") });
    else if (b?.kind === 'bestseller') out.push({ kind: 'bestseller', label: tNL("Bestseller") });
  }
  return out.slice(0, 2);
}

/** Productfoto uit de catalogus: http(s) of een eigen bestand; al het andere (javascript:, data:) → null. */
export const productImg = (u) => (typeof u === 'string' && /^(https?:\/\/[^\s<>"'`]+|\/api\/files\/[A-Za-z0-9/_.-]+)$/i.test(u) ? u : null);

// Verkleinde varianten van eigen bestanden: /api/files/<sleutel> heeft er een op /api/beeld/<breedte>/<sleutel>
// (webp, alleen deze vaste breedtes). ?w= op /api/files geeft bewust het
// origineel. Een adres van elders (CDN, feed, image-bucket) blijft zoals het is: daar bestaat geen kleine variant.
const BEELD_BREEDTES = [160, 320, 480, 640, 960, 1280];
const EIGEN_BESTAND = /^((?:https?:\/\/[^/?#\s]+)?)\/api\/files\/([^?#\s]+\.(?:jpe?g|png|webp|avif))$/i;
/**
 * img-attributen voor een foto in een vlak van `px` breed: src en, voor eigen bestanden, srcSet en sizes met
 * varianten tot de eerste die 3x die breedte haalt. sizes: eigen sizes-waarde (standaard `${px}px`).
 */
export function thumbImg(url, px, sizes = null) {
  const m = EIGEN_BESTAND.exec(String(url || ''));
  if (!m) return { src: url };
  const top = BEELD_BREEDTES.findIndex((w) => w >= px * 3);
  const list = top < 0 ? BEELD_BREEDTES : BEELD_BREEDTES.slice(0, top + 1);
  const at = (w) => `/api/beeld/${w}/${m[2]}`;
  // Volgorde telt: React zet attributen in deze volgorde, en WebKit begint bij een src vóór srcset/sizes/loading al met het grote beeld.
  return { sizes: sizes || `${px}px`, srcSet: list.map((w) => `${at(w)} ${w}w`).join(', '), src: at(list[Math.min(list.length - 1, 1)]) };
}
/** Tweede foto voor het wisselen bij aanwijzen (alleen als de kaart er een heeft). */
export const secondImage = (p) => (Array.isArray(p?.images) ? p.images.find((u, i) => i > 0 && productImg(u) && u !== p.image) : null) || null;

/**
 * Kenmerken naast een uitgelicht product (spotlight): eerst wat het product zelf zegt (korting, kleuren, maten,
 * beoordeling), dan de vaste regels van de winkelier; samen hoogstens 4.
 */
export function spotlightHighlights(p, fixed = []) {
  const own = [];
  if (p?.sale_pct) own.push(tNLt`Nu ${p.sale_pct}% korting`);
  const colors = (p?.colors || []).filter(Boolean);
  if (colors.length > 1) own.push(tNLt`Verkrijgbaar in ${colors.length} kleuren`);
  const sizes = sizeRange(p?.sizes);
  if (sizes && (p.sizes || []).length > 1) own.push(tNLt`Maten ${sizes}`);
  if (p?.rating?.count) own.push(tNLt`${String(Math.round(p.rating.average * 10) / 10).replace('.', ',')} van 5 sterren, ${p.rating.count} reviews`);
  const lastCat = String(p?.category || '').split('>').map((x) => x.trim()).filter(Boolean).pop();
  if (lastCat && own.length < 2) own.push(lastCat);
  const extra = (Array.isArray(fixed) ? fixed : []).filter(Boolean);
  return [...own.slice(0, Math.max(1, 4 - extra.length)), ...extra].slice(0, 4);
}

// ── Homepage: spotlight met een kolom ernaast ────────────────────────────────
export const ASIDE_TYPES = ['brand_feature', 'category_finder'];
/**
 * Secties groeperen: een spotlight met de (hoogstens 2) merk- en categorieblokken direct erna wordt één rij
 * { type: '__pro_hero', main, aside: [...] }. De rest blijft zoals hij is.
 */
export function groupHeroSections(list) {
  const out = [];
  for (let i = 0; i < (list || []).length; i += 1) {
    const s = list[i];
    if (s?.type !== 'spotlight') { out.push(s); continue; }
    const aside = [];
    while (aside.length < 2 && ASIDE_TYPES.includes(list[i + 1]?.type)) { aside.push(list[i + 1]); i += 1; }
    out.push(aside.length ? { type: '__pro_hero', id: `${s.id || 'spotlight'}-rij`, main: s, aside } : s);
  }
  return out;
}

// ── Categoriekop ─────────────────────────────────────────────────────────────
/** Merken uit de facetten van een overzicht: aantal en de toppers met aantallen. */
export function brandStats(facets, top = 4) {
  const f = (facets || []).find((x) => x?.key === 'brand');
  if (!f) return { count: 0, top: [] };
  const values = (f.values || []).filter((v) => v && v.value != null);
  const extra = Array.isArray(f.extra) ? f.extra.length : 0;
  const count = values.length + Math.max(Number(f.more) || 0, extra);
  return { count, top: [...values].sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0)).slice(0, top).map((v) => ({ value: v.value, label: v.label || v.value, count: Number(v.count) || 0 })) };
}
/** Getal met punten: 14250 → "14.250". */
export const fmtCount = (n) => Number(n || 0).toLocaleString(shopLocale());
