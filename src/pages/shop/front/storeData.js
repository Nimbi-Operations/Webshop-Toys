// Gegevens voor de warenhuissecties (categorie- en merktegels, campagneblok, productrij, blog, footerkolommen),
// alleen via de bestaande Storefront-API (/products, /facets, /categories, /collections, /widgets/list, /pages,
// /cms/brands). Eén keer per paginalading per vraag (cache per winkel), daarnaast de HTTP-cache van de API.
// Zonder geüpload beeld kiest een tegel automatisch een productfoto uit die categorie of van dat merk.

import { useEffect, useState } from 'react';
import { safeImg } from './themeKit';
import { tShop } from './shopTexts';

const enc = encodeURIComponent;
const caches = new WeakMap();
function cacheOf(api) { let c = caches.get(api); if (!c) { c = new Map(); caches.set(api, c); } return c; }
/** Eén keer laden per sleutel; bij een fout niets onthouden (volgende keer opnieuw) en null. */
export function loadOnce(api, key, load) {
  const c = cacheOf(api);
  if (!c.has(key)) {
    const entry = { done: false, value: null, promise: null };
    entry.promise = Promise.resolve().then(load).then((v) => { entry.done = true; entry.value = v; return v; }).catch(() => { c.delete(key); return null; });
    c.set(key, entry);
  }
  return c.get(key).promise;
}
/** Kwam het antwoord al met de pagina mee, dan staat het er bij de eerste weergave (api.begin: ShopPage, useApi). */
function vooraf(api, key, path) {
  const c = cacheOf(api);
  if (c.has(key) || !api.begin) return;
  const value = api.begin(path);
  if (value) c.set(key, { done: true, value, promise: Promise.resolve(value) });
}
/** [waarde, klaar]; key = null: niets laden. */
export function useLoad(api, key, load) {
  const peek = () => { const e = key ? cacheOf(api).get(key) : null; return e?.done ? e.value : undefined; };
  const [state, setState] = useState(() => ({ key, value: peek() }));
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    loadOnce(api, key, load).then((v) => { if (alive) setState((s) => (s.key === key && s.value === v ? s : { key, value: v })); });
    return () => { alive = false; };
  }, [api, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? [state.value, state.value !== undefined] : [peek(), false];
}

// ── Producten uit een bron ───────────────────────────────────────────────────
/** API-pad voor { type, value } (zie backend theme.js PRODUCT_SOURCES). */
export function sourceUrl(src, limit = 12) {
  if (!src?.type) return null;
  const v = String(src.value || '');
  switch (src.type) {
    case 'list': return `/widgets/list/${enc(v || 'new')}?limit=${limit}`;
    case 'collection': return v ? `/collections/${enc(v)}?limit=${limit}` : null;
    case 'category': return v ? `/products?limit=${limit}&categories=${enc(v)}` : null;
    case 'search': return v ? `/products?limit=${limit}&search=${enc(v)}` : null;
    case 'brand': return v ? `/products?limit=${limit}&brands=${enc(v)}` : null;
    default: return null;
  }
}
/** "Shop alles"-link bij een bron (zelfde als de backend sourceLink). */
export function sourceLink(src) {
  if (!src) return { type: 'all' };
  switch (src.type) {
    case 'category': return { type: 'category', value: src.value };
    case 'collection': return { type: 'collection', value: src.value };
    case 'search': return { type: 'search', value: src.value };
    case 'brand': return { type: 'url', value: `/?merk=${enc(src.value)}` };
    case 'list': return src.value === 'sale' ? { type: 'url', value: '/producten?sale=1' } : src.value === 'new' ? { type: 'url', value: '/producten?sort=newest' } : { type: 'all' };
    default: return { type: 'all' };
  }
}
/** Producten van een bron (lijst); bij een fout een lege lijst. */
export function useSourceProducts(api, src, limit = 12) {
  const url = sourceUrl(src, limit);
  if (url) vooraf(api, `p|${url}`, url);
  const [d, ready] = useLoad(api, url ? `p|${url}` : null, () => api(url));
  return [Array.isArray(d?.products) ? d.products : [], ready || !url];
}
/** Eerste bruikbare productfoto (https of eigen bestand), of null. */
export const firstImage = (products, skip = 0) => (products || []).map((p) => safeImg(p?.image)).filter(Boolean)[skip] || null;
/** Een link (thema) → bron om een productfoto bij te zoeken: categorie, collectie of zoekopdracht. */
export function linkSource(link) {
  if (!link?.value) return null;
  if (link.type === 'category') return { type: 'category', value: link.value };
  if (link.type === 'collection') return { type: 'collection', value: link.value };
  if (link.type === 'search') return { type: 'search', value: link.value };
  const merk = link.type === 'url' && /^\/\?merk=([^&]+)$/.exec(link.value);
  if (merk) { try { return { type: 'brand', value: decodeURIComponent(merk[1]) }; } catch { return null; } }
  return null;
}
/** Automatische productfoto bij een bron (6 producten ophalen, eerste met beeld). */
export function useAutoImage(api, src, enabled = true) {
  const [products] = useSourceProducts(api, enabled ? src : null, 6);
  return firstImage(products);
}

// ── Merken, categorieën, blog ────────────────────────────────────────────────
/** Merken met de meeste producten (uit /facets). */
export function useTopBrands(api, n = 6, enabled = true) {
  const [d] = useLoad(api, enabled ? 'facets' : null, () => api('/facets'));
  return (d?.brands || []).map((b) => (typeof b === 'string' ? b : b.value)).filter(Boolean).slice(0, n);
}
/** Hoofdcategorieën van de winkel (Overig en lege overgeslagen). */
export function useTopCategories(api, n = 6, enabled = true) {
  const [tree] = useLoad(api, enabled ? 'categories' : null, () => api('/categories'));
  return (Array.isArray(tree) ? tree : []).filter((c) => c?.path && c.name !== 'Overig' && (c.count == null || c.count > 0)).slice(0, n)
    .map((c) => ({ ...c, name: tShop(c.name) })); // naam in de taal van de bezoeker (pad blijft de sleutel)
}
/** Merkpagina's uit het CMS: merknaam (kleine letters) → pad /merk/<slug>. */
export function useBrandPages(api, enabled = true) {
  const [list] = useLoad(api, enabled ? 'brandpages' : null, () => api('/cms/brands'));
  const map = new Map();
  for (const p of Array.isArray(list) ? list : []) if (p?.brand && p.slug) map.set(String(p.brand).toLowerCase(), typeof p.url === 'string' && /^\/merk\/[^/\s]+$/.test(p.url) ? p.url : `/merk/${enc(p.slug)}`);
  return map;
}
/** Link naar een merk: de merkpagina als die er is, anders de winkel gefilterd op het merk. */
export function brandLink(name, pagesMap) {
  const page = pagesMap?.get(String(name || '').toLowerCase());
  return { type: 'url', value: page || `/?merk=${enc(name)}` };
}
/** Gepubliceerde blogartikelen, nieuwste eerst. */
export function sortPosts(list) {
  return [...(list || [])].sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0));
}
export function useBlogPosts(api, enabled = true) {
  const [d, ready] = useLoad(api, enabled ? 'pages' : null, () => api('/pages'));
  return [sortPosts(d?.blog), ready];
}
/** Artikelen met hetzelfde trefwoord eerst, dan de nieuwste; zonder het artikel zelf. */
export function relatedPosts(posts, current, n = 3) {
  const tags = new Set((current?.tags || []).map((t) => String(t).toLowerCase()));
  const others = sortPosts(posts).filter((p) => p.slug !== current?.slug);
  const score = (p) => (p.tags || []).filter((t) => tags.has(String(t).toLowerCase())).length;
  return others.map((p, i) => ({ p, i, s: score(p) })).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, n).map((x) => x.p);
}
/** Datum als "6 december 2026" in de taal van de winkel. */
export function longDate(v, lang = 'nl') {
  if (!v) return '';
  try { return new Date(v).toLocaleDateString(lang === 'nl' ? 'nl-NL' : lang, { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; }
}
